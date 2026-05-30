import pool from '../../db/connection';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const positionId = query.positionId ? Number(query.positionId) : null;
  const date = query.date as string;

  if (!date) throw createError({ statusCode: 400, message: 'Не указана дата' });

  // 🔧 FIX: Явно парсим компоненты даты, чтобы TypeScript не ругался
  const dateParts = date.split('-');
  const y = parseInt(dateParts[0], 10);
  const m = parseInt(dateParts[1], 10);
  const d = parseInt(dateParts[2], 10);
  
  // Безопасный расчёт дня недели (1=Пн...7=Вс)
  let dayOfWeek = new Date(y, m - 1, d).getDay(); // 0=Вс, 1=Пн...
  dayOfWeek = dayOfWeek === 0 ? 7 : dayOfWeek;

  // 1. Находим врачей, подходящих под фильтр и работающих в этот день
  const [doctors] = await pool.execute(`
    SELECT u.id, u.first_name, u.last_name, p.title as position_title
    FROM users u
    LEFT JOIN positions p ON u.position_id = p.id
    WHERE u.role = 'doctor'
      AND (? IS NULL OR p.id = ?)
      AND EXISTS (SELECT 1 FROM schedules s WHERE s.user_id = u.id AND s.day_of_week = ?)
  `, [positionId, positionId, dayOfWeek]) as [any[], any];

  if (doctors.length === 0) return [];

  const doctorIds = doctors.map((d: any) => d.id);

  // 2. Получаем расписание врачей на этот день
  const [schedules] = await pool.execute(`
    SELECT user_id, start_time, end_time FROM schedules WHERE day_of_week = ? AND user_id IN (?)
  `, [dayOfWeek, doctorIds]) as [any[], any];

  // 3. Получаем уже занятые слоты
  const [bookings] = await pool.execute(`
    SELECT ap.user_id as doctor_id, TIME(a.start_time) as slot_time
    FROM appointments a
    INNER JOIN appointment_participants ap ON a.id = ap.appointment_id
    WHERE ap.role_in_appointment = 'doctor'
      AND ap.user_id IN (?)
      AND DATE(a.start_time) = ?
      AND a.status IN ('planned', 'in_progress')
  `, [doctorIds, date]) as [any[], any];

  // 🔧 FIX: Группируем занятые слоты по врачу с явной типизацией
  const bookedByDoctor: Record<number, Set<string>> = {};
  for (const b of bookings) {
    const docId = b.doctor_id as number;
    if (!bookedByDoctor[docId]) bookedByDoctor[docId] = new Set();
    bookedByDoctor[docId].add(b.slot_time as string);
  }

  // 4. Генерация объединённого списка слотов
  const allSlots: any[] = [];
  const now = new Date();
  const todayLocal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const isToday = date === todayLocal;
  const nowMin = now.getHours() * 60 + now.getMinutes();

  for (const doc of doctors) {
    const docSchedules = schedules.filter((s: any) => s.user_id === doc.id);
    const bookedTimes = bookedByDoctor[doc.id] || new Set();

    for (const sch of docSchedules) {
      // 🔧 FIX: Явный парсинг времени
      const startParts = sch.start_time.split(':');
      const endParts = sch.end_time.split(':');
      const sH = parseInt(startParts[0], 10);
      const sM = parseInt(startParts[1], 10);
      const eH = parseInt(endParts[0], 10);
      const eM = parseInt(endParts[1], 10);
      
      let cur = sH * 60 + sM;
      const end = eH * 60 + eM;

      while (cur + 30 <= end) {
        const h = Math.floor(cur / 60);
        const m = cur % 60;
        const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        const curMin = h * 60 + m;

        // Пропускаем занятые и прошедшие (если сегодня)
        if (!bookedTimes.has(timeStr) && (!isToday || curMin > nowMin)) {
          allSlots.push({
            time: timeStr,
            doctorId: doc.id,
            doctorLast: doc.last_name,
            doctorFirst: doc.first_name,
            doctorName: `${doc.last_name} ${doc.first_name}`,
            positionTitle: doc.position_title
          });
        }
        cur += 30;
      }
    }
  }

  // Сортируем по времени
  return allSlots.sort((a, b) => a.time.localeCompare(b.time));
});
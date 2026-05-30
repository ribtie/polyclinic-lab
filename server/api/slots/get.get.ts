import pool from '../../db/connection';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const doctorId = Number(query.doctorId);
  const dateStr = query.date as string; // YYYY-MM-DD

  if (!doctorId || !dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw createError({ statusCode: 400, message: 'Не указан врач или дата' });
  }

  // 1. День недели (1=Пн, 7=Вс)
  const date = new Date(dateStr);
  let dayOfWeek = date.getDay();
  if (dayOfWeek === 0) dayOfWeek = 7;

  // 2. Расписание врача
  const [schedules] = await pool.execute(
    `SELECT start_time, end_time FROM schedules WHERE user_id = ? AND day_of_week = ?`,
    [doctorId, dayOfWeek]
  ) as any;

  if (schedules.length === 0) return { slots: [], message: 'Врач не работает в этот день' };

  // 3. Генерация слотов по 30 мин
  const allSlots: string[] = [];
  for (const sch of schedules) {
    const [startH, startM] = sch.start_time.split(':').map(Number) as [number, number];
    const [endH, endM] = sch.end_time.split(':').map(Number) as [number, number];
    
    let cur = startH * 60 + startM;
    const end = endH * 60 + endM;

    while (cur + 30 <= end) {
      const h = Math.floor(cur / 60);
      const m = cur % 60;
      allSlots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
      cur += 30;
    }
  }

  // 4. Занятые интервалы (ИСПРАВЛЕНО: получаем TIME как строку)
  const [bookings] = await pool.execute(
    `SELECT TIME(a.start_time) as time_str, a.duration_minutes 
     FROM appointments a
     INNER JOIN appointment_participants ap ON a.id = ap.appointment_id
     WHERE ap.user_id = ? AND ap.role_in_appointment = 'doctor' 
     AND DATE(a.start_time) = ? AND a.status IN ('planned', 'in_progress')`,
    [doctorId, dateStr]
  ) as any;

  const bookedRanges: Array<[number, number]> = bookings.map((b: any) => {
    const [h, m] = b.time_str.split(':').map(Number) as [number, number];
    const startMin = h * 60 + m;
    const duration = b.duration_minutes || 30;
    return [startMin, startMin + duration];
  });

  // 5. Фильтр прошедшего времени и пересечений
  const now = new Date();
  const isToday = dateStr === now.toISOString().split('T')[0];
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const available = allSlots.filter(slot => {
    const [slotH, slotM] = slot.split(':').map(Number) as [number, number];
    const slotStart = slotH * 60 + slotM;
    const slotEnd = slotStart + 30; 

    if (isToday && slotStart <= nowMin) return false;

    for (const [bookStart, bookEnd] of bookedRanges) {
      if (slotStart < bookEnd && slotEnd > bookStart) {
        return false;
      }
    }

    return true;
  });

  return { slots: available.sort() };
});
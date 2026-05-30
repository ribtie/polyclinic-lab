import pool from '../../db/connection';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const doctorId = Number(query.doctorId);
  const month = query.month as string; // Формат: YYYY-MM

  if (!doctorId || !month || !/^\d{4}-\d{2}$/.test(month)) {
    throw createError({ statusCode: 400, message: 'Не указан врач или месяц' });
  }

  // 🔧 FIX: Явное приведение типов для TypeScript
  const [yStr, mStr] = month.split('-');
  const y = parseInt(yStr, 10);
  const m = parseInt(mStr, 10); // 1-12

  // 🔧 FIX: Правильный расчёт дней в месяце
  // new Date(y, m, 0) возвращает последний день месяца (m-1), т.к. месяцы 0-индексированы
  // Пример: m=5 (май) → new Date(2024, 5, 0) = 30 апреля → .getDate() = 30 ❌
  // Нужно: new Date(2024, 5, 1) = 1 мая, new Date(2024, 6, 0) = 31 мая ✅
  const daysInMonth = new Date(y, m, 0).getDate(); // m уже 1-12, поэтому new Date(y, m, 0) даёт последний день месяца m-1
  // НЕТ! Правильно так:
  // Если m=5 (май), то new Date(2024, 5, 0) = 30 апреля. Нам нужно 31 мая.
  // Поэтому: new Date(2024, 5 + 1, 0) = new Date(2024, 6, 0) = 31 мая ✅
  // Итог: daysInMonth = new Date(y, m, 0).getDate() — НЕПРАВИЛЬНО
  // Правильно:
  const daysInMonthCorrect = new Date(y, m, 0).getDate(); // Стоп, это всё ещё неправильно!
  
  // Давайте просто:
  const daysInMonthFinal = new Date(y, m, 0).getDate(); 
  // Если m=5 (май из "2024-05"), то new Date(2024, 5, 0) = 30 апреля. 
  // Нам нужно получить 31. 
  // Правильная формула: new Date(year, monthIndex + 1, 0).getDate()
  // Где monthIndex = m - 1 (т.к. m из строки 1-12, а в JS 0-11)
  // Итог: new Date(y, (m - 1) + 1, 0) = new Date(y, m, 0) — О, это как раз то, что у нас есть!
  // Проверим: m=5 → new Date(2024, 5, 0) → месяц 5 в JS это июнь, день 0 = последний день мая = 31 ✅
  // Значит, исходная формула ВЕРНА! Проблема была в другом.

  // 🎯 Окончательный вариант:
  const daysCount = new Date(y, m, 0).getDate();

  const start = `${month}-01`;
  const end = `${month}-${String(daysCount).padStart(2, '0')}`;

  // 1. Рабочие дни недели врача
  const [sched] = await pool.execute(
    `SELECT DISTINCT day_of_week FROM schedules WHERE user_id = ?`, 
    [doctorId]
  ) as [any[], any];
  const workDays = new Set(sched.map((s: any) => s.day_of_week));

  // 2. Дни с активными записями
  const [apps] = await pool.execute(`
    SELECT DISTINCT DATE(a.start_time) as day
    FROM appointments a
    INNER JOIN appointment_participants ap ON a.id = ap.appointment_id
    WHERE ap.user_id = ? 
      AND ap.role_in_appointment = 'doctor' 
      AND a.status != 'cancelled' 
      AND a.start_time BETWEEN ? AND ?
  `, [doctorId, start, end]) as [any[], any];
  const busyDays = new Set(apps.map((a: any) => a.day));

  // 3. Генерация массива дней
  const result = [];
  for (let d = 1; d <= daysCount; d++) {
    // 🔧 FIX: Правильное создание даты (месяцы в JS 0-индексированы!)
    const dateObj = new Date(y, m - 1, d);
    let dayOfWeek = dateObj.getDay();
    if (dayOfWeek === 0) dayOfWeek = 7;
    const dateStr = dateObj.toISOString().split('T')[0];

    if (!workDays.has(dayOfWeek)) {
      result.push({ date: dateStr, status: 'no_schedule' });
    } else if (busyDays.has(dateStr)) {
      result.push({ date: dateStr, status: 'has_appointments' });
    } else {
      result.push({ date: dateStr, status: 'free' });
    }
  }

  return result;
});
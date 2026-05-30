import pool from '../../db/connection';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const doctorId = Number(query.doctorId);
  const monthStr = query.month as string; // Формат: YYYY-MM

  if (!doctorId || !monthStr) {
    throw createError({ statusCode: 400, message: 'Не указан врач или месяц' });
  }

  // Границы месяца
  const [y, m] = monthStr.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const startDay = `${monthStr}-01`;
  const endDay = `${monthStr}-${String(daysInMonth).padStart(2, '0')}`;

  // @ts-ignore - TypeScript не знает точный тип возврата mysql2
  const [rows] = await pool.execute(`
    SELECT 
      a.id, a.start_time, a.status, a.reason,
      u.id as patient_id, u.first_name, u.last_name, u.middle_name,
      r.room_number, r.name as room_name
    FROM appointments a
    INNER JOIN appointment_participants ap ON a.id = ap.appointment_id
    INNER JOIN users u ON ap.user_id = u.id
    LEFT JOIN schedules s ON s.user_id = ap.user_id 
      AND s.day_of_week = DAYOFWEEK(a.start_time)
      AND TIME(a.start_time) >= s.start_time 
      AND TIME(a.start_time) < s.end_time
    LEFT JOIN rooms r ON s.room_id = r.id
    WHERE ap.user_id = ? 
      AND ap.role_in_appointment = 'doctor'
      AND DATE(a.start_time) BETWEEN ? AND ?
    ORDER BY a.start_time ASC
  `, [doctorId, startDay, endDay]);

  return rows;
});
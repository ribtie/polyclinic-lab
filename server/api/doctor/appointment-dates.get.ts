import pool from '../../db/connection';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const doctorId = Number(query.doctorId);

  if (!doctorId) throw createError({ statusCode: 400, message: 'Не указан врач' });

  // 🔧 FIX: GROUP BY + COUNT возвращают дату и количество записей сразу
  const [rows] = await pool.execute(`
    SELECT 
      DATE_FORMAT(a.start_time, '%Y-%m-%d') as date,
      COUNT(a.id) as count
    FROM appointments a
    INNER JOIN appointment_participants ap ON a.id = ap.appointment_id
    WHERE ap.user_id = ? 
      AND ap.role_in_appointment = 'doctor'
      AND a.status IN ('planned', 'in_progress', 'completed')
      AND a.start_time >= CURDATE()
      AND a.start_time < DATE_ADD(CURDATE(), INTERVAL 60 DAY)
    GROUP BY date
    ORDER BY date ASC
  `, [doctorId]) as [any[], any];

  return rows; // [{ date: '2026-05-25', count: 2 }, ...]
});
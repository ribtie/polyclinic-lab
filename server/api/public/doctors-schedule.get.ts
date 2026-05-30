import pool from '../../db/connection'

export default defineEventHandler(async () => {
  const [rows] = await pool.execute(
    `SELECT 
      u.id AS doctor_id,
      u.last_name,
      u.first_name,
      u.middle_name,
      p.title AS position_title,
      s.id AS schedule_id,
      s.day_of_week,
      s.start_time,
      s.end_time,
      r.room_number,
      r.name AS room_name
    FROM users u
    INNER JOIN schedules s ON s.user_id = u.id
    LEFT JOIN positions p ON p.id = u.position_id
    LEFT JOIN rooms r ON r.id = s.room_id
    WHERE u.role = 'doctor'
    ORDER BY u.last_name ASC, u.first_name ASC, s.day_of_week ASC, s.start_time ASC`
  ) as any

  return rows
})

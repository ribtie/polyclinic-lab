import pool from '../../db/connection';

// server/api/schedule/index.get.ts
export default defineEventHandler(async (event) => {
  const auth = event.context.auth;
  if (!auth) {
    throw createError({ statusCode: 401, message: 'Требуется авторизация' });
  }

  const [rows] = await pool.execute(
    `SELECT s.id, s.day_of_week, s.start_time, s.end_time, s.room_id, r.name as room_name, r.room_number 
     FROM schedules s
     LEFT JOIN rooms r ON s.room_id = r.id
     WHERE s.user_id = ?
     ORDER BY s.day_of_week ASC, s.start_time ASC`,
    [auth.id]
  ) as any;

  return rows;
});
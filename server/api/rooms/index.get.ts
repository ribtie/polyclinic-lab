import pool from '../../db/connection';

export default defineEventHandler(async () => {
  const [rows] = await pool.execute(
    'SELECT id, room_number, name FROM rooms ORDER BY room_number ASC'
  ) as any;

  return rows;
});
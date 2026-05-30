import pool from '../../db/connection';

export default defineEventHandler(async () => {
  const [rows] = await pool.execute(`
    SELECT p.id, p.title
    FROM positions p
    WHERE p.medical_category_id IS NOT NULL
      AND EXISTS (SELECT 1 FROM users u WHERE u.role = 'doctor' AND u.position_id = p.id)
    ORDER BY p.title ASC
  `) as [any[], any];

  return rows;
});
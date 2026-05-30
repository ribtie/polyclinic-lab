import pool from '../../db/connection';

export default defineEventHandler(async () => {
  // Запрос возвращает только категории, у которых есть должности, 
  // а у должностей есть пользователи с ролью 'doctor'
  const [rows] = await pool.execute(`
    SELECT DISTINCT mc.id, mc.name
    FROM medical_categories mc
    INNER JOIN positions p ON mc.id = p.medical_category_id
    INNER JOIN users u ON p.id = u.position_id
    WHERE u.role = 'doctor' AND u.position_id IS NOT NULL
    ORDER BY mc.name ASC
  `) as any;

  return rows;
});
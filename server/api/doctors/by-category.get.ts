import pool from '../../db/connection';
import { z } from 'zod';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const categoryId = Number(query.categoryId);

  if (!categoryId || isNaN(categoryId)) {
    throw createError({ statusCode: 400, message: 'Не указана категория' });
  }

  const [rows] = await pool.execute(`
    SELECT u.id, u.first_name, u.last_name, u.middle_name, p.title as position_title
    FROM users u
    INNER JOIN positions p ON u.position_id = p.id
    WHERE u.role = 'doctor' AND p.medical_category_id = ?
    ORDER BY u.last_name ASC
  `, [categoryId]) as any;

  return rows;
});
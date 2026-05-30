import pool from '../../db/connection';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const search = query.search as string;

  if (!search || search.length < 2) {
    return [];
  }

  // 🔧 Поиск по телефону, паспорту или ФИО
  // Используем только поля, которые точно есть в таблице users
  const normalized = search.replace(/\s/g, '');
  const [rows] = await pool.execute(`
    SELECT id, first_name, last_name, middle_name, phone, email, passport, birth_date, gender
    FROM users
    WHERE role = 'patient'
      AND (
        phone LIKE ?
        OR REPLACE(passport, ' ', '') LIKE ?
        OR CONCAT(first_name, ' ', last_name) LIKE ?
        OR CONCAT(last_name, ' ', first_name) LIKE ?
      )
    ORDER BY last_name ASC
    LIMIT 5
  `, [`%${search}%`, `%${normalized}%`, `%${search}%`, `%${search}%`]) as [any[], any];

  return rows;
});
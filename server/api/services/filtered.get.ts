import pool from '../../db/connection';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const doctorId = Number(query.doctorId);

  if (!doctorId) throw createError({ statusCode: 400, message: 'Не указан врач' });

  // Получаем medical_category_id из должности врача
  const [position] = await pool.execute(`
    SELECT p.medical_category_id 
    FROM users u
    LEFT JOIN positions p ON u.position_id = p.id
    WHERE u.id = ? AND u.role = 'doctor'
  `, [doctorId]) as any;

  if (!position || position.length === 0 || !position[0].medical_category_id) {
    throw createError({ statusCode: 404, message: 'У врача не указана категория должности' });
  }

  const categoryId = position[0].medical_category_id;

  // Получаем услуги этой категории
  const [services] = await pool.execute(`
    SELECT id, name, description, current_price, medical_category_id
    FROM services
    WHERE medical_category_id = ? AND current_price IS NOT NULL
    ORDER BY name ASC
  `, [categoryId]) as [any[], any];

  return services;
});
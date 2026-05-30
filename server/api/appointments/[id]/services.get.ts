import pool from '../../../db/connection';

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id');
  
  if (!id) throw createError({ statusCode: 400, message: 'Не указан приём' });

  const appointmentId = Number(id);

  const [rows] = await pool.execute(`
    SELECT 
      sg.id as group_id,
      si.service_id,
      s.name as service_name,
      si.price_at_moment,
      si.quantity,
      (si.price_at_moment * si.quantity) as total
    FROM service_groups sg
    INNER JOIN service_items si ON sg.id = si.service_group_id
    INNER JOIN services s ON si.service_id = s.id
    WHERE sg.appointment_id = ?
    ORDER BY s.name ASC
  `, [appointmentId]) as [any[], any];

  // Считаем общую сумму
  const totalPrice = rows.reduce((sum, item) => sum + (Number(item.total) || 0), 0);

  return { items: rows, totalPrice };
});
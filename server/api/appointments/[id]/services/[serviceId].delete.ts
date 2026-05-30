import pool from '../../../../db/connection';

export default defineEventHandler(async (event) => {
  const appointmentId = Number(getRouterParam(event, 'id'));
  const serviceId = Number(getRouterParam(event, 'serviceId'));

  if (!appointmentId || !serviceId) {
    throw createError({ statusCode: 400, message: 'Не указаны параметры' });
  }

  // Проверяем, есть ли договор
  const [check] = await pool.execute(`
    SELECT c.id as contract_id
    FROM service_groups sg
    LEFT JOIN contracts c ON c.service_group_id = sg.id
    WHERE sg.appointment_id = ?
  `, [appointmentId]) as any;

  if (check[0]?.contract_id) {
    throw createError({ statusCode: 403, message: 'Нельзя удалить услугу после создания договора' });
  }

  // Получаем service_group_id
  const [group] = await pool.execute(`
    SELECT id FROM service_groups WHERE appointment_id = ?
  `, [appointmentId]) as any;

  if (group.length === 0) {
    throw createError({ statusCode: 404, message: 'Группа услуг не найдена' });
  }

  // Удаляем услугу
  const [res] = await pool.execute(`
    DELETE FROM service_items 
    WHERE service_group_id = ? AND service_id = ?
  `, [group[0].id, serviceId]) as any;

  if (res.affectedRows === 0) {
    throw createError({ statusCode: 404, message: 'Услуга не найдена в этом приёме' });
  }

  // Если услуг не осталось — удаляем пустую группу
  const [remaining] = await pool.execute(`
    SELECT COUNT(*) as cnt FROM service_items WHERE service_group_id = ?
  `, [group[0].id]) as any;

  if (remaining[0].cnt === 0) {
    await pool.execute(`DELETE FROM service_groups WHERE id = ?`, [group[0].id]);
  }

  return { message: 'Услуга успешно удалена' };
});
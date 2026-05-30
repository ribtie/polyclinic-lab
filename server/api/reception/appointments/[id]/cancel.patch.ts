import pool from '../../../../db/connection';

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id');
  
  if (!id) throw createError({ statusCode: 400, message: 'Не указан ID записи' });

  // 1. Проверка текущего статуса
  const [current] = await pool.execute(
    `SELECT status FROM appointments WHERE id = ?`, [id]
  ) as any;

  if (current.length === 0) throw createError({ statusCode: 404, message: 'Запись не найдена' });
  
  // 🔒 Отменяем ТОЛЬКО если статус planned
  if (current[0].status !== 'planned') {
    throw createError({ statusCode: 400, message: 'Отменить можно только запланированную запись' });
  }

  // 2. Меняем статус на cancelled
  await pool.execute(`UPDATE appointments SET status = 'cancelled' WHERE id = ?`, [id]);

  return { message: 'Запись успешно отменена' };
});
import pool from '../../../db/connection';
import { z } from 'zod';

const schema = z.object({
  doctorId: z.number(),
  services: z.array(z.object({
    serviceId: z.number(),
    quantity: z.number().min(1)
  }))
});

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id');
  const body = await readBody(event);
  const parsed = schema.safeParse(body);

  if (!id || !parsed.success) {
    throw createError({ statusCode: 400, message: 'Ошибка валидации' });
  }

  const appointmentId = Number(id);
  const { doctorId, services } = parsed.data;

  // Проверяем, что приём принадлежит этому врачу
  const [check] = await pool.execute(`
    SELECT 1 FROM appointment_participants 
    WHERE appointment_id = ? AND user_id = ? AND role_in_appointment = 'doctor'
  `, [appointmentId, doctorId]) as any;

  if (check.length === 0) {
    throw createError({ statusCode: 403, message: 'Нет прав для этого приёма' });
  }

  // Проверяем статус (должен быть in_progress или planned)
  const [statusCheck] = await pool.execute(`
    SELECT status FROM appointments WHERE id = ?
  `, [appointmentId]) as any;

  if (statusCheck[0].status !== 'in_progress' && statusCheck[0].status !== 'planned') {
    throw createError({ statusCode: 400, message: 'Нельзя добавить услуги к завершённому или отменённому приёму' });
  }

  // 🔧 ТРАНЗАКЦИЯ
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();

    // 1. Создаём или получаем service_group
    const [existingGroup] = await connection.execute(`
      SELECT id FROM service_groups WHERE appointment_id = ?
    `, [appointmentId]) as any;

    let serviceGroupId: number;

    if (existingGroup.length > 0) {
      // Удаляем старые услуги (если есть)
      await connection.execute(`DELETE FROM service_items WHERE service_group_id = ?`, [existingGroup[0].id]);
      serviceGroupId = existingGroup[0].id;
    } else {
      // Создаём новую группу
      const [groupRes] = await connection.execute(`
        INSERT INTO service_groups (appointment_id) VALUES (?)
      `, [appointmentId]) as any;
      serviceGroupId = groupRes.insertId;
    }

    // 2. Добавляем услуги с актуальной ценой
    for (const item of services) {
      // Получаем текущую цену услуги
      const [serviceData] = await connection.execute(`
        SELECT current_price FROM services WHERE id = ?
      `, [item.serviceId]) as any;

      if (serviceData.length === 0 || !serviceData[0].current_price) {
        throw new Error(`Услуга ${item.serviceId} не найдена или не имеет цены`);
      }

      const price = serviceData[0].current_price;

      await connection.execute(`
        INSERT INTO service_items (service_group_id, service_id, price_at_moment, quantity)
        VALUES (?, ?, ?, ?)
      `, [serviceGroupId, item.serviceId, price, item.quantity]);
    }

    await connection.commit();
    return { message: 'Услуги успешно сохранены', serviceGroupId };

  } catch (error) {
    await connection.rollback();
    console.error('Transaction error:', error);
    throw createError({ statusCode: 500, message: 'Ошибка сохранения услуг' });
  } finally {
    connection.release();
  }
});
import pool from '../../../db/connection';
import { z } from 'zod';

const schema = z.object({
  doctorId: z.number().optional(),
  receptionistId: z.number().optional(),
  services: z.array(z.object({
    serviceId: z.number(),
    quantity: z.number().min(1)
  }))
});

export default defineEventHandler(async (event) => {
  const appointmentId = Number(getRouterParam(event, 'id'));
  const body = await readBody(event);
  const parsed = schema.safeParse(body);

  if (!appointmentId || !parsed.success) {
    throw createError({ statusCode: 400, message: 'Ошибка валидации' });
  }

  const { doctorId, receptionistId, services } = parsed.data;
  const actorId = doctorId || receptionistId;

  if (!actorId) {
    throw createError({ statusCode: 400, message: 'Не указан автор изменений' });
  }

  // 🔧 Проверяем права и статус
  // ✅ ИСПРАВЛЕНО: явно указываем c.id вместо просто id
  const [check] = await pool.execute(`
    SELECT a.status, 
           (SELECT c.id FROM contracts c 
            INNER JOIN service_groups sg ON c.service_group_id = sg.id 
            WHERE sg.appointment_id = a.id LIMIT 1) as contract_id
    FROM appointments a
    WHERE a.id = ?
  `, [appointmentId]) as any;

  if (check.length === 0) {
    throw createError({ statusCode: 404, message: 'Приём не найден' });
  }

  const app = check[0];

  // 🔒 Нельзя редактировать, если договор уже создан
  if (app.contract_id) {
    throw createError({ statusCode: 403, message: 'Нельзя изменить услуги после создания договора' });
  }

  // 🔒 Нельзя редактировать, если приём не завершён
  if (app.status !== 'completed' && app.status !== 'in_progress') {
    throw createError({ statusCode: 400, message: 'Редактировать услуги можно только для завершённого приёма' });
  }

  // 🔧 ТРАНЗАКЦИЯ
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();

    // Получаем или создаём service_group
    const [group] = await connection.execute(`
      SELECT id FROM service_groups WHERE appointment_id = ?
    `, [appointmentId]) as any;

    let serviceGroupId: number;

    if (group.length > 0) {
      serviceGroupId = group[0].id;
      // Удаляем старые услуги
      await connection.execute(`DELETE FROM service_items WHERE service_group_id = ?`, [serviceGroupId]);
    } else {
      const [newGroup] = await connection.execute(`
        INSERT INTO service_groups (appointment_id) VALUES (?)
      `, [appointmentId]) as any;
      serviceGroupId = newGroup.insertId;
    }

    // Добавляем новые услуги
    for (const item of services) {
      const [serviceData] = await connection.execute(`
        SELECT current_price FROM services WHERE id = ?
      `, [item.serviceId]) as any;

      if (!serviceData[0]?.current_price) {
        throw new Error(`Услуга ${item.serviceId} не найдена`);
      }

      await connection.execute(`
        INSERT INTO service_items (service_group_id, service_id, price_at_moment, quantity)
        VALUES (?, ?, ?, ?)
      `, [serviceGroupId, item.serviceId, serviceData[0].current_price, item.quantity]);
    }

    await connection.commit();
    return { message: 'Услуги успешно обновлены', serviceGroupId };

  } catch (error) {
    await connection.rollback();
    console.error('Update services error:', error);
    throw createError({ statusCode: 500, message: 'Ошибка обновления услуг' });
  } finally {
    connection.release();
  }
});
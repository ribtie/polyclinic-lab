import pool from '../../db/connection';
import { z } from 'zod';

const schema = z.object({
  appointmentId: z.number(),
  receptionistId: z.number()
});

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    throw createError({ statusCode: 400, message: 'Ошибка валидации' });
  }

  const { appointmentId, receptionistId } = parsed.data;

  // 1. Проверяем, что приём завершён и у него есть услуги
  const [check] = await pool.execute(`
    SELECT a.status, sg.id as service_group_id
    FROM appointments a
    LEFT JOIN service_groups sg ON sg.appointment_id = a.id
    WHERE a.id = ?
  `, [appointmentId]) as any;

  if (check.length === 0) {
    throw createError({ statusCode: 404, message: 'Приём не найден' });
  }

  const app = check[0];
  
  if (app.status !== 'completed') {
    throw createError({ statusCode: 400, message: 'Договор можно создать только для завершённого приёма' });
  }
  
  if (!app.service_group_id) {
    throw createError({ statusCode: 400, message: 'У приёма нет оказанных услуг' });
  }

  // 2. Проверяем, не создан ли уже договор
  const [existing] = await pool.execute(`
    SELECT id FROM contracts WHERE service_group_id = ?
  `, [app.service_group_id]) as any;

  if (existing.length > 0) {
    throw createError({ statusCode: 409, message: 'Договор уже создан' });
  }

  // 3. Генерируем номер договора: СГ-ГГГГММДД-####
  // 🔧 FIX: Явное приведение типа для TypeScript
  const today = new Date();
  const isoString = today.toISOString(); // "2024-05-25T10:30:00.000Z"
  const datePart = isoString.split('T')[0] as string; // "2024-05-25"
  const dateStr = datePart.replace(/-/g, ''); // "20240525"
  const random = Math.floor(1000 + Math.random() * 9000);
  const contractNumber = `СГ-${dateStr}-${random}`;

  // 4. Создаём договор
  const [res] = await pool.execute(`
    INSERT INTO contracts (contract_number, date, service_group_id, created_by_receptionist_id)
    VALUES (?, ?, ?, ?)
  `, [contractNumber, dateStr, app.service_group_id, receptionistId]) as any;

  return { 
    message: 'Договор успешно создан', 
    contractId: res.insertId, 
    contractNumber 
  };
});
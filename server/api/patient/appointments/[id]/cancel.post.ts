import pool from '../../../../db/connection';
import { z } from 'zod';

const schema = z.object({
  patientId: z.number()
});

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id');
  const body = await readBody(event);
  const parsed = schema.safeParse(body);

  if (!id || !parsed.success) throw createError({ statusCode: 400, message: 'Ошибка валидации' });

  const { patientId } = parsed.data;

  // 1. Проверяем существование и права
  const [appointment] = await pool.execute(`
    SELECT a.status, a.start_time 
    FROM appointments a
    INNER JOIN appointment_participants ap 
      ON a.id = ap.appointment_id 
      AND ap.user_id = ? 
      AND ap.role_in_appointment = 'patient'
    WHERE a.id = ?
  `, [patientId, id]) as any;

  if (appointment.length === 0) {
    throw createError({ statusCode: 404, message: 'Запись не найдена или нет прав' });
  }

  const app = appointment[0];

  // 2. 🔒 ПРОВЕРКА: Можно отменять ТОЛЬКО если статус 'planned'
  if (app.status !== 'planned') {
    throw createError({ statusCode: 400, message: 'Нельзя отменить эту запись (уже проведена или отменена)' });
  }

  // 3. Проверка времени (нельзя отменить, если время уже прошло)
  const now = new Date();
  const appointmentTime = new Date(app.start_time);
  if (appointmentTime < now) {
    throw createError({ statusCode: 400, message: 'Нельзя отменить прошедшую запись' });
  }

  // 4. Обновляем статус
  await pool.execute(`UPDATE appointments SET status = 'cancelled' WHERE id = ?`, [id]);

  return { message: 'Запись успешно отменена' };
});
import { z } from 'zod';
import pool from '../../db/connection';

const scheduleSchema = z.object({
  dayOfWeek: z.number().int().min(1).max(7),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  roomId: z.number(),
});

export default defineEventHandler(async (event) => {
  const auth = event.context.auth;
  if (!auth || (auth.role !== 'doctor' && auth.role !== 'admin')) {
    throw createError({ statusCode: 403, message: 'Недостаточно прав' });
  }

  const body = await readBody(event);
  const parsed = scheduleSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({ statusCode: 400, message: 'Ошибка валидации', data: parsed.error.flatten().fieldErrors });
  }

  const { dayOfWeek, startTime, endTime, roomId } = parsed.data;
  const userId = auth.id;

  // 0. Валидация: конец должен быть позже начала
  if (startTime >= endTime) {
    throw createError({ statusCode: 400, message: 'Время окончания должно быть позже времени начала' });
  }

  // 1. Проверка личного конфликта (врач не может работать в два места сразу)
  const [personalConflict] = await pool.execute(
    `SELECT id FROM schedules WHERE user_id = ? AND day_of_week = ? AND start_time < ? AND end_time > ?`,
    [userId, dayOfWeek, endTime, startTime]
  ) as any;

  if (personalConflict.length > 0) {
    throw createError({ statusCode: 409, message: 'У вас уже есть смена в это время' });
  }

  // 2. Проверка конфликта кабинета (кабинет не может быть занят другим врачом)
  const [roomConflict] = await pool.execute(
    `SELECT id FROM schedules WHERE room_id = ? AND day_of_week = ? AND start_time < ? AND end_time > ?`,
    [roomId, dayOfWeek, endTime, startTime]
  ) as any;

  if (roomConflict.length > 0) {
    throw createError({ statusCode: 409, message: 'Этот кабинет уже занят другим врачом в это время' });
  }

  // 3. Сохранение
  await pool.execute(
    `INSERT INTO schedules (user_id, day_of_week, start_time, end_time, room_id) VALUES (?, ?, ?, ?, ?)`,
    [userId, dayOfWeek, startTime, endTime, roomId]
  );

  return { message: 'Смена успешно добавлена' };
});
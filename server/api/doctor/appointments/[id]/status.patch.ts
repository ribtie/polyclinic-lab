import pool from '../../../../db/connection';
import { z } from 'zod';
import { notifyAppointmentsMutated } from '../../../../utils/notify-mutation';

const statusSchema = z.object({
  newStatus: z.enum(['in_progress', 'completed']),
  doctorId: z.number()
});

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id');
  const body = await readBody(event);
  const parsed = statusSchema.safeParse(body);

  if (!id || !parsed.success) throw createError({ statusCode: 400, message: 'Ошибка валидации' });

  const { newStatus, doctorId } = parsed.data;

  // 🔒 Проверка прав: врач действительно назначен на этот приём?
  const [accessCheck] = await pool.execute(
    `SELECT a.id, a.status 
     FROM appointments a 
     INNER JOIN appointment_participants ap ON a.id = ap.appointment_id
     WHERE a.id = ? AND ap.user_id = ? AND ap.role_in_appointment = 'doctor'`,
    [id, doctorId]
  ) as any;

  if (accessCheck.length === 0) throw createError({ statusCode: 403, message: 'Нет прав на управление этим приёмом' });

  const currentStatus = accessCheck[0].status;

  // ✅ Валидация переходов статусов
  if (newStatus === 'in_progress' && currentStatus !== 'planned') 
    throw createError({ statusCode: 400, message: 'Начать можно только запланированный приём' });
  if (newStatus === 'completed' && currentStatus !== 'in_progress') 
    throw createError({ statusCode: 400, message: 'Завершить можно только приём в процессе' });

  await pool.execute(`UPDATE appointments SET status = ? WHERE id = ?`, [newStatus, id]);

  notifyAppointmentsMutated(`/api/doctor/appointments/${id}/status`);

  return { message: `Статус обновлён на ${newStatus}` };
});
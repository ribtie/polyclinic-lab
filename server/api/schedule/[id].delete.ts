import pool from '../../db/connection';

export default defineEventHandler(async (event) => {
  const auth = event.context.auth;
  if (!auth || (auth.role !== 'doctor' && auth.role !== 'admin')) {
    throw createError({ statusCode: 403, message: 'Недостаточно прав' });
  }

  const id = getRouterParam(event, 'id');
  const userId = auth.id;

  if (!id) {
    throw createError({ statusCode: 400, message: 'Не указан ID смены' });
  }

  const [scheduleRows] = await pool.execute(
    `SELECT id, user_id, day_of_week, start_time, end_time
     FROM schedules WHERE id = ? AND user_id = ?`,
    [id, userId]
  ) as any;

  if (scheduleRows.length === 0) {
    throw createError({ statusCode: 404, message: 'Смена не найдена или нет прав на удаление' });
  }

  const schedule = scheduleRows[0];

  const [conflicts] = await pool.execute(
    `SELECT a.id
     FROM appointments a
     INNER JOIN appointment_participants ap
       ON a.id = ap.appointment_id
       AND ap.user_id = ?
       AND ap.role_in_appointment = 'doctor'
     WHERE a.status IN ('planned', 'in_progress')
       AND (WEEKDAY(a.start_time) + 1) = ?
       AND TIME(a.start_time) < ?
       AND ADDTIME(TIME(a.start_time), SEC_TO_TIME(COALESCE(a.duration_minutes, 30) * 60)) > ?
       AND (
         a.status = 'in_progress'
         OR a.start_time >= NOW()
       )
     LIMIT 1`,
    [schedule.user_id, schedule.day_of_week, schedule.end_time, schedule.start_time]
  ) as any;

  if (conflicts.length > 0) {
    throw createError({
      statusCode: 409,
      message: 'Нельзя удалить смену: на неё уже записаны пациенты'
    });
  }

  const [result] = await pool.execute(
    `DELETE FROM schedules WHERE id = ? AND user_id = ?`,
    [id, userId]
  ) as any;

  if (result.affectedRows === 0) {
    throw createError({ statusCode: 404, message: 'Смена не найдена или нет прав на удаление' });
  }

  return { message: 'Смена удалена' };
});
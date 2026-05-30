import pool from '../db/connection'
import { z } from 'zod'
import { notifyAppointmentsMutated } from '../utils/notify-mutation'

const recordSchema = z.object({
  patientId: z.number(),
  appointmentId: z.number(),
  complaint: z.string().min(1, 'Укажите жалобы'),
  preliminaryDiagnosis: z.string().min(1, 'Укажите предварительный диагноз'),
  treatment: z.string().min(1, 'Укажите лечение'),
  finalDiagnosis: z.string().min(1, 'Укажите окончательный диагноз')
})

export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  if (!auth || auth.role !== 'doctor') {
    throw createError({ statusCode: 403, message: 'Только врач может сохранять лист приёма' })
  }

  const body = await readBody(event)
  const parsed = recordSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: 'Ошибка валидации',
      data: parsed.error.flatten().fieldErrors
    })
  }

  const { patientId, appointmentId, complaint, preliminaryDiagnosis, treatment, finalDiagnosis } = parsed.data

  const [access] = await pool.execute(
    `SELECT a.status
     FROM appointments a
     INNER JOIN appointment_participants ap ON a.id = ap.appointment_id
     WHERE a.id = ? AND ap.user_id = ? AND ap.role_in_appointment = 'doctor'`,
    [appointmentId, auth.id]
  ) as any

  if (access.length === 0) {
    throw createError({ statusCode: 403, message: 'Нет прав на этот приём' })
  }

  if (access[0].status !== 'in_progress') {
    throw createError({ statusCode: 400, message: 'Лист можно сохранить только для приёма в процессе' })
  }

  const [cards] = await pool.execute(
    `SELECT id FROM medical_cards WHERE user_id = ?`,
    [patientId]
  ) as any

  if (cards.length === 0) {
    throw createError({ statusCode: 404, message: 'Медицинская карта пациента не найдена' })
  }

  const cardId = cards[0].id

  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()

    await connection.execute(
      `INSERT INTO medical_record_sheets 
       (card_id, complaint, preliminary_diagnosis, treatment, final_diagnosis, visit_date) 
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [cardId, complaint, preliminaryDiagnosis, treatment, finalDiagnosis]
    )

    await connection.execute(
      `UPDATE appointments SET status = 'completed' WHERE id = ?`,
      [appointmentId]
    )

    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }

  notifyAppointmentsMutated('/api/medical-records')

  return { message: 'Лист записи сохранён, приём завершён' }
})

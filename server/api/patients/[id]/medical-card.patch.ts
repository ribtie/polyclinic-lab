import pool from '../../../db/connection'
import { z } from 'zod'

const patchSchema = z.object({
  allergies: z.string().max(5000).optional(),
  pastIllnesses: z.string().max(5000).optional()
})

export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  if (!auth || (auth.role !== 'doctor' && auth.role !== 'admin')) {
    throw createError({ statusCode: 403, message: 'Недостаточно прав' })
  }

  const patientId = Number(getRouterParam(event, 'id'))
  if (!patientId) {
    throw createError({ statusCode: 400, message: 'Не указан пациент' })
  }

  const body = await readBody(event)
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: 'Ошибка валидации',
      data: parsed.error.flatten().fieldErrors
    })
  }

  const [cards] = await pool.execute(
    `SELECT id, allergies, past_illnesses FROM medical_cards WHERE user_id = ?`,
    [patientId]
  ) as any

  if (cards.length === 0) {
    throw createError({ statusCode: 404, message: 'Медицинская карта не найдена' })
  }

  const allergies = parsed.data.allergies !== undefined
    ? parsed.data.allergies
    : cards[0].allergies
  const pastIllnesses = parsed.data.pastIllnesses !== undefined
    ? parsed.data.pastIllnesses
    : cards[0].past_illnesses

  await pool.execute(
    `UPDATE medical_cards SET allergies = ?, past_illnesses = ? WHERE user_id = ?`,
    [allergies || null, pastIllnesses || null, patientId]
  )

  const [updated] = await pool.execute(
    `SELECT * FROM medical_cards WHERE user_id = ?`,
    [patientId]
  ) as any

  return { card: updated[0], message: 'Карта обновлена' }
})

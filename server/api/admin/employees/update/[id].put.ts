import pool from '../../../../db/connection'
import { z } from 'zod'

const updateEmployeeSchema = z.object({
  lastName: z.string().min(1, 'Укажите фамилию'),
  firstName: z.string().min(1, 'Укажите имя'),
  middleName: z.string().optional(),
  phone: z.string().regex(/^8\d{10}$/, 'Телефон: 8********** (11 цифр)'),
  email: z.string().email('Некорректный email'),
  passport: z.string().transform((v) => v.replace(/\s/g, '')).pipe(
    z.string().regex(/^\d{10}$/, 'Паспорт: 10 цифр (формат 1111 111111)')
  ),
  positionId: z.number().nullable().optional(),
  role: z.enum(['doctor', 'receptionist', 'admin'], { message: 'Выберите роль' })
})

export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  if (!auth || auth.role !== 'admin') {
    throw createError({ statusCode: 403, message: 'Недостаточно прав' })
  }

  const id = Number(getRouterParam(event, 'id'))
  if (!id) {
    throw createError({ statusCode: 400, message: 'Не указан ID сотрудника' })
  }

  const body = await readBody(event)
  const parsed = updateEmployeeSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: 'Ошибка валидации',
      data: parsed.error.flatten().fieldErrors
    })
  }

  const { lastName, firstName, middleName, phone, email, passport, positionId, role } = parsed.data

  const [currentRows] = await pool.execute(
    'SELECT role FROM users WHERE id = ? AND role != ?',
    [id, 'patient']
  ) as [Array<{ role: string }>, unknown]

  if (currentRows.length === 0) {
    throw createError({ statusCode: 404, message: 'Сотрудник не найден' })
  }

  const previousRole = currentRows[0].role

  const [existing] = await pool.execute(
    `SELECT id, email, phone, passport FROM users
     WHERE (email = ? OR phone = ? OR passport = ?) AND id != ?`,
    [email, phone, passport, id]
  ) as [Array<{ id: number; email: string; phone: string; passport: string }>, unknown]

  if (existing.length > 0) {
    const fieldErrors: Record<string, string[]> = {}

    for (const row of existing) {
      if (row.email === email) fieldErrors.email = ['Этот email уже занят']
      if (row.phone === phone) fieldErrors.phone = ['Этот телефон уже занят']
      if (row.passport === passport) fieldErrors.passport = ['Этот паспорт уже зарегистрирован']
    }

    throw createError({
      statusCode: 409,
      message: 'Пользователь с такими данными уже существует',
      data: fieldErrors
    })
  }

  const [result] = await pool.execute(
    `UPDATE users
     SET last_name = ?, first_name = ?, middle_name = ?, phone = ?, email = ?, passport = ?, position_id = ?, role = ?
     WHERE id = ? AND role != 'patient'`,
    [lastName, firstName, middleName || null, phone, email, passport, positionId ?? null, role, id]
  ) as [{ affectedRows: number }, unknown]

  if (result.affectedRows === 0) {
    throw createError({ statusCode: 404, message: 'Сотрудник не найден' })
  }

  if (previousRole !== role) {
    const nitroApp = useNitroApp()
    ;(nitroApp.hooks as any).callHook('ws:broadcast', {
      type: 'SESSION_REVOKED',
      payload: {
        userId: id,
        reason: 'Ваша роль была изменена администратором. Войдите заново для доступа к новому интерфейсу.'
      }
    })
  }

  return { success: true }
})

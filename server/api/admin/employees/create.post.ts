import pool from '../../../db/connection'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const createEmployeeSchema = z.object({
  lastName: z.string().min(1, 'Укажите фамилию'),
  firstName: z.string().min(1, 'Укажите имя'),
  middleName: z.string().optional(),
  phone: z.string().regex(/^8\d{10}$/, 'Телефон: 8********** (11 цифр)'),
  email: z.string().email('Некорректный email'),
  passport: z.string().transform((v) => v.replace(/\s/g, '')).pipe(
    z.string().regex(/^\d{10}$/, 'Паспорт: 10 цифр (формат 1111 111111)')
  ),
  positionId: z.number().nullable().optional(),
  role: z.enum(['doctor', 'receptionist', 'admin'], { message: 'Выберите роль' }),
  password: z.string().min(6, 'Пароль должен быть не менее 6 символов')
})

export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  if (!auth || auth.role !== 'admin') {
    throw createError({ statusCode: 403, message: 'Недостаточно прав' })
  }

  const body = await readBody(event)
  const parsed = createEmployeeSchema.safeParse(body)

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: 'Ошибка валидации',
      data: parsed.error.flatten().fieldErrors
    })
  }

  const { lastName, firstName, middleName, phone, email, passport, positionId, role, password } = parsed.data

  const [existing] = await pool.execute(
    `SELECT id, email, phone, passport FROM users
     WHERE email = ? OR phone = ? OR passport = ?`,
    [email, phone, passport]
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

  const passwordHash = await bcrypt.hash(password, 10)

  try {
    const [result] = await pool.execute(
      `INSERT INTO users
       (last_name, first_name, middle_name, phone, email, passport, gender, password_hash, position_id, role)
       VALUES (?, ?, ?, ?, ?, ?, 'male', ?, ?, ?)`,
      [lastName, firstName, middleName || null, phone, email, passport, passwordHash, positionId ?? null, role]
    ) as [{ insertId: number }, unknown]

    return { success: true, id: result.insertId }
  } catch (error) {
    console.error('[create-employee]', error)
    throw createError({ statusCode: 500, message: 'Ошибка создания сотрудника' })
  }
})

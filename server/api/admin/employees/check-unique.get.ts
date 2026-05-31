import pool from '../../../db/connection'

const ALLOWED_FIELDS = ['email', 'phone', 'passport'] as const
type AllowedField = typeof ALLOWED_FIELDS[number]

const DUPLICATE_MESSAGES: Record<AllowedField, string> = {
  email: 'Этот email уже занят',
  phone: 'Этот телефон уже занят',
  passport: 'Этот паспорт уже зарегистрирован'
}

function parseExcludeId(raw: unknown): number | null {
  if (raw === undefined || raw === null || raw === '') return null
  if (raw === 'null' || raw === 'undefined') return null
  const id = Number(raw)
  return Number.isFinite(id) && id > 0 ? id : null
}

function buildUniqueQuery(field: AllowedField, searchValue: string, excludeId: number | null) {
  let sql = ''
  const params: Array<string | number> = [searchValue]

  switch (field) {
    case 'email':
      sql = 'SELECT id FROM users WHERE email = ?'
      break
    case 'phone':
      sql = 'SELECT id FROM users WHERE phone = ?'
      break
    case 'passport':
      sql = `SELECT id FROM users WHERE REPLACE(passport, ' ', '') = ?`
      break
  }

  if (excludeId) {
    sql += ' AND id != ?'
    params.push(excludeId)
  }

  sql += ' LIMIT 1'
  return { sql, params }
}

export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  if (!auth || auth.role !== 'admin') {
    throw createError({ statusCode: 403, message: 'Недостаточно прав' })
  }

  const query = getQuery(event)
  const field = String(query.field || '').trim() as AllowedField
  const value = String(query.value || '').trim()
  const excludeId = parseExcludeId(query.excludeId)

  if (!field || !value) {
    throw createError({ statusCode: 400, message: 'Не указаны поле или значение' })
  }

  if (!ALLOWED_FIELDS.includes(field)) {
    throw createError({ statusCode: 400, message: 'Недопустимое поле для проверки' })
  }

  let searchValue = value
  if (field === 'passport') {
    searchValue = value.replace(/\s/g, '')
    if (!/^\d{10}$/.test(searchValue)) {
      return { valid: false, message: 'Паспорт должен содержать 10 цифр' }
    }
  }

  if (field === 'phone' && !/^8\d{10}$/.test(searchValue)) {
    return { valid: false, message: 'Формат телефона: 8**********' }
  }

  if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(searchValue)) {
    return { valid: false, message: 'Некорректный email' }
  }

  try {
    const { sql, params } = buildUniqueQuery(field, searchValue, excludeId)
    const [rows] = await pool.execute(sql, params) as [Array<{ id: number }>, unknown]

    if (rows.length > 0) {
      return { valid: false, message: DUPLICATE_MESSAGES[field] }
    }

    return { valid: true }
  } catch (error) {
    console.error('[check-unique]', error)
    throw createError({
      statusCode: 500,
      message: 'Ошибка сервера при проверке уникальности'
    })
  }
})

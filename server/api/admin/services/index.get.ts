import pool from '../../../db/connection'

export default defineEventHandler(async (event) => {
  try {
    const sql = `
      SELECT id, name, current_price
      FROM services
      ORDER BY name ASC
    `
    const [rows] = await pool.execute(sql)
    return rows
  } catch (error: any) {
    throw createError({
      statusCode: 500,
      statusMessage: `Ошибка БД услуг: ${error.message}`
    })
  }
})
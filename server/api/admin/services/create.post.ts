import pool from '../../../db/connection';

export default defineEventHandler(async (event) => {
  const body = await readBody(event)


  const { name, price } = body

  const sql = `INSERT INTO services (name, current_price) VALUES (?, ?)`
  const [result]: any = await pool.execute(sql, [name, price])

  return { success: true, id: result.insertId }
})
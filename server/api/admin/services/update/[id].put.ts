import pool from '../../../../db/connection';


export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const body = await readBody(event)

  const { name, price } = body

  const sql = `UPDATE services SET name = ?, current_price = ? WHERE id = ?`
  await pool.execute(sql, [name, price, id])

  return { success: true }
})
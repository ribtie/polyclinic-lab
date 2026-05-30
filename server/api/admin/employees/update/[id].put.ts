import pool from '../../../../db/connection';

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const body = await readBody(event)


  const { lastName, firstName, middleName, phone, email, positionId, role } = body

  const sql = `
    UPDATE employees 
    SET last_name = ?, first_name = ?, middle_name = ?, phone = ?, email = ?, position_id = ?, role = ?
    WHERE id = ?
  `

  await pool.execute(sql, [
    lastName,
    firstName,
    middleName || null,
    phone,
    email,
    positionId,
    role,
    id
  ])

  return { success: true }
})
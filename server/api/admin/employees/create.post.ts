import pool from '../../../db/connection';
import bcrypt from 'bcrypt'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  const { lastName, firstName, middleName, phone, email, positionId, role, password } = body

  const hashedPassword = await bcrypt.hash(password, 10)

  const sql = `
    INSERT INTO employees (last_name, first_name, middle_name, phone, email, position_id, role, password_hash)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `
  
  const [result]: any = await pool.execute(sql, [
    lastName,
    firstName,
    middleName || null,
    phone,
    email,
    positionId,
    role,
    hashedPassword
  ])

  return { success: true, id: result.insertId }
})
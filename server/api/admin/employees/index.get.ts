import pool from '../../../db/connection';

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const search = query.search ? String(query.search).trim() : ''

  let sql = `
    SELECT e.*, p.title as position_title 
    FROM users e
    LEFT JOIN positions p ON e.position_id = p.id
    where e.role != 'patient'
  `
  const params: any[] = []

  if (search) {
    sql += ` WHERE e.last_name LIKE ? OR e.first_name LIKE ? OR e.phone LIKE ?`
    const searchParam = `%${search}%`
    params.push(searchParam, searchParam, searchParam)
  }

  sql += ` ORDER BY e.last_name ASC, e.first_name ASC`

  const [rows] = await pool.execute(sql, params)
  return rows
})
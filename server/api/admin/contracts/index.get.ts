import pool from '../../../db/connection'

export default defineEventHandler(async (event) => {
  try {
    const sql = `
      SELECT 
        c.id, 
        c.contract_number, 
        c.date,
        pat.first_name as patient_first, 
        pat.last_name as patient_last,
        doc.first_name as doctor_first, 
        doc.last_name as doctor_last,
        COALESCE(SUM(si.price_at_moment * si.quantity), 0) as total_amount
      FROM contracts c
      INNER JOIN service_groups sg ON c.service_group_id = sg.id
      INNER JOIN appointments a ON sg.appointment_id = a.id
      INNER JOIN appointment_participants ap_pat ON a.id = ap_pat.appointment_id AND ap_pat.role_in_appointment = 'patient'
      INNER JOIN appointment_participants ap_doc ON a.id = ap_doc.appointment_id AND ap_doc.role_in_appointment = 'doctor'
      INNER JOIN users pat ON ap_pat.user_id = pat.id
      INNER JOIN users doc ON ap_doc.user_id = doc.id
      LEFT JOIN service_items si ON c.service_group_id = si.service_group_id
      GROUP BY c.id, pat.id, doc.id
      ORDER BY c.date DESC, c.id DESC
    `

    const [rows] = await pool.execute(sql)
    return rows
  } catch (error: any) {
    throw createError({
      statusCode: 500,
      statusMessage: `Ошибка БД контрактов: ${error.message}`
    })
  }
})
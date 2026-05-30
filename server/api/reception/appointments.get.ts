import pool from '../../db/connection';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const date = query.date as string;
  const doctorId = query.doctorId ? Number(query.doctorId) : null;

  let sql = `
    SELECT 
      a.id, a.status, a.type, a.reason,
      DATE_FORMAT(a.start_time, '%Y-%m-%d') as date,
      DATE_FORMAT(a.start_time, '%H:%i') as time,
      pat.id as patient_id, pat.first_name as patient_first, pat.last_name as patient_last,
      doc.id as doctor_id, doc.first_name as doctor_first, doc.last_name as doctor_last,
      r.room_number, r.name as room_name,
      -- 🔧 Добавляем информацию о договоре
      (SELECT id FROM service_groups WHERE appointment_id = a.id LIMIT 1) as service_group_id,
      (SELECT c.id FROM contracts c 
       INNER JOIN service_groups sg ON c.service_group_id = sg.id 
       WHERE sg.appointment_id = a.id LIMIT 1) as contract_id,
      (SELECT c.contract_number FROM contracts c 
       INNER JOIN service_groups sg ON c.service_group_id = sg.id 
       WHERE sg.appointment_id = a.id LIMIT 1) as contract_number
    FROM appointments a
    INNER JOIN appointment_participants ap_pat ON a.id = ap_pat.appointment_id AND ap_pat.role_in_appointment = 'patient'
    INNER JOIN appointment_participants ap_doc ON a.id = ap_doc.appointment_id AND ap_doc.role_in_appointment = 'doctor'
    INNER JOIN users pat ON ap_pat.user_id = pat.id
    INNER JOIN users doc ON ap_doc.user_id = doc.id
    LEFT JOIN schedules s ON s.user_id = doc.id 
      AND s.day_of_week = WEEKDAY(a.start_time) + 1
      AND TIME(a.start_time) >= s.start_time AND TIME(a.start_time) < s.end_time
    LEFT JOIN rooms r ON s.room_id = r.id
    WHERE 1=1
  `;
  const params: any[] = [];

  if (date) {
    sql += ` AND DATE(a.start_time) = ?`;
    params.push(date);
  }
  if (doctorId) {
    sql += ` AND doc.id = ?`;
    params.push(doctorId);
  }

  sql += ` ORDER BY 
    CASE a.status 
      WHEN 'in_progress' THEN 1 
      WHEN 'planned' THEN 2 
      WHEN 'completed' THEN 3 
      WHEN 'cancelled' THEN 4 
      ELSE 5 
    END,
    a.start_time ASC`;

  const [rows] = await pool.execute(sql, params) as [any[], any];
  return rows;
});
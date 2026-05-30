import pool from '../../db/connection';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const patientId = Number(query.patientId);

  if (!patientId) throw createError({ statusCode: 400, message: 'Не указан пациент' });

  // 🔧 FIX: DATE_FORMAT отдаёт чистые строки "2026-05-25" и "09:00"
  const [rows] = await pool.execute(`
    SELECT 
      a.id, a.status, a.type, a.reason,
      DATE_FORMAT(a.start_time, '%Y-%m-%d') as date,
      DATE_FORMAT(a.start_time, '%H:%i') as time,
      u.id as doctor_id, u.first_name as doctor_first, u.last_name as doctor_last,
      p.title as position_title,
      r.room_number, r.name as room_name
    FROM appointments a
    INNER JOIN appointment_participants ap_pat 
      ON a.id = ap_pat.appointment_id AND ap_pat.user_id = ? AND ap_pat.role_in_appointment = 'patient'
    INNER JOIN appointment_participants ap_doc 
      ON a.id = ap_doc.appointment_id AND ap_doc.role_in_appointment = 'doctor'
    INNER JOIN users u ON ap_doc.user_id = u.id
    LEFT JOIN positions p ON u.position_id = p.id
    LEFT JOIN schedules s 
      ON s.user_id = u.id 
      AND s.day_of_week = WEEKDAY(a.start_time) + 1
      AND TIME(a.start_time) >= s.start_time AND TIME(a.start_time) < s.end_time
    LEFT JOIN rooms r ON s.room_id = r.id
    ORDER BY a.start_time DESC
  `, [patientId]) as [any[], any];

  return rows;
});
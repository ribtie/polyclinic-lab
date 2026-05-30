import pool from '../../db/connection';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const doctorId = Number(query.doctorId);
  const date = query.date as string;

  if (!doctorId || !date) throw createError({ statusCode: 400, message: 'Не указан врач или дата' });

  const [rows] = await pool.execute(`
    SELECT 
      a.id, 
      DATE_FORMAT(a.start_time, '%Y-%m-%d') as date_only,
      DATE_FORMAT(a.start_time, '%H:%i') as time_display,
      a.status, a.reason,
      u_pat.id as patient_id, u_pat.first_name, u_pat.last_name, u_pat.middle_name,
      r.room_number, r.name as room_name
    FROM appointments a
    INNER JOIN appointment_participants ap_doc ON a.id = ap_doc.appointment_id
    INNER JOIN appointment_participants ap_pat ON a.id = ap_pat.appointment_id AND ap_pat.role_in_appointment = 'patient'
    INNER JOIN users u_pat ON ap_pat.user_id = u_pat.id
    LEFT JOIN schedules s ON s.user_id = ap_doc.user_id 
      AND s.day_of_week = WEEKDAY(a.start_time) + 1
      AND TIME(a.start_time) >= s.start_time 
      AND TIME(a.start_time) < s.end_time
    LEFT JOIN rooms r ON s.room_id = r.id
    WHERE ap_doc.user_id = ? 
      AND ap_doc.role_in_appointment = 'doctor'
      AND DATE(a.start_time) = ?
    ORDER BY 
      CASE a.status 
        WHEN 'in_progress' THEN 1 
        WHEN 'planned' THEN 2 
        WHEN 'completed' THEN 3 
        WHEN 'cancelled' THEN 4 
        ELSE 5 
      END,
      a.start_time ASC
  `, [doctorId, date]) as [any[], any];
  
  return rows;
});
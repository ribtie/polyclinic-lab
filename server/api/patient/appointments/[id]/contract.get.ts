import pool from '../../../../db/connection';

export default defineEventHandler(async (event) => {
  const appointmentId = Number(getRouterParam(event, 'id'));
  const query = getQuery(event);
  const patientId = Number(query.patientId);

  if (!appointmentId || !patientId) {
    throw createError({ statusCode: 400, message: 'Не указаны параметры' });
  }

  // 🔐 Проверяем, что приём принадлежит этому пациенту
  const [accessCheck] = await pool.execute(`
    SELECT 1 FROM appointment_participants 
    WHERE appointment_id = ? AND user_id = ? AND role_in_appointment = 'patient'
  `, [appointmentId, patientId]) as any;

  if (accessCheck.length === 0) {
    throw createError({ statusCode: 403, message: 'Нет доступа к этому приёму' });
  }

  // 🔐 Проверяем, что договор существует и приём завершён
  const [contractCheck] = await pool.execute(`
    SELECT c.id, c.contract_number, c.date, a.status
    FROM contracts c
    INNER JOIN service_groups sg ON c.service_group_id = sg.id
    INNER JOIN appointments a ON sg.appointment_id = a.id
    WHERE sg.appointment_id = ?
  `, [appointmentId]) as any;

  if (contractCheck.length === 0) {
    throw createError({ statusCode: 404, message: 'Договор не найден' });
  }

  const contract = contractCheck[0];

  // 🔐 Нельзя показывать договор для незавершённого приёма
  if (contract.status !== 'completed') {
    throw createError({ statusCode: 403, message: 'Договор доступен только для завершённых приёмов' });
  }

  // Получаем данные договора
  const [contractData] = await pool.execute(`
    SELECT 
      c.id, c.contract_number, c.date,
      a.id as appointment_id, a.start_time, a.reason,
      pat.id as patient_id, pat.first_name as patient_first, pat.last_name as patient_last, pat.passport, pat.phone,
      doc.id as doctor_id, doc.first_name as doctor_first, doc.last_name as doctor_last, doc.phone as doctor_phone,
      pos.title as doctor_position
    FROM contracts c
    INNER JOIN service_groups sg ON c.service_group_id = sg.id
    INNER JOIN appointments a ON sg.appointment_id = a.id
    INNER JOIN appointment_participants ap_pat ON a.id = ap_pat.appointment_id AND ap_pat.role_in_appointment = 'patient'
    INNER JOIN appointment_participants ap_doc ON a.id = ap_doc.appointment_id AND ap_doc.role_in_appointment = 'doctor'
    INNER JOIN users pat ON ap_pat.user_id = pat.id
    INNER JOIN users doc ON ap_doc.user_id = doc.id
    LEFT JOIN positions pos ON doc.position_id = pos.id
    WHERE c.id = ?
  `, [contract.id]) as any;

  // Получаем список услуг
  const [services] = await pool.execute(`
    SELECT 
      s.name as service_name,
      s.description,
      si.quantity,
      si.price_at_moment,
      (si.price_at_moment * si.quantity) as total
    FROM service_items si
    INNER JOIN services s ON si.service_id = s.id
    WHERE si.service_group_id = (SELECT service_group_id FROM contracts WHERE id = ?)
    ORDER BY s.name ASC
  `, [contract.id]) as any;

  const totalPrice = services.reduce((sum: number, item: any) => sum + Number(item.total), 0);

  return {
    contract: contractData[0],
    services,
    totalPrice
  };
});
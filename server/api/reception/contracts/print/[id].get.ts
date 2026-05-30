import pool from '../../../../db/connection';
import fs from 'fs';
import path from 'path';
import ejs from 'ejs';

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id');
  
  if (!id) {
    const errorTemplatePath = path.resolve(process.cwd(), 'server/views/error.ejs');
    return await ejs.renderFile(errorTemplatePath, { message: 'Не указан ID договора.' });
  }

  try {
    const [contract] = await pool.execute(`
      SELECT 
        c.id, c.contract_number, c.date,
        pat.first_name as patient_first, pat.last_name as patient_last, pat.passport, pat.phone,
        doc.first_name as doctor_first, doc.last_name as doctor_last, doc.phone as doctor_phone,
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
    `, [id]) as any;

    if (!contract || contract.length === 0) {
      const errorTemplatePath = path.resolve(process.cwd(), 'server/views/error.ejs');
      return await ejs.renderFile(errorTemplatePath, { message: 'Договор не найден' });
    }

    const [services] = await pool.execute(`
      SELECT 
        s.name as service_name,
        si.quantity,
        si.price_at_moment,
        (si.price_at_moment * si.quantity) as total
      FROM service_items si
      INNER JOIN services s ON si.service_id = s.id
      INNER JOIN contracts c ON si.service_group_id = c.service_group_id
      WHERE c.id = ?
      ORDER BY s.name ASC
    `, [id]) as any;

    const totalPrice = services.reduce((sum: number, item: any) => sum + Number(item.total), 0);

    const contractTemplatePath = path.resolve(process.cwd(), 'server/views/print_contract.ejs');
    return await ejs.renderFile(contractTemplatePath, { 
      contract: contract[0],
      services: services,
      totalPrice: totalPrice
    });

  } catch (err) {
    console.error('Критическая ошибка бэкенда:', err);
    const errorTemplatePath = path.resolve(process.cwd(), 'server/views/error.ejs');
    return await ejs.renderFile(errorTemplatePath, { message: 'Внутренняя ошибка сервера при генерации печати.' });
  }
});
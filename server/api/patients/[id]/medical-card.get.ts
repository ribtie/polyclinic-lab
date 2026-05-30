import pool from '../../../db/connection';

export default defineEventHandler(async (event) => {
  const auth = event.context.auth
  if (!auth || (auth.role !== 'doctor' && auth.role !== 'admin')) {
    throw createError({ statusCode: 403, message: 'Недостаточно прав' })
  }

  const patientId = Number(getRouterParam(event, 'id'));

  if (!patientId) throw createError({ statusCode: 400, message: 'Не указан пациент' });

  // Карта
  const [cards] = await pool.execute(`SELECT * FROM medical_cards WHERE user_id = ?`, [patientId]) as any;
  if (cards.length === 0) throw createError({ statusCode: 404, message: 'Медицинская карта не найдена' });

  // История листов записи
  const [sheets] = await pool.execute(
    `SELECT id, complaint, preliminary_diagnosis, treatment, final_diagnosis, visit_date 
     FROM medical_record_sheets 
     WHERE card_id = ? ORDER BY visit_date DESC`,
    [cards[0].id]
  ) as any;

  const [patient] = await pool.execute(
    `SELECT first_name, last_name, middle_name FROM users WHERE id = ?`,
    [patientId]
  ) as any;

  return {
    card: cards[0],
    history: sheets,
    patient: patient[0] || null
  };
});
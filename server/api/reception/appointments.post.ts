import pool from '../../db/connection';
import { z } from 'zod';

const schema = z.object({
  doctorId: z.number(),
  patientId: z.number(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  reason: z.string().optional()
});

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    throw createError({ statusCode: 400, message: 'Ошибка валидации', data: parsed.error.flatten().fieldErrors });
  }

  const { doctorId, patientId, date, time, reason } = parsed.data;
  const startDateTime = `${date} ${time}:00`;

  // 1. Проверка: слот свободен? (конфликт по времени)
  const [conflict] = await pool.execute(`
    SELECT a.id FROM appointments a
    INNER JOIN appointment_participants ap ON a.id = ap.appointment_id
    WHERE ap.user_id = ? AND ap.role_in_appointment = 'doctor' 
      AND a.start_time = ? AND a.status IN ('planned', 'in_progress')
  `, [doctorId, startDateTime]) as any;

  if (conflict.length > 0) {
    throw createError({ statusCode: 409, message: 'Этот временной слот уже занят другим пациентом' });
  }

  // 2. 🔧 Проверка: у пациента нет другой записи к ЭТОМУ врачу на ЭТУ дату
  // Используем DATE_FORMAT для надёжного сравнения дат независимо от часового пояса
  const [duplicate] = await pool.execute(`
    SELECT a.id 
    FROM appointments a
    INNER JOIN appointment_participants ap_p 
      ON a.id = ap_p.appointment_id AND ap_p.user_id = ? AND ap_p.role_in_appointment = 'patient'
    INNER JOIN appointment_participants ap_d 
      ON a.id = ap_d.appointment_id AND ap_d.user_id = ? AND ap_d.role_in_appointment = 'doctor'
    WHERE DATE_FORMAT(a.start_time, '%Y-%m-%d') = ? 
      AND a.status IN ('planned', 'in_progress')
  `, [patientId, doctorId, date]) as any;

  // 🔧 ТОЧНОЕ СООБЩЕНИЕ ОБ ОШИБКЕ
  if (duplicate.length > 0) {
    throw createError({ 
      statusCode: 409, 
      message: 'Этот пациент в этот день уже записан к этому врачу' 
    });
  }

  // 3. Создание записи
  const [res] = await pool.execute(
    `INSERT INTO appointments (start_time, reason, status, type, duration_minutes) VALUES (?, ?, 'planned', 'reception', 30)`,
    [startDateTime, reason || 'Запись через регистратуру']
  );
  const appId = (res as any).insertId;

  // Связываем участников
  await pool.execute(`INSERT INTO appointment_participants (appointment_id, user_id, role_in_appointment) VALUES (?, ?, 'doctor')`, [appId, doctorId]);
  await pool.execute(`INSERT INTO appointment_participants (appointment_id, user_id, role_in_appointment) VALUES (?, ?, 'patient')`, [appId, patientId]);

  return { message: 'Запись успешно создана', appointmentId: appId };
});
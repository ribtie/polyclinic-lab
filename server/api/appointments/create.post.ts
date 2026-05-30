import pool from '../../db/connection';
import { z } from 'zod';

// 🔧 Добавлено поле type в схему валидации
const schema = z.object({
  doctorId: z.number(),
  patientId: z.number(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  reason: z.string().optional(),
  type: z.enum(['primary', 'followup']).optional() // 🔧 Новое поле
});

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = schema.safeParse(body);
  
  if (!parsed.success) {
    console.error('Validation error:', parsed.error.flatten());
    throw createError({ 
      statusCode: 400, 
      message: 'Ошибка валидации',
      data: parsed.error.flatten().fieldErrors 
    });
  }

  const { doctorId, patientId, date, time, reason, type } = parsed.data;
  const startDateTime = `${date} ${time}:00`;

  // 🔍 1. ПРОВЕРКА: У пациента уже есть запись к ЭТОМУ врачу на ЭТУ дату?
  const [duplicateCheck] = await pool.execute(
    `SELECT a.id 
     FROM appointments a
     INNER JOIN appointment_participants ap_p 
        ON a.id = ap_p.appointment_id AND ap_p.user_id = ? AND ap_p.role_in_appointment = 'patient'
     INNER JOIN appointment_participants ap_d 
        ON a.id = ap_d.appointment_id AND ap_d.user_id = ? AND ap_d.role_in_appointment = 'doctor'
     WHERE DATE(a.start_time) = ? 
       AND a.status IN ('planned', 'in_progress')
     LIMIT 1`,
    [patientId, doctorId, date]
  ) as any;

  if (duplicateCheck.length > 0) {
    throw createError({ 
      statusCode: 409, 
      message: 'У вас уже есть запись к этому врачу на этот день' 
    });
  }

  // ⏱️ 2. Проверка конфликта времени (слот уже занят другим пациентом)
  const [timeConflict] = await pool.execute(
    `SELECT a.id FROM appointments a
     INNER JOIN appointment_participants ap ON a.id = ap.appointment_id
     WHERE ap.user_id = ? AND ap.role_in_appointment = 'doctor' 
     AND a.start_time = ? AND a.status IN ('planned', 'in_progress')`,
    [doctorId, startDateTime]
  ) as any;

  if (timeConflict.length > 0) {
    throw createError({ statusCode: 409, message: 'Этот слот уже занят' });
  }

  // 💾 3. Создание записи
  const [res] = await pool.execute(
    `INSERT INTO appointments (start_time, reason, status, type, duration_minutes) VALUES (?, ?, 'planned', ?, 30)`,
    [startDateTime, reason || 'Запись через пациента', type || 'primary'] // 🔧 type по умолчанию 'primary'
  );
  const appId = (res as any).insertId;

  // Связываем участников
  await pool.execute(
    `INSERT INTO appointment_participants (appointment_id, user_id, role_in_appointment) VALUES (?, ?, 'doctor')`, 
    [appId, doctorId]
  );
  await pool.execute(
    `INSERT INTO appointment_participants (appointment_id, user_id, role_in_appointment) VALUES (?, ?, 'patient')`, 
    [appId, patientId]
  );

  return { message: 'Запись успешно создана', appointmentId: appId };
});
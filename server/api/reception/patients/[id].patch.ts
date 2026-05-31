import pool from '../../../db/connection';
import { z } from 'zod';

const schema = z.object({
  firstName: z.string().min(2, 'Имя слишком короткое').regex(/^[\p{L}\p{M}'-]+$/u, 'Только буквы'),
  lastName: z.string().min(2, 'Фамилия слишком короткая').regex(/^[\p{L}\p{M}'-]+$/u, 'Только буквы'),
  middleName: z.string().optional(),
  phone: z.string().regex(/^8\d{10}$/, 'Телефон должен начинаться с 8 и содержать 11 цифр'),
  passport: z.string().regex(/^\d{4}\s?\d{6}$/, 'Паспорт: 4 цифры, пробел, 6 цифр'),
  email: z.string().email('Некорректный email'),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Формат: ГГГГ-ММ-ДД'),
  gender: z.enum(['male', 'female'])
});

export default defineEventHandler(async (event) => {
  const patientId = Number(event.context.params?.id);
  if (!patientId || Number.isNaN(patientId)) {
    throw createError({ statusCode: 400, message: 'Не указан ID пациента' });
  }

  const body = await readBody(event);
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    throw createError({ statusCode: 400, message: 'Ошибка валидации', data: parsed.error.flatten().fieldErrors });
  }

  const { firstName, lastName, middleName, phone, passport, email, birthDate, gender } = parsed.data;
  const cleanPassport = passport.replace(/\s/g, '');

  const [existing] = await pool.execute(`
    SELECT id, phone, passport, email FROM users
    WHERE id != ? AND (
      phone = ?
      OR REPLACE(passport, ' ', '') = ?
      OR email = ?
    )
    LIMIT 1
  `, [patientId, phone, cleanPassport, email]) as any;

  if (existing.length > 0) {
    for (const dup of existing) {
      if (dup.phone === phone) throw createError({ statusCode: 409, message: 'Пациент с таким телефоном уже существует' });
      if (dup.passport.replace(/\s/g, '') === cleanPassport) throw createError({ statusCode: 409, message: 'Пациент с таким паспортом уже существует' });
      if (dup.email === email) throw createError({ statusCode: 409, message: 'Пациент с таким email уже существует' });
    }
  }

  await pool.execute(`
    UPDATE users SET
      first_name = ?,
      last_name = ?,
      middle_name = ?,
      phone = ?,
      passport = ?,
      email = ?,
      birth_date = ?,
      gender = ?
    WHERE id = ?
  `, [lastName, firstName, middleName || null, phone, cleanPassport, email, birthDate, gender, patientId]);

  const [rows] = await pool.execute(`
    SELECT id, first_name, last_name, middle_name, phone, email, passport, birth_date, gender
    FROM users
    WHERE id = ?
  `, [patientId]) as any;

  if (!rows.length) {
    throw createError({ statusCode: 404, message: 'Пациент не найден' });
  }

  return { message: 'Пациент успешно обновлён', patient: rows[0] };
});

import pool from '../../db/connection';
import { z } from 'zod';

// 🔧 Схема валидации (соответствует требованиям регистрации)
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
  const body = await readBody(event);
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    throw createError({ 
      statusCode: 400, 
      message: 'Ошибка валидации',
      data: parsed.error.flatten().fieldErrors 
    });
  }

  const { firstName, lastName, middleName, phone, passport, email, birthDate, gender } = parsed.data;
  const cleanPassport = passport.replace(/\s/g, '');

  // 🔍 Проверка на дубликаты
  const [existing] = await pool.execute(`
    SELECT phone, passport, email FROM users 
    WHERE phone = ? OR REPLACE(passport, ' ', '') = ? OR email = ?
  `, [phone, cleanPassport, email]) as any;

  if (existing.length > 0) {
    for (const dup of existing) {
      if (dup.phone === phone) throw createError({ statusCode: 409, message: 'Пациент с таким телефоном уже существует' });
      if (dup.passport.replace(/\s/g, '') === cleanPassport) throw createError({ statusCode: 409, message: 'Пациент с таким паспортом уже существует' });
      if (dup.email === email) throw createError({ statusCode: 409, message: 'Пациент с таким email уже существует' });
    }
  }

  // 🔧 ТРАНЗАКЦИЯ: создаём пользователя + медкарту
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();

    // Создаём пользователя с ролью 'patient'
    const [userRes] = await connection.execute(`
      INSERT INTO users (
        first_name, last_name, middle_name, phone, passport, email, 
        birth_date, gender, role, password_hash
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'patient', ?)
    `, [
      lastName, firstName, middleName || null, phone, cleanPassport, email,
      birthDate, gender, '$2b$10$dummyhashforreceptioncreated' // 🔐 Заглушка: пароль установит пациент при первом входе
    ]) as any;

    const userId = userRes.insertId;

    // Создаём медицинскую карту
    await connection.execute(`
      INSERT INTO medical_cards (user_id) VALUES (?)
    `, [userId]);

    await connection.commit();

    // Возвращаем данные пациента (без пароля)
    const [newPatient] = await connection.execute(`
      SELECT id, first_name, last_name, middle_name, phone, passport, email, birth_date, gender
      FROM users WHERE id = ?
    `, [userId]) as any;

    return { 
      message: 'Пациент успешно создан', 
      patient: newPatient[0] 
    };

  } catch (error) {
    await connection.rollback();
    console.error('Create patient error:', error);
    throw createError({ statusCode: 500, message: 'Ошибка создания пациента' });
  } finally {
    connection.release();
  }
});
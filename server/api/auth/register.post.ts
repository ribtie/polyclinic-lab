import { z } from 'zod';
import pool from '../../db/connection';
import bcrypt from 'bcryptjs';

// Схема валидации данных регистрации
const registerSchema = z.object({
  firstName: z.string()
    .min(2, 'Имя должно быть не менее 2 символов')
    .regex(/^[А-ЯЁ][а-яё]+$/, 'Имя должно начинаться с заглавной буквы и содержать только русские буквы'),
  lastName: z.string()
    .min(2, 'Фамилия должна быть не менее 2 символов')
    .regex(/^[А-ЯЁ][а-яё]+$/, 'Фамилия должна начинаться с заглавной буквы и содержать только русские буквы'),
  middleName: z.string().optional()
    .refine(val => !val || /^[А-ЯЁ][а-яё]+$/.test(val), { message: 'Отчество должно начинаться с заглавной буквы и содержать только русские буквы' }),
  email: z.string().email('Некорректный email'),
  phone: z.string().regex(/^8\d{10}$/, 'Телефон должен начинаться с 8 и содержать 11 цифр'),
  passport: z.string().regex(/^\d{4}\s?\d{6}$/, 'Паспорт должен быть форматом 0000 000000 (10 цифр)'),
  gender: z.enum(['male', 'female'], { message: 'Выберите пол' }),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Дата должна быть в формате ГГГГ-ММ-ДД'),
  password: z.string()
    .min(8, 'Минимум 8 символов')
    .regex(/[A-Z]/, 'Должна быть хотя бы одна заглавная буква')
    .regex(/[a-z]/, 'Должна быть хотя бы одна строчная буква')
    .regex(/\d/, 'Должна быть хотя бы одна цифра')
    .regex(/[@$!%*?&]/, 'Должен быть хотя бы один спецсимвол (!@#$%...)'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Пароли не совпадают",
  path: ["confirmPassword"],
});

export default defineEventHandler(async (event) => {
  const body = await readBody(event);

  console.log('[REGISTER] Received body:', body);

  // 1. Валидация входных данных
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors;
    console.error('[REGISTER] Validation failed:', errors);
    
    throw createError({
      statusCode: 400,
      message: 'Ошибка валидации',
      data: errors, // Отправляем детали на фронтенд
    });
  }

  const { firstName, lastName, middleName, email, phone, passport, gender, birthDate, password } = parsed.data;

  try {
    // 2. Проверяем возраст (>= 18 лет)
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age--;
    }

    if (age < 18) {
      throw createError({
        statusCode: 400,
        message: 'Регистрация доступна только для совершеннолетних (18+)',
      });
    }

    // 3. Проверяем уникальность (Email, Phone, Passport)
    const [existingUsers] = await pool.execute(
      'SELECT id, email, phone, passport FROM users WHERE email = ? OR phone = ? OR passport = ?',
      [email, phone, passport.replace(/\s/g, '')]
    ) as any;

    if (existingUsers.length > 0) {
      let field = 'данными';
      for (const existingUser of existingUsers) {
        if (existingUser.email === email) {
          field = 'Email';
          break;
        }
        if (existingUser.phone === phone) {
          field = 'телефоном';
          break;
        }
        const cleanPassport = passport.replace(/\s/g, '');
        if (existingUser.passport.replace(/\s/g, '') === cleanPassport) {
          field = 'паспортом';
          break;
        }
      }
      
      throw createError({
        statusCode: 409,
        message: `Пользователь с таким ${field} уже существует`,
      });
    }

    // 4. Хешируем пароль
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 5. Создаем пользователя
    const cleanPassport = passport.replace(/\s/g, '');
    const [result] = await pool.execute(
      `INSERT INTO users 
       (first_name, last_name, middle_name, email, phone, passport, gender, birth_date, password_hash, role) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'patient')`,
      [firstName, lastName, middleName || null, email, phone, cleanPassport, gender, birthDate, passwordHash]
    );

    // 6. Создаем медицинскую карту
    const userId = (result as any).insertId;
    await pool.execute(
      'INSERT INTO medical_cards (user_id, created_at) VALUES (?, NOW())',
      [userId]
    );

    console.log('[REGISTER] User created successfully:', userId);

    return {
      message: 'Регистрация успешна',
      userId: userId,
    };

  } catch (error: any) {
    console.error('[REGISTER] Error:', error);
    
    // Если это наша ошибка (400 или 409), пробрасываем её
    if (error.statusCode) {
      throw error;
    }
    
    // Иначе — общая ошибка сервера
    throw createError({
      statusCode: 500,
      message: 'Внутренняя ошибка сервера',
    });
  }
});
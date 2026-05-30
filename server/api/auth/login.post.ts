import { z } from 'zod';
import { userRepository } from '../../repositories/user.repository';
import bcrypt from 'bcryptjs';
import { setAuthCookie, signAuthToken } from '../../utils/jwt';

// Схема валидации
const loginSchema = z.object({
  email: z.string().email('Некорректный email'),
  password: z.string().min(6, 'Пароль должен быть не менее 6 символов'),
});

export default defineEventHandler(async (event) => {
  const body = await readBody(event);

  // 1. Валидация
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: 'Ошибка валидации',
      data: parsed.error.flatten().fieldErrors,
    });
  }

  // 2. Ищем пользователя
  const user = await userRepository.findByEmail(parsed.data.email);

  if (!user) {
    throw createError({
      statusCode: 401,
      message: 'Неверный email или пароль',
    });
  }

  // 🔐 3. ПРОВЕРКА ПАРОЛЯ (вместо пропуска)
  const isPasswordValid = await bcrypt.compare(
    parsed.data.password,
    user.password_hash
  );

  if (!isPasswordValid) {
    throw createError({
      statusCode: 401,
      message: 'Неверный email или пароль',
    });
  }

  console.log(`[AUTH] Вход пользователя: ${user.email}, роль: ${user.role}`);

  const token = signAuthToken({
    id: user.id,
    email: user.email,
    role: user.role,
  });
  setAuthCookie(event, token);

  // 4. Возвращаем данные (без пароля!)
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    first_name: user.first_name,
    middle_name: user.middle_name,
    token,
  };
});
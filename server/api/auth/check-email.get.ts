import pool from '../../db/connection';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const email = query.email as string;

  if (!email) {
    throw createError({
      statusCode: 400,
      message: 'Email не указан',
    });
  }

  // Простая валидация формата email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return {
      exists: false,
      message: 'Некорректный формат email',
    };
  }

  try {
    // Проверяем наличие пользователя с таким email
    const [rows] = await pool.execute(
      'SELECT id, email FROM users WHERE email = ? LIMIT 1',
      [email]
    ) as any;

    return {
      exists: rows.length > 0,
      message: rows.length > 0 ? 'Аккаунт найден ✓' : 'Аккаунт не найден',
    };

  } catch (error) {
    console.error('Check email error:', error);
    throw createError({
      statusCode: 500,
      message: 'Ошибка сервера при проверке email',
    });
  }
});
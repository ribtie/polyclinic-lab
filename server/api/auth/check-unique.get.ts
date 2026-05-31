import pool from '../../db/connection';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const field = query.field as string; // 'email', 'phone', 'passport'
  const value = query.value as string;

  if (!field || !value) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указаны поле или значение для проверки',
    });
  }

  // Разрешаем проверять только эти поля для безопасности
  const allowedFields = ['email', 'phone', 'passport'];
  if (!allowedFields.includes(field)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Недопустимое поле для проверки',
    });
  }

  try {
    let sql = '';
    let params: any[] = [];

    // Нормализуем паспорт (убираем пробелы) перед поиском
    let searchValue = value;
    if (field === 'passport') {
      searchValue = value.replace(/\s/g, '');
    }

    switch (field) {
      case 'email':
        sql = 'SELECT id FROM users WHERE email = ? LIMIT 1';
        params = [searchValue];
        break;
      case 'phone':
        sql = 'SELECT id FROM users WHERE phone = ? LIMIT 1';
        params = [searchValue];
        break;
      case 'passport':
        sql = "SELECT id FROM users WHERE REPLACE(passport, ' ', '') = ? LIMIT 1";
        params = [searchValue];
        break;
    }

    const [rows] = await pool.execute(sql, params) as any;

    // Если rows.length > 0, значит пользователь с такими данными уже есть
    return {
      isUnique: rows.length === 0,
    };

  } catch (error) {
    console.error('Check unique error:', error);
    throw createError({
      statusCode: 500,
      statusMessage: 'Ошибка сервера при проверке уникальности',
    });
  }
});
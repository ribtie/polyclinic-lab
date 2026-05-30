import mysql from 'mysql2/promise';

// Читаем конфиг из переменных окружения (создай .env файл!)
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '12345678',
  database: process.env.DB_NAME || 'clinic_db',
  waitForConnections: true,
  connectionLimit: 10,
});

export default pool;
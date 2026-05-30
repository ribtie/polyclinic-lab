import pool from '../db/connection';

class UserRepository {
  /**
   * Поиск пользователя по email
   * Используется при логине
   */
  async findByEmail(email: string): Promise<any> {
    const [rows] = await pool.execute(
      'SELECT id, email, password_hash, role FROM users WHERE email = ?',
      [email]
    ) as any;

    // Если пользователь найден, возвращаем первую строку, иначе null
    return rows[0] || null;
  }

  /**
   * Поиск пользователя по ID
   * Используется для восстановления сессии или проверки прав
   */
  async findById(id: number): Promise<any> {
    const [rows] = await pool.execute(
      'SELECT id, email, role FROM users WHERE id = ?',
      [id]
    ) as any;

    return rows[0] || null;
  }
}

// Экспортируем единственный экземпляр репозитория (Singleton)
export const userRepository = new UserRepository();
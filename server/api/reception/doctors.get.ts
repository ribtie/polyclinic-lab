import pool from '../../db/connection';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const positionId = query.positionId ? Number(query.positionId) : null;
  const date = query.date as string; // YYYY-MM-DD

  // Рассчитываем день недели на фронтенде безопаснее
  let dayOfWeek: number | null = null;
  if (date) {
    const d = new Date(date + 'T00:00:00');
    let dow = d.getDay(); // 0=Вс, 1=Пн...
    dayOfWeek = dow === 0 ? 7 : dow; // Превращаем в 1=Пн...7=Вс
  }

  let sql = `
    SELECT u.id, u.first_name, u.last_name, u.middle_name, 
           p.id as position_id, p.title as position_title, mc.name as category_name
    FROM users u
    LEFT JOIN positions p ON u.position_id = p.id
    LEFT JOIN medical_categories mc ON p.medical_category_id = mc.id
    WHERE u.role = 'doctor'
      AND (? IS NULL OR p.id = ?)
      AND (? IS NULL OR EXISTS (
        SELECT 1 FROM schedules s WHERE s.user_id = u.id AND s.day_of_week = ?
      ))
    ORDER BY p.title ASC, u.last_name ASC
  `;

  const [rows] = await pool.execute(sql, [positionId, positionId, dayOfWeek, dayOfWeek]) as [any[], any];
  return rows;
});
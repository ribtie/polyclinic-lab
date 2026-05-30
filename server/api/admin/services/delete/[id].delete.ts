import pool from '../../../../db/connection'

export default defineEventHandler(async (event) => {
  try {
    const id = getRouterParam(event, 'id')

    if (!id) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Не передан ID услуги'
      })
    }

    // Приводим к числу или строке, избавляясь от типа undefined
    await pool.execute('DELETE FROM services WHERE id = ?', [id])

    return { success: true }
  } catch (error: any) {
    throw createError({
      statusCode: 500,
      statusMessage: `Ошибка удаления услуги: ${error.message}`
    })
  }
})
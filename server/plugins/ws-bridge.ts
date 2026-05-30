import { broadcastToAll } from '../routes/ws'

export default defineNitroPlugin((nitroApp) => {
  // Регистрируем тот самый хук, который вызывает наше middleware
  nitroApp.hooks.hook('ws:broadcast' as any, (data: any) => {
    // Перенаправляем данные из middleware прямо в сокеты всех браузеров
    broadcastToAll(data)
  })
})
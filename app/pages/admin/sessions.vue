<template>
  <div class="admin-page">
    <h1>Активные сессии</h1>

    <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #ddd;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; gap: 10px; flex-wrap: wrap;">
        <h3 style="margin: 0;">Активные сессии пользователей</h3>
        <button
          type="button"
          style="padding: 8px 12px; border: none; border-radius: 6px; background: #0d6efd; color: white; cursor: pointer;"
          @click="fetchActiveSessions"
        >
          Обновить
        </button>
      </div>

      <div v-if="sessionsLoading" style="text-align: center; padding: 20px;">Загрузка...</div>
      <div v-else-if="activeSessions.length === 0" style="text-align: center; padding: 20px; color: #666;">Активных сессий нет</div>
      <div v-else style="display: flex; flex-direction: column; gap: 10px;">
        <div
          v-for="session in activeSessions"
          :key="`${session.userId}-${session.connectedAt}`"
          style="background: #f8f9fa; border: 1px solid #e9ecef; border-radius: 8px; padding: 12px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;"
        >
          <div>
            <div style="font-weight: 700;">{{ session.fullName }}</div>
            <div style="font-size: 13px; color: #666;">{{ session.email }} | Роль: {{ roleLabels[session.role] || session.role }}</div>
            <div style="font-size: 12px; color: #888;">
              Вход: {{ formatDateTime(session.connectedAt) }} | Активность: {{ formatDateTime(session.lastSeenAt) }}
            </div>
          </div>
          <button
            type="button"
            style="padding: 6px 12px; background: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 13px;"
            @click="revokeSession(session.userId)"
          >
            Завершить сессию
          </button>
        </div>
      </div>
    </div>

    <AdminErrorToast :message="errorMessage" @close="errorMessage = ''" />
  </div>
</template>

<script setup>
const { formatDateTime } = useAdminFormat()
const { errorMessage, showError } = useAdminError()
const { confirm } = useAppConfirm()

const roleLabels = {
  doctor: 'Врач',
  receptionist: 'Регистратор',
  reception: 'Регистратура',
  admin: 'Администратор',
  patient: 'Пациент'
}

const activeSessions = ref([])
const sessionsLoading = ref(false)

const fetchActiveSessions = async () => {
  sessionsLoading.value = true
  try {
    activeSessions.value = await $fetch('/api/admin/sessions/active')
  } catch (err) {
    console.error(err)
    activeSessions.value = []
    showError('Не удалось загрузить активные сессии')
  } finally {
    sessionsLoading.value = false
  }
}

const revokeSession = async (userId) => {
  const confirmed = await confirm('Завершить сессию пользователя?')
  if (!confirmed) return

  try {
    await $fetch('/api/admin/sessions/revoke', {
      method: 'POST',
      body: { userId }
    })
    await fetchActiveSessions()
  } catch (err) {
    console.error(err)
    showError('Не удалось завершить сессию пользователя')
  }
}

onMounted(() => {
  fetchActiveSessions()
})
</script>

<style scoped>
.admin-page {
  max-width: 1200px;
  margin: 40px auto;
  font-family: sans-serif;
  padding: 0 16px;
}
</style>

<template>
  <div class="dashboard">
    <h1>Личный кабинет</h1>
    <p class="welcome">
      Добро пожаловать, <strong>{{ auth.user?.email }}</strong>
      <span class="role-badge">{{ roleLabels[auth.user?.role] || 'Пользователь' }}</span>
    </p>
    <p class="hint">Разделы доступны в шапке сайта.</p>
  </div>
</template>

<script setup lang="ts">
const auth = useAuthStore()

const roleLabels: Record<string, string> = {
  patient: 'Пациент',
  doctor: 'Врач',
  receptionist: 'Регистратура',
  reception: 'Регистратура',
  admin: 'Администратор'
}

onMounted(() => {
  if (!auth.isLoggedIn) {
    navigateTo('/login')
  }
})
</script>

<style scoped>
.dashboard {
  max-width: 700px;
  margin: 40px auto;
  padding: 0 16px;
  font-family: Inter, "Segoe UI", Roboto, Arial, sans-serif;
}

.welcome {
  color: #4b5563;
}

.role-badge {
  display: inline-block;
  margin-left: 8px;
  padding: 2px 10px;
  border-radius: 999px;
  background: #eff6ff;
  color: #1d4ed8;
  font-size: 12px;
  font-weight: 600;
}

.hint {
  color: #6b7280;
}
</style>

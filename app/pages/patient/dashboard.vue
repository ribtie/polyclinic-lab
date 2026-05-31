<template>
  <div class="dashboard">
    <h1>Личный кабинет</h1>
    <p class="welcome">
      Добро пожаловать
    </p>

    <div v-if="auth.user?.role === 'patient'" class="navigation-buttons">
      <NuxtLink 
        v-for="link in patientLinks" 
        :key="link.to" 
        :to="link.to" 
        class="nav-btn"
      >
        {{ link.label }}
      </NuxtLink>
    </div>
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

const patientLinks = [
  { to: '/patient/new-appointment', label: 'Запись на приём' },
  { to: '/patient/my-appointments', label: 'Мои записи' },
  { to: '/guest/pricelist', label: 'Прейскурант услуг' }
]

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
  margin-bottom: 32px;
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

.navigation-buttons {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.nav-btn {
  display: block;
  width: 100%;
  padding: 18px 24px;
  background-color: #2563eb;
  color: #ffffff;
  text-decoration: none;
  border-radius: 8px;
  font-weight: 600;
  font-size: 16px;
  text-align: center;
  box-sizing: border-box;
  transition: background-color 0.2s, transform 0.1s;
}

.nav-btn:hover {
  background-color: #1d4ed8;
}

.nav-btn:active {
  transform: scale(0.99);
}
</style>
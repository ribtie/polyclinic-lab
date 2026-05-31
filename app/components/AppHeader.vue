<template>
  <header class="header">
    <div class="header-inner">
      <div class="left">
        <button
          class="burger"
          type="button"
          :aria-expanded="menuOpen ? 'true' : 'false'"
          aria-controls="app-header-mobile"
          aria-label="Открыть меню"
          @click="menuOpen = !menuOpen"
        >
          <span class="burger-lines" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>

        <nav class="nav nav--desktop">
        <NuxtLink
          v-for="link in navLinks"
          :key="link.to"
          :to="link.to"
          class="nav-link"
          :class="{ 'nav-link--active': isActive(link) }"
        >
          {{ link.label }}
        </NuxtLink>
      </nav>

      </div>

      <div class="auth-block auth-block--desktop">
        <NuxtLink v-if="!auth.isLoggedIn" class="action-btn action-btn--link" to="/register">
          Регистрация
        </NuxtLink>

        <span v-if="auth.isLoggedIn" class="email">{{ auth.user?.email }}</span>
        <button v-if="auth.isLoggedIn" class="action-btn" type="button" @click="auth.logout">
          Выйти
        </button>
        <NuxtLink v-else class="action-btn action-btn--link" to="/login">Вход</NuxtLink>
      </div>
    </div>

    <div v-show="menuOpen" id="app-header-mobile" class="mobile-panel">
      <nav class="nav nav--mobile" aria-label="Мобильное меню">
        <NuxtLink
          v-for="link in navLinks"
          :key="link.to"
          :to="link.to"
          class="nav-link nav-link--mobile"
          :class="{ 'nav-link--active': isActive(link) }"
          @click="closeMenu"
        >
          {{ link.label }}
        </NuxtLink>
      </nav>

      <div class="auth-block auth-block--mobile">
        <NuxtLink
          v-if="!auth.isLoggedIn"
          class="action-btn action-btn--link action-btn--mobile"
          to="/register"
          @click="closeMenu"
        >
          Регистрация
        </NuxtLink>

        <span v-if="auth.isLoggedIn" class="email">{{ auth.user?.email }}</span>
        <button
          v-if="auth.isLoggedIn"
          class="action-btn action-btn--mobile"
          type="button"
          @click="() => { closeMenu(); auth.logout() }"
        >
          Выйти
        </button>
        <NuxtLink
          v-else
          class="action-btn action-btn--link action-btn--mobile"
          to="/login"
          @click="closeMenu"
        >
          Вход
        </NuxtLink>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
type NavLink = {
  to: string
  label: string
  match?: (path: string) => boolean
}

const auth = useAuthStore()
const route = useRoute()
const menuOpen = ref(false)

function closeMenu() {
  menuOpen.value = false
}

watch(
  () => route.path,
  () => {
    closeMenu()
  }
)

onMounted(() => {
  const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') closeMenu()
  }
  window.addEventListener('keydown', onKeydown)
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
})

const pricelistLink: NavLink = {
  to: '/guest/pricelist',
  label: 'Прейскурант',
  match: (p) => p.startsWith('/guest/pricelist')
}

const scheduleLink: NavLink = {
  to: '/guest/schedule',
  label: 'Расписание врачей',
  match: (p) => p.startsWith('/guest/schedule')
}

const guestLinks = computed<NavLink[]>(() => {
  if (auth.isLoggedIn) return []
  return [
    { to: '/', label: 'Главная', match: (p) => p === '/' },
    scheduleLink,
    pricelistLink
  ]
})

const roleLinks = computed<NavLink[]>(() => {
  const role = auth.role
  if (!auth.isLoggedIn || !role) return []

  if (role === 'patient') {
    return [
      { to: '/patient/dashboard', label: 'Личный кабинет', match: (p) => p.startsWith('/patient/dashboard') },
      pricelistLink
    ]
  }

  if (role === 'doctor') {
    return [
      { to: '/doctor/schedule', label: 'Моё расписание', match: (p) => p.startsWith('/doctor/schedule') },
      { to: '/doctor/appointments', label: 'Приёмы', match: (p) => p.startsWith('/doctor/appointments') }
    ]
  }

  if (role === 'receptionist' || role === 'reception') {
    return [
      { to: '/reception/dashboard', label: 'Регистратура', match: (p) => p.startsWith('/reception') }
    ]
  }

  if (role === 'admin') {
    return [
      { to: '/admin/employees', label: 'Сотрудники', match: (p) => p.startsWith('/admin/employees') },
      { to: '/admin/sessions', label: 'Активные сессии', match: (p) => p.startsWith('/admin/sessions') },
      { to: '/admin/services', label: 'Услуги', match: (p) => p.startsWith('/admin/services') },
      { to: '/admin/contracts', label: 'Договоры', match: (p) => p.startsWith('/admin/contracts') }
    ]
  }

  return []
})

const navLinks = computed(() => {
  const links = [...guestLinks.value, ...roleLinks.value]
  if (auth.isLoggedIn && !links.some((l) => l.to === scheduleLink.to)) {
    links.push(scheduleLink)
  }
  return links
})

function isActive(link: NavLink) {
  if (link.match) return link.match(route.path)
  return route.path === link.to || route.path.startsWith(`${link.to}/`)
}
</script>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 40;
  background: #ffffff;
  border-bottom: 1px solid #e5e7eb;
  font-family: Inter, "Segoe UI", Roboto, Arial, sans-serif;
  box-shadow: 0 1px 8px rgba(15, 23, 42, 0.05);
}

.header-inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 12px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.left {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.burger {
  display: none;
  border: 1px solid #d1d5db;
  background: #ffffff;
  color: #111827;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s ease;
  padding: 0;
  align-items: center;
  justify-content: center;
}

.burger:hover {
  border-color: #9ca3af;
  background: #f9fafb;
}

.burger-lines {
  width: 18px;
  height: 14px;
  display: inline-flex;
  flex-direction: column;
  justify-content: space-between;
}

.burger-lines > span {
  display: block;
  height: 2px;
  background: #111827;
  border-radius: 2px;
}

.nav {
  display: flex;
  align-items: center;
  gap: 6px;
}

.nav-link {
  text-decoration: none;
  color: #374151;
  padding: 8px 12px;
  border-radius: 8px;
  transition: background 0.2s ease, color 0.2s ease;
  font-weight: 500;
  font-size: 14px;
  border: 1px solid transparent;
}

.nav-link:hover {
  background: #f3f4f6;
}

.nav-link--active {
  background: #eff6ff;
  color: #1d4ed8;
  border-color: #bfdbfe;
  font-weight: 600;
}

.auth-block {
  display: flex;
  align-items: center;
  gap: 10px;
}

.email {
  font-size: 13px;
  color: #6b7280;
}

.action-btn {
  border: 1px solid #d1d5db;
  background: #ffffff;
  color: #111827;
  padding: 7px 12px;
  border-radius: 8px;
  cursor: pointer;
  text-decoration: none;
  font-size: 14px;
  transition: all 0.2s ease;
  font-family: inherit;
}

.action-btn:hover {
  border-color: #9ca3af;
  background: #f9fafb;
}

.action-btn--link {
  display: inline-block;
}

.mobile-panel {
  display: none;
}

@media (max-width: 768px) {
  .header-inner {
    padding: 10px 12px;
  }

  .burger {
    display: inline-flex;
  }

  .nav--desktop,
  .auth-block--desktop {
    display: none;
  }

  .mobile-panel {
    display: block;
    border-top: 1px solid #e5e7eb;
    background: #ffffff;
  }

  .nav--mobile {
    padding: 10px 12px 0 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .nav-link--mobile {
    width: 100%;
    padding: 10px 12px;
  }

  .auth-block--mobile {
    padding: 10px 12px 12px 12px;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }

  .action-btn--mobile {
    width: 100%;
    text-align: center;
  }
}
</style>

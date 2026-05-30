export default defineNuxtRouteMiddleware((to) => {
  const authStore = useAuthStore()
  const publicPages = ['/', '/login', '/register', '/forbidden', '/guest/schedule']

  if (publicPages.includes(to.path)) {
    return
  }

  if (!authStore.isLoggedIn) {
    return navigateTo('/login')
  }

  if (authStore.isLoggedIn) {
    if (to.path === '/login' || to.path === '/register') {
      return navigateTo('/')
    }

    const userRole = authStore.role
    
    if (to.path.startsWith('/admin') && userRole !== 'admin') {
      return navigateTo('/forbidden')
    }
    if (to.path.startsWith('/doctor') && userRole !== 'doctor') {
      return navigateTo('/forbidden')
    }
    if (to.path.startsWith('/patient') && userRole !== 'patient') {
      return navigateTo('/forbidden')
    }
    if (to.path.startsWith('/reception') && userRole !== 'reception' && userRole !== 'receptionist') {
      return navigateTo('/forbidden')
    }
  }
})
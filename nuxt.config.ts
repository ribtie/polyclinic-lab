export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@pinia/nuxt'],
  ssr: false,
  nitro: {
    experimental: {
      websocket: true
    }
  },

  routeRules: {
    '/admin/**': { ssr: false },
    '/doctor/**': { ssr: false },
    '/patient/**': { ssr: false },
    '/reception/**': { ssr: false }
  }

})

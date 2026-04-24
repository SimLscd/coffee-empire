export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui'
  ],

  devtools: { enabled: true },

  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    public: {
      apiBase: 'http://localhost:3001/api',
      wsBase: 'http://localhost:3001'
    }
  },

  compatibilityDate: '2025-01-15'
})

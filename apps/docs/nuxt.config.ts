import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-01-01',
  devtools: { enabled: false },
  modules: [
    '@veylo-ui/nuxt',
    '@nuxt/content',
  ],
  veylo: {
    // Imported directly in `~/assets/css/main.css` so Tailwind CSS v4 statically scans `@theme inline`.
    css: false,
  },
  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [
      tailwindcss(),
    ],
  },
})

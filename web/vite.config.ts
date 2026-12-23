import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    react(),
    // Instalável e offline: o app e os guias ficam em cache; o modelo de IA,
    // quando usado, fica no cache do próprio navegador.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Vellum',
        short_name: 'Vellum',
        description: 'Base de conhecimento com busca e IA para analistas de suporte.',
        lang: 'pt-BR',
        theme_color: '#14151d',
        background_color: '#faf9f5',
        display: 'standalone',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,json}'], maximumFileSizeToCacheInBytes: 6 * 1024 * 1024 },
    }),
  ],
  // Caminhos relativos: funciona no GitHub Pages (/Vellum/) e aberto localmente.
  base: './',
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: { provider: 'v8', include: ['src/lib/**'], reporter: ['text-summary', 'json-summary'] },
  },
})

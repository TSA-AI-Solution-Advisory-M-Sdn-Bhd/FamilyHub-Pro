import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import lhdnNews from './api/lhdn-news.js'
import data from './api/data.js'
import session from './api/session.js'
import users from './api/users.js'

// `npm run dev` and `npm run preview` answer /api/... like Vercel does
const apiPlugin = (): Plugin => {
  const use = ({ middlewares }: { middlewares: Connect.Server }) => {
    middlewares.use('/api/data', data)
    middlewares.use('/api/lhdn-news', lhdnNews)
    middlewares.use('/api/session', session)
    middlewares.use('/api/users', users)
  }
  return {
    name: 'api',
    config: (_, { mode }) => {
      // For these functions, which run in this process
      Object.assign(process.env, loadEnv(mode, process.cwd(), ['DATABASE_URL', 'SETUP_CODE']))
      return { define: { __HAS_DATABASE__: JSON.stringify(!!process.env.DATABASE_URL) } }
    },
    configureServer: use,
    configurePreviewServer: use,
  }
}

// `define: { 'process.env': process.env }` used to inline the ENTIRE build
// environment into the public JS bundle — any server-side secret that happened
// to be exported at build time shipped to every visitor. Vite already exposes
// VITE_* variables through import.meta.env. Of the database, the bundle only
// learns whether there is one.
export default defineConfig({
  plugins: [
    react(),
    apiPlugin(),
    VitePWA({
      // Ask before updating (components/PwaStatus.tsx): an automatic reload
      // could throw away a half-filled form.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'FamilyHub Pro',
        short_name: 'FamilyHub',
        description: 'Smart family manager: calendar, inventory, bills and subscriptions for every home.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#a5cbf0',
        background_color: '#d3e4f8',
        categories: ['lifestyle', 'productivity', 'finance'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Calendar', url: '/#/calendar', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
          { name: 'Bills', url: '/#/bills', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
          { name: 'Inventory', url: '/#/inventory', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html}'],
        // Only fonts and decorative images are cached at runtime. Requests to
        // api/ and to AI services always go to the network.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-files',
              expiration: { maxEntries: 200, maxAgeSeconds: 365 * 24 * 60 * 60 },
            },
          },
          {
            urlPattern: ({ url }) => ['https://ui-avatars.com', 'https://images.unsplash.com'].includes(url.origin),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'remote-images',
              // Cross-origin responses count as several MB of quota each, so keep few.
              // (Requesting them with CORS fails: ui-avatars.com sometimes sends a
              // duplicate Access-Control-Allow-Origin header.)
              expiration: { maxEntries: 30, maxAgeSeconds: 30 * 24 * 60 * 60, purgeOnQuotaError: true },
            },
          },
        ],
      },
    }),
  ],
})

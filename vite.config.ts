import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'
import { copyFileSync, existsSync } from 'node:fs'

/**
 * GitHub Pages serves this repo under /buenasmigas/, so the production build
 * needs that prefix. The dev server stays at the root, which keeps the
 * Supabase Site URL for development a plain http://localhost:5178.
 */
const REPO_BASE = '/buenasmigas/'

/**
 * GitHub Pages has no SPA rewrite: a hard load of /buenasmigas/planner would
 * 404. Serving the same document as 404.html makes Pages hand the app back,
 * and the router then resolves the path as usual.
 */
function spaFallback(outDir = 'dist') {
  return {
    name: 'spa-404-fallback',
    enforce: 'post' as const,
    closeBundle() {
      const index = `${outDir}/index.html`
      if (existsSync(index)) copyFileSync(index, `${outDir}/404.html`)
    },
  }
}

export default defineConfig(({ mode }) => {
  const base = mode === 'production' ? REPO_BASE : '/'
  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg', 'icon-maskable.svg', 'apple-touch-icon.png',
          'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
        ],
        manifest: {
          name: 'Buenas Migas',
          // Entero también debajo del icono. Doce caracteres es lo que
          // recomienda web.dev para no arriesgarse, no un límite: iOS
          // primero aprieta el espaciado y solo recorta si aun así no
          // cabe. Con letras estrechas como estas, cabe.
          short_name: 'Buenas Migas',
          description: 'Shared baby food tracker and meal planner',
          theme_color: '#FAF8F3',
          background_color: '#FAF8F3',
          display: 'standalone',
          orientation: 'portrait',
          id: base,
          start_url: base,
          scope: base,
          // PNG first: Safari ignores SVG icons outright, and several installers
          // only look for a raster icon of a known size.
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          navigateFallback: `${base}index.html`,
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.pathname.includes('/storage/v1/object/'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'buenasmigas-images',
                expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
                // A private photo is read through a signed link, and the
                // signature changes every time it is renewed. Without this the
                // phone would download the same picture again every week.
                matchOptions: { ignoreSearch: true },
              },
            },
          ],
        },
      }),
      spaFallback(),
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: { port: 5178 },
  }
})

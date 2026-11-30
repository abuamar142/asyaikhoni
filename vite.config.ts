import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Prerender only the static pages. Anything that reads the database is
// server-rendered per request so an edit in /admin shows up immediately
// instead of waiting for the next build.
export default defineConfig({
  server: { port: 5173 },
  resolve: {
    // Explicit alias: the server-function split module is virtual and does not
    // always see tsconfig-path resolution, which broke the Docker build.
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      prerender: {
        enabled: true,
        crawlLinks: false,
        filter: ({ path }) => path === '/' || path === '/sejarah',
      },
    }),
    viteReact(),
  ],
})
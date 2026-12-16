import { resolve } from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Prerender only the static pages. Anything that reads the database —
// termasuk beranda (galeri) dan /sejarah — dirender per request supaya edit
// di /admin langsung tampil tanpa menunggu build berikutnya.
export default defineConfig({
  server: { port: 5173 },
  resolve: {
    // Explicit alias: the server-function split module is virtual and does not
    // always see tsconfig-path resolution, which broke the Docker build.
    // process.cwd(): Vite may evaluate a bundled copy of this config from a
    // temp path, where import.meta.url no longer points at the project root.
    alias: { '@': resolve(process.cwd(), 'src') },
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      prerender: {
        enabled: true,
        crawlLinks: false,
        filter: ({ path }) => path === '/sejarah',
      },
    }),
    viteReact(),
  ],
})
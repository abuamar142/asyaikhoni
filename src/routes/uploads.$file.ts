import { createFileRoute } from '@tanstack/react-router'
import { readFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'

const TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
}

export const Route = createFileRoute('/uploads/$file')({
  server: {
    handlers: {
      GET: async ({ params }: { params: { file: string } }) => {
        const name = basename(params.file)
        const dir = process.env.UPLOAD_DIR ?? './uploads'
        try {
          const bytes = await readFile(join(dir, name))
          return new Response(new Uint8Array(bytes), {
            headers: {
              'Content-Type': TYPES[extname(name).toLowerCase()] ?? 'application/octet-stream',
              'Cache-Control': 'public, max-age=31536000, immutable',
            },
          })
        } catch {
          return new Response('Not found', { status: 404 })
        }
      },
    },
  },
})

import { createFileRoute } from '@tanstack/react-router'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

import { auth } from '@/server/auth'

const MAX_BYTES = 5 * 1024 * 1024
const ALLOWED: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
}

export const Route = createFileRoute('/api/upload')({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        const session = await auth.api.getSession({ headers: request.headers })
        const role = session?.user.role ?? ''
        if (!session || !role.split(',').map((part) => part.trim()).includes('admin')) {
          return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 })
        }

        const form = await request.formData()
        const file = form.get('file')
        if (!(file instanceof File)) {
          return Response.json({ error: 'FILE_REQUIRED' }, { status: 400 })
        }
        if (file.size > MAX_BYTES) {
          return Response.json({ error: 'Maksimal 5 MB' }, { status: 413 })
        }
        const extension = ALLOWED[file.type]
        if (!extension) {
          return Response.json({ error: 'Tipe file harus PNG, JPEG, WebP, AVIF, atau SVG' }, { status: 415 })
        }

        const dir = process.env.UPLOAD_DIR ?? './uploads'
        await mkdir(dir, { recursive: true })
        const name = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${extension}`
        const bytes = new Uint8Array(await file.arrayBuffer())
        await Bun.write(join(dir, name), bytes)

        return Response.json({ url: `/uploads/${name}` })
      },
    },
  },
})
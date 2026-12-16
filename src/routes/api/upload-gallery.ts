import { createFileRoute } from '@tanstack/react-router'

import { validateGalleryFile } from '@/lib/gallery'
import { auth } from '@/server/auth'
import { processGalleryPhoto } from '@/server/gallery-file.server'

export const Route = createFileRoute('/api/upload-gallery')({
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
        const invalid = validateGalleryFile({ type: file.type, size: file.size })
        if (invalid) return Response.json({ error: invalid }, { status: 400 })

        try {
          const bytes = new Uint8Array(await file.arrayBuffer())
          const result = await processGalleryPhoto(bytes)
          return Response.json(result)
        } catch (error) {
          console.error('upload-gallery: gagal memproses foto', error)
          const message =
            error instanceof Error && error.message.startsWith('Foto terlalu kecil')
              ? error.message
              : 'Gambar tidak bisa diproses. Pastikan file adalah foto yang valid.'
          return Response.json({ error: message }, { status: 422 })
        }
      },
    },
  },
})

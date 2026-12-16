import { createFileRoute } from '@tanstack/react-router'

import { validasiFileGaleri } from '@/lib/galeri'
import { auth } from '@/server/auth'
import { prosesFotoGaleri } from '@/server/galeri-file.server'

export const Route = createFileRoute('/api/upload-galeri')({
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
        const invalid = validasiFileGaleri({ type: file.type, size: file.size })
        if (invalid) return Response.json({ error: invalid }, { status: 400 })

        try {
          const bytes = new Uint8Array(await file.arrayBuffer())
          const hasil = await prosesFotoGaleri(bytes)
          return Response.json(hasil)
        } catch (error) {
          console.error('upload-galeri: gagal memproses foto', error)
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

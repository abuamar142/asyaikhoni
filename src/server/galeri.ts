import { asc, eq } from 'drizzle-orm'
import { z } from 'zod'

import { createServerFn } from '@tanstack/react-start'

import { db } from '@/db/client'
import { galeris, type Galeri } from '@/db/schema'
import type { GaleriFoto, GaleriVarian } from '@/lib/types'
import { hapusFileGaleri } from '@/server/galeri-file.server'
import { requireAdminSession } from '@/server/session.server'

function present(row: Galeri): GaleriFoto {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

const varianSchema = z.object({
  lebar: z.number().int().min(40).max(4000),
  avif: z
    .string()
    .min(1)
    .max(300)
    .refine((url) => url.startsWith('/uploads/') || url.startsWith('/galeri/'), 'Path gambar tidak valid'),
  webp: z
    .string()
    .min(1)
    .max(300)
    .refine((url) => url.startsWith('/uploads/') || url.startsWith('/galeri/'), 'Path gambar tidak valid'),
})

const gambarSchema = z.object({
  width: z.number().int().min(120).max(10000),
  height: z.number().int().min(120).max(10000),
  varian: z.array(varianSchema).min(1).max(8),
})

const saveSchema = z.object({
  id: z.string().trim().min(1).max(64).optional(),
  caption: z.string().trim().min(1, 'Caption wajib diisi').max(120),
  kategori: z.enum(['Gedung', 'Fasilitas', 'Kegiatan', 'Detail']),
  alt: z.string().trim().max(240),
  urutan: z.number().int().min(0).max(9999),
  tampil: z.boolean(),
  tampilBeranda: z.boolean(),
  gambar: gambarSchema.optional(),
})

export const listGaleriPublik = createServerFn({ method: 'GET' }).handler(
  async (): Promise<GaleriFoto[]> => {
    const rows = await db
      .select()
      .from(galeris)
      .where(eq(galeris.tampil, true))
      .orderBy(asc(galeris.urutan), asc(galeris.createdAt), asc(galeris.id))
    return rows.map(present)
  },
)

export const listGaleriAdmin = createServerFn({ method: 'GET' }).handler(
  async (): Promise<GaleriFoto[]> => {
    await requireAdminSession()
    const rows = await db
      .select()
      .from(galeris)
      .orderBy(asc(galeris.urutan), asc(galeris.createdAt), asc(galeris.id))
    return rows.map(present)
  },
)

export const saveGaleri = createServerFn({ method: 'POST' })
  .validator(saveSchema)
  .handler(async ({ data }): Promise<GaleriFoto> => {
    await requireAdminSession()
    const now = new Date()
    const values = {
      caption: data.caption,
      kategori: data.kategori,
      alt: data.alt,
      urutan: data.urutan,
      tampil: data.tampil,
      tampilBeranda: data.tampil ? data.tampilBeranda : false,
      updatedAt: now,
    }

    if (data.id) {
      const existingRows = await db
        .select()
        .from(galeris)
        .where(eq(galeris.id, data.id))
        .limit(1)
      const existing = existingRows[0]
      if (!existing) throw new Error('Foto tidak ditemukan.')

      const gambar = data.gambar
      const updatedRows = await db
        .update(galeris)
        .set(
          gambar
            ? {
                ...values,
                width: gambar.width,
                height: gambar.height,
                varian: gambar.varian,
              }
            : values,
        )
        .where(eq(galeris.id, data.id))
        .returning()
      const row = updatedRows[0]
      if (!row) throw new Error('Gagal menyimpan foto.')

      if (gambar) await hapusFileGaleri(existing.varian)
      return present(row)
    }

    if (!data.gambar) throw new Error('Pilih foto terlebih dahulu.')
    const inserted = await db
      .insert(galeris)
      .values({
        id: crypto.randomUUID(),
        ...values,
        width: data.gambar.width,
        height: data.gambar.height,
        varian: data.gambar.varian,
      })
      .returning()
    const row = inserted[0]
    if (!row) throw new Error('Gagal menyimpan foto.')
    return present(row)
  })

export const deleteGaleri = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    await requireAdminSession()
    const rows = await db
      .select({ id: galeris.id, varian: galeris.varian })
      .from(galeris)
      .where(eq(galeris.id, data.id))
      .limit(1)
    const row = rows[0]
    if (!row) throw new Error('Foto tidak ditemukan.')
    await db.delete(galeris).where(eq(galeris.id, data.id))
    await hapusFileGaleri(row.varian as GaleriVarian[])
    return { ok: true }
  })

export const geserGaleri = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      arah: z.enum(['naik', 'turun']),
    }),
  )
  .handler(async ({ data }): Promise<{ ok: true }> => {
    await requireAdminSession()
    const rows = await db
      .select({ id: galeris.id, urutan: galeris.urutan })
      .from(galeris)
      .orderBy(asc(galeris.urutan), asc(galeris.createdAt), asc(galeris.id))

    const index = rows.findIndex((row) => row.id === data.id)
    if (index < 0) throw new Error('Foto tidak ditemukan.')
    const tetangga = data.arah === 'naik' ? index - 1 : index + 1
    const a = rows[index]
    const b = rows[tetangga]
    if (!a || !b) return { ok: true }

    const reordered = [...rows]
    reordered[index] = b
    reordered[tetangga] = a

    const now = new Date()
    await db.transaction(async (tx) => {
      for (let i = 0; i < reordered.length; i += 1) {
        const item = reordered[i]
        if (item && item.urutan !== i + 1) {
          await tx
            .update(galeris)
            .set({ urutan: i + 1, updatedAt: now })
            .where(eq(galeris.id, item.id))
        }
      }
    })
    return { ok: true }
  })

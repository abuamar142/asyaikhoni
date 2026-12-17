import { asc, eq } from 'drizzle-orm'
import { z } from 'zod'

import { createServerFn } from '@tanstack/react-start'

import { db } from '@/db/client'
import { galleries, type Gallery } from '@/db/schema'
import { GALLERY_CATEGORIES, unreferencedUploadUrls } from '@/lib/gallery'
import type { GalleryPhoto, GalleryVariant } from '@/lib/types'
import { deleteGalleryFiles } from '@/server/gallery-file.server'
import { requireAdminSession } from '@/server/session.server'

function present(row: Gallery): GalleryPhoto {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

const variantSchema = z.object({
  width: z.number().int().min(40).max(4000),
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

const imageSchema = z.object({
  width: z.number().int().min(120).max(10000),
  height: z.number().int().min(120).max(10000),
  variants: z.array(variantSchema).min(1).max(8),
})

const saveSchema = z.object({
  id: z.string().trim().min(1).max(64).optional(),
  caption: z.string().trim().min(1, 'Caption wajib diisi').max(120),
  category: z.enum([...GALLERY_CATEGORIES] as [GalleryPhoto['category'], ...GalleryPhoto['category'][]]),
  alt: z.string().trim().max(240),
  sortOrder: z.number().int().min(0).max(9999),
  visible: z.boolean(),
  showOnHome: z.boolean(),
  image: imageSchema.optional(),
})

export const listPublicGalleries = createServerFn({ method: 'GET' }).handler(
  async (): Promise<GalleryPhoto[]> => {
    const rows = await db
      .select()
      .from(galleries)
      .where(eq(galleries.visible, true))
      .orderBy(asc(galleries.sortOrder), asc(galleries.createdAt), asc(galleries.id))
    return rows.map(present)
  },
)

export const listAdminGalleries = createServerFn({ method: 'GET' }).handler(
  async (): Promise<GalleryPhoto[]> => {
    await requireAdminSession()
    const rows = await db
      .select()
      .from(galleries)
      .orderBy(asc(galleries.sortOrder), asc(galleries.createdAt), asc(galleries.id))
    return rows.map(present)
  },
)

export const saveGallery = createServerFn({ method: 'POST' })
  .validator(saveSchema)
  .handler(async ({ data }): Promise<GalleryPhoto> => {
    await requireAdminSession()
    const now = new Date()
    const values = {
      caption: data.caption,
      category: data.category,
      alt: data.alt,
      sortOrder: data.sortOrder,
      visible: data.visible,
      showOnHome: data.visible ? data.showOnHome : false,
      updatedAt: now,
    }

    if (data.id) {
      const existingRows = await db
        .select()
        .from(galleries)
        .where(eq(galleries.id, data.id))
        .limit(1)
      const existing = existingRows[0]
      if (!existing) throw new Error('Foto tidak ditemukan.')

      const image = data.image
      const updatedRows = await db
        .update(galleries)
        .set(
          image
            ? {
                ...values,
                width: image.width,
                height: image.height,
                variants: image.variants,
              }
            : values,
        )
        .where(eq(galleries.id, data.id))
        .returning()
      const row = updatedRows[0]
      if (!row) throw new Error('Gagal menyimpan foto.')

      if (image) await deleteGalleryFiles(existing.variants)
      return present(row)
    }

    if (!data.image) throw new Error('Pilih foto terlebih dahulu.')
    const inserted = await db
      .insert(galleries)
      .values({
        id: crypto.randomUUID(),
        ...values,
        width: data.image.width,
        height: data.image.height,
        variants: data.image.variants,
      })
      .returning()
    const row = inserted[0]
    if (!row) throw new Error('Gagal menyimpan foto.')
    return present(row)
  })

export const discardGalleryUpload = createServerFn({ method: 'POST' })
  .validator(z.object({ variants: z.array(variantSchema).min(1).max(8) }))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    await requireAdminSession()
    const rows = await db.select({ variants: galleries.variants }).from(galleries)
    const urls = unreferencedUploadUrls(data.variants, rows)
    await deleteGalleryFiles(
      urls.map((url) => ({ width: 0, avif: url, webp: url })),
    )
    return { ok: true }
  })

export const deleteGallery = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    await requireAdminSession()
    const rows = await db
      .select({ id: galleries.id, variants: galleries.variants })
      .from(galleries)
      .where(eq(galleries.id, data.id))
      .limit(1)
    const row = rows[0]
    if (!row) throw new Error('Foto tidak ditemukan.')
    await db.delete(galleries).where(eq(galleries.id, data.id))
    await deleteGalleryFiles(row.variants as GalleryVariant[])
    return { ok: true }
  })

export const moveGallery = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      id: z.string().min(1).max(64),
      direction: z.enum(['up', 'down']),
    }),
  )
  .handler(async ({ data }): Promise<{ ok: true }> => {
    await requireAdminSession()
    const rows = await db
      .select({ id: galleries.id, sortOrder: galleries.sortOrder })
      .from(galleries)
      .orderBy(asc(galleries.sortOrder), asc(galleries.createdAt), asc(galleries.id))

    const index = rows.findIndex((row) => row.id === data.id)
    if (index < 0) throw new Error('Foto tidak ditemukan.')
    const neighbor = data.direction === 'up' ? index - 1 : index + 1
    const current = rows[index]
    const target = rows[neighbor]
    if (!current || !target) return { ok: true }

    const reordered = [...rows]
    reordered[index] = target
    reordered[neighbor] = current

    const now = new Date()
    await db.transaction(async (tx) => {
      for (let i = 0; i < reordered.length; i += 1) {
        const item = reordered[i]
        if (item && item.sortOrder !== i + 1) {
          await tx
            .update(galleries)
            .set({ sortOrder: i + 1, updatedAt: now })
            .where(eq(galleries.id, item.id))
        }
      }
    })
    return { ok: true }
  })

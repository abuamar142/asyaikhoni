import { asc, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { createServerFn } from '@tanstack/react-start'

import { db } from '@/db/client'
import { amalans, kategoris } from '@/db/schema'
import type { Kategori } from '@/lib/types'
import { requireAdminSession } from '@/server/session.server'
import { slugify } from '@/lib/utils'

function present(row: typeof kategoris.$inferSelect): Kategori {
  return {
    id: row.id,
    nama: row.nama,
    slug: row.slug,
    deskripsi: row.deskripsi,
  }
}

async function uniqueSlug(nama: string, slug: string | undefined, excludeId?: string): Promise<string> {
  const base = slugify(slug || nama) || crypto.randomUUID().slice(0, 8)
  let candidate = base
  let suffix = 2
  for (;;) {
    const rows = await db.select({ id: kategoris.id }).from(kategoris).where(eq(kategoris.slug, candidate))
    const clash = rows.find((row) => row.id !== excludeId)
    if (!clash) return candidate
    candidate = `${base}-${suffix++}`
  }
}

export const listKategori = createServerFn({ method: 'GET' }).handler(
  async (): Promise<Kategori[]> => {
    const rows = await db.select().from(kategoris).orderBy(asc(kategoris.nama))
    return rows.map(present)
  },
)

const saveSchema = z.object({
  id: z.string().optional(),
  nama: z.string().trim().min(1, 'Nama kategori wajib diisi').max(120),
  slug: z.string().trim().max(120).optional(),
  deskripsi: z.string().trim().max(500).optional(),
})

export const saveKategori = createServerFn({ method: 'POST' })
  .validator(saveSchema)
  .handler(async ({ data }): Promise<Kategori> => {
    await requireAdminSession()
    const slug = await uniqueSlug(data.nama, data.slug, data.id)
    const values = {
      nama: data.nama,
      slug,
      deskripsi: data.deskripsi ?? '',
      updatedAt: new Date(),
    }

    if (data.id) {
      const rows = await db.update(kategoris).set(values).where(eq(kategoris.id, data.id)).returning()
      const row = rows[0]
      if (!row) throw new Error('Kategori tidak ditemukan')
      return present(row)
    }

    const rows = await db
      .insert(kategoris)
      .values({ id: crypto.randomUUID(), ...values })
      .returning()
    const row = rows[0]
    if (!row) throw new Error('Gagal menyimpan kategori')
    return present(row)
  })

export const deleteKategori = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    await requireAdminSession()

    const used = await db
      .select({ id: amalans.id })
      .from(amalans)
      .where(sql`${amalans.kategoriIds} @> ${JSON.stringify([data.id])}::jsonb`)
      .limit(1)
    if (used[0]) {
      throw new Error('Kategori masih dipakai amalan; lepaskan dulu dari amalan tersebut')
    }

    await db.delete(kategoris).where(eq(kategoris.id, data.id))
    return { ok: true }
  })
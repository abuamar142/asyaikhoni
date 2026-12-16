import { asc, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { createServerFn } from '@tanstack/react-start'

import { db } from '@/db/client'
import { categories, practices } from '@/db/schema'
import type { Category } from '@/lib/types'
import { requireAdminSession } from '@/server/session.server'
import { slugify } from '@/lib/utils'

function present(row: typeof categories.$inferSelect): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
  }
}

async function uniqueSlug(name: string, slug: string | undefined, excludeId?: string): Promise<string> {
  const base = slugify(slug || name) || crypto.randomUUID().slice(0, 8)
  let candidate = base
  let suffix = 2
  for (;;) {
    const rows = await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, candidate))
    const clash = rows.find((row) => row.id !== excludeId)
    if (!clash) return candidate
    candidate = `${base}-${suffix++}`
  }
}

export const listCategories = createServerFn({ method: 'GET' }).handler(
  async (): Promise<Category[]> => {
    const rows = await db.select().from(categories).orderBy(asc(categories.name))
    return rows.map(present)
  },
)

const saveSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, 'Nama kategori wajib diisi').max(120),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(500).optional(),
})

export const saveCategory = createServerFn({ method: 'POST' })
  .validator(saveSchema)
  .handler(async ({ data }): Promise<Category> => {
    await requireAdminSession()
    const slug = await uniqueSlug(data.name, data.slug, data.id)
    const values = {
      name: data.name,
      slug,
      description: data.description ?? '',
      updatedAt: new Date(),
    }

    if (data.id) {
      const rows = await db.update(categories).set(values).where(eq(categories.id, data.id)).returning()
      const row = rows[0]
      if (!row) throw new Error('Kategori tidak ditemukan')
      return present(row)
    }

    const rows = await db
      .insert(categories)
      .values({ id: crypto.randomUUID(), ...values })
      .returning()
    const row = rows[0]
    if (!row) throw new Error('Gagal menyimpan kategori')
    return present(row)
  })

export const deleteCategory = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    await requireAdminSession()

    const used = await db
      .select({ id: practices.id })
      .from(practices)
      .where(sql`${practices.categoryIds} @> ${JSON.stringify([data.id])}::jsonb`)
      .limit(1)
    if (used[0]) {
      throw new Error('Kategori masih dipakai amalan; lepaskan dulu dari amalan tersebut')
    }

    await db.delete(categories).where(eq(categories.id, data.id))
    return { ok: true }
  })

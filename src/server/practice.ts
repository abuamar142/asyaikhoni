import { and, asc, eq, ilike, inArray, isNull, or, sql } from 'drizzle-orm'
import { z } from 'zod'
import { createServerFn } from '@tanstack/react-start'

import { db } from '@/db/client'
import { categories, practices } from '@/db/schema'
import type {
  Category,
  ListResult,
  LyricRow,
  Practice,
  PracticeDetail,
  PracticeSummary,
} from '@/lib/types'
import { slugify } from '@/lib/utils'
import { requireAdminSession } from '@/server/session.server'

const lyricSchema = z.array(
  z.object({
    id: z.string().optional(),
    arab: z.string(),
    latin: z.string().nullable().optional(),
  }),
).max(500)

function present(row: typeof practices.$inferSelect): Practice {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    summary: row.summary,
    category: row.category,
    categoryIds: row.categoryIds ?? [],
    iconUrl: row.iconUrl,
    sortOrder: row.sortOrder,
    active: row.active,
    contentVersion: row.contentVersion,
    lyrics: (row.lyrics ?? []).map((lyric) => ({
      ...(lyric.id ? { id: lyric.id } : {}),
      arab: lyric.arab,
      latin: lyric.latin ?? null,
    })),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function presentCategory(row: typeof categories.$inferSelect): Category {
  return { id: row.id, name: row.name, slug: row.slug, description: row.description }
}

/**
 * Kolom daftar tanpa JSONB lyrics. `lyricCount` menggantikan array penuh supaya
 * halaman daftar tidak mengirim ratusan baris lirik yang belum dibutuhkan.
 */
const practiceListFields = {
  id: practices.id,
  title: practices.title,
  slug: practices.slug,
  summary: practices.summary,
  category: practices.category,
  categoryIds: practices.categoryIds,
  iconUrl: practices.iconUrl,
  sortOrder: practices.sortOrder,
  active: practices.active,
  contentVersion: practices.contentVersion,
  lyricCount: sql<number>`jsonb_array_length(${practices.lyrics})`,
  updatedAt: practices.updatedAt,
}

type PracticeListRow = {
  id: string
  title: string
  slug: string
  summary: string
  category: string
  categoryIds: string[]
  iconUrl: string
  sortOrder: number
  active: boolean
  contentVersion: number
  lyricCount: number
  updatedAt: Date
}

function presentSummary(row: PracticeListRow): PracticeSummary {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    summary: row.summary,
    category: row.category,
    categoryIds: row.categoryIds ?? [],
    iconUrl: row.iconUrl,
    sortOrder: row.sortOrder,
    active: row.active,
    contentVersion: row.contentVersion,
    lyricCount: Number(row.lyricCount),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function cleanLyrics(rows: z.infer<typeof lyricSchema> | undefined): LyricRow[] {
  if (!rows) return []
  return rows
    .map((row) => ({
      ...(row.id ? { id: row.id } : {}),
      arab: row.arab.trim(),
      latin: row.latin?.trim() || null,
    }))
    .filter((row) => row.arab.length > 0)
}

function categoryFilter(ids: string[]) {
  return or(
    ...ids.map(
      (id) =>
        sql`${practices.categoryIds} @> ${JSON.stringify([id])}::jsonb`,
    ),
  )
}

const listSchema = z.object({
  q: z.string().trim().max(120).optional(),
  categoryIds: z.array(z.string()).max(20).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
})

export const listPractices = createServerFn({ method: 'GET' })
  .validator(listSchema.optional())
  .handler(async ({ data }): Promise<ListResult<PracticeSummary>> => {
    const limit = data?.limit ?? 20
    const offset = data?.offset ?? 0
    const conditions = [eq(practices.active, true), isNull(practices.deletedAt)]

    if (data?.q) {
      const pattern = `%${data.q.replace(/[%_]/g, '\\$&')}%`
      conditions.push(or(ilike(practices.title, pattern), ilike(practices.summary, pattern))!)
    }
    if (data?.categoryIds?.length) {
      conditions.push(categoryFilter(data.categoryIds)!)
    }

    const where = and(...conditions)
    const [rows, countRows] = await Promise.all([
      db
        .select(practiceListFields)
        .from(practices)
        .where(where)
        .orderBy(asc(practices.sortOrder), asc(practices.title))
        .limit(limit)
        .offset(offset),
      db.select({ total: sql<number>`count(*)::int` }).from(practices).where(where),
    ])

    return { items: rows.map(presentSummary), total: countRows[0]?.total ?? 0, limit, offset }
  })

export const getPracticeBySlug = createServerFn({ method: 'GET' })
  .validator(z.object({ slug: z.string().min(1) }))
  .handler(async ({ data }): Promise<PracticeDetail | null> => {
    const rows = await db
      .select()
      .from(practices)
      .where(and(eq(practices.slug, data.slug), eq(practices.active, true), isNull(practices.deletedAt)))
      .limit(1)
    const row = rows[0]
    if (!row) return null

    const ids = row.categoryIds ?? []
    const categoryRows = ids.length
      ? await db
          .select()
          .from(categories)
          .where(inArray(categories.id, ids))
          .orderBy(asc(categories.name))
      : []
    return {
      ...present(row),
      categories: categoryRows.map(presentCategory),
    }
  })

/** Detail untuk form edit admin; daftar hanya membawa ringkasan tanpa lirik. */
export const getPracticeById = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }): Promise<Practice | null> => {
    await requireAdminSession()
    const rows = await db
      .select()
      .from(practices)
      .where(and(eq(practices.id, data.id), isNull(practices.deletedAt)))
      .limit(1)
    const row = rows[0]
    return row ? present(row) : null
  })

const adminListSchema = z.object({
  q: z.string().trim().max(120).optional(),
  active: z.enum(['all', 'true', 'false']).optional(),
  limit: z.number().int().min(1).max(200).optional(),
  offset: z.number().int().min(0).optional(),
})

export const listAdminPractices = createServerFn({ method: 'GET' })
  .validator(adminListSchema.optional())
  .handler(async ({ data }): Promise<ListResult<PracticeSummary>> => {
    await requireAdminSession()
    const limit = data?.limit ?? 25
    const offset = data?.offset ?? 0
    const conditions = [isNull(practices.deletedAt)]

    if (data?.q) {
      const pattern = `%${data.q.replace(/[%_]/g, '\\$&')}%`
      conditions.push(or(ilike(practices.title, pattern), ilike(practices.slug, pattern))!)
    }
    if (data?.active && data.active !== 'all') {
      conditions.push(eq(practices.active, data.active === 'true'))
    }

    const where = and(...conditions)
    const [rows, countRows] = await Promise.all([
      db
        .select(practiceListFields)
        .from(practices)
        .where(where)
        .orderBy(asc(practices.sortOrder), asc(practices.title))
        .limit(limit)
        .offset(offset),
      db.select({ total: sql<number>`count(*)::int` }).from(practices).where(where),
    ])

    return { items: rows.map(presentSummary), total: countRows[0]?.total ?? 0, limit, offset }
  })

const practiceFields = {
  title: z.string().trim().min(1, 'Judul amalan wajib diisi').max(200),
  slug: z.string().trim().max(120).optional(),
  summary: z.string().trim().max(1000).optional(),
  category: z.string().trim().max(120).optional(),
  categoryIds: z.array(z.string()).max(20).optional(),
  iconUrl: z.string().trim().max(500).optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
  active: z.boolean().optional(),
  lyrics: lyricSchema.optional(),
}

/**
 * Satu skema untuk buat/ubah. Jangan pisah jadi union create/update: objek
 * create akan membuang field `id` lalu dianggap permintaan baru, sehingga
 * update membuat baris duplikat.
 */
const saveSchema = z.object({
  id: z.string().min(1).optional(),
  ...practiceFields,
})

async function uniqueSlug(title: string, slug: string | undefined, excludeId?: string): Promise<string> {
  const base = slugify(slug || title) || crypto.randomUUID().slice(0, 8)
  let candidate = base
  let suffix = 2
  for (;;) {
    const rows = await db.select({ id: practices.id }).from(practices).where(eq(practices.slug, candidate))
    const clash = rows.find((row) => row.id !== excludeId)
    if (!clash) return candidate
    candidate = `${base}-${suffix++}`
  }
}

export const savePractice = createServerFn({ method: 'POST' })
  .validator(saveSchema)
  .handler(async ({ data }): Promise<Practice> => {
    await requireAdminSession()
    const isUpdate = data.id !== undefined
    const id = data.id ?? crypto.randomUUID()
    const slug = await uniqueSlug(data.title, data.slug, isUpdate ? id : undefined)

    const values = {
      title: data.title,
      slug,
      summary: data.summary ?? '',
      category: data.category ?? '',
      categoryIds: data.categoryIds ?? [],
      iconUrl: data.iconUrl ?? '',
      sortOrder: data.sortOrder ?? 0,
      active: data.active ?? true,
      lyrics: cleanLyrics(data.lyrics),
      updatedAt: new Date(),
    }

    if (isUpdate) {
      const rows = await db
        .update(practices)
        .set({ ...values, contentVersion: sql`${practices.contentVersion} + 1` })
        .where(eq(practices.id, id))
        .returning()
      const row = rows[0]
      if (!row) throw new Error('Amalan tidak ditemukan')
      return present(row)
    }

    const rows = await db.insert(practices).values({ id, ...values }).returning()
    const row = rows[0]
    if (!row) throw new Error('Gagal menyimpan amalan')
    return present(row)
  })

export const deletePractice = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    await requireAdminSession()
    await db
      .update(practices)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(practices.id, data.id))
    return { ok: true }
  })

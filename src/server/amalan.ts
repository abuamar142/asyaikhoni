import { and, asc, eq, ilike, inArray, isNull, or, sql } from 'drizzle-orm'
import { z } from 'zod'
import { createServerFn } from '@tanstack/react-start'

import { db } from '@/db/client'
import { amalans, kategoris } from '@/db/schema'
import type {
  Amalan,
  AmalanDetail,
  AmalanSummary,
  Kategori,
  ListResult,
  LyricRow,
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

function present(row: typeof amalans.$inferSelect): Amalan {
  return {
    id: row.id,
    judul: row.judul,
    slug: row.slug,
    ringkasan: row.ringkasan,
    kategori: row.kategori,
    kategoriIds: row.kategoriIds ?? [],
    ikonUrl: row.ikonUrl,
    urutan: row.urutan,
    aktif: row.aktif,
    contentVersion: row.contentVersion,
    lyrics: (row.lyrics ?? []).map((lyric) => ({
      ...(lyric.id ? { id: lyric.id } : {}),
      arab: lyric.arab,
      latin: lyric.latin ?? null,
    })),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function presentKategori(row: typeof kategoris.$inferSelect): Kategori {
  return { id: row.id, nama: row.nama, slug: row.slug, deskripsi: row.deskripsi }
}

/**
 * Kolom daftar tanpa JSONB lyrics. `lyricCount` menggantikan array penuh supaya
 * halaman daftar tidak mengirim ratusan baris lirik yang belum dibutuhkan.
 */
const amalanListFields = {
  id: amalans.id,
  judul: amalans.judul,
  slug: amalans.slug,
  ringkasan: amalans.ringkasan,
  kategori: amalans.kategori,
  kategoriIds: amalans.kategoriIds,
  ikonUrl: amalans.ikonUrl,
  urutan: amalans.urutan,
  aktif: amalans.aktif,
  contentVersion: amalans.contentVersion,
  lyricCount: sql<number>`jsonb_array_length(${amalans.lyrics})`,
  updatedAt: amalans.updatedAt,
}

type AmalanListRow = {
  id: string
  judul: string
  slug: string
  ringkasan: string
  kategori: string
  kategoriIds: string[]
  ikonUrl: string
  urutan: number
  aktif: boolean
  contentVersion: number
  lyricCount: number
  updatedAt: Date
}

function presentSummary(row: AmalanListRow): AmalanSummary {
  return {
    id: row.id,
    judul: row.judul,
    slug: row.slug,
    ringkasan: row.ringkasan,
    kategori: row.kategori,
    kategoriIds: row.kategoriIds ?? [],
    ikonUrl: row.ikonUrl,
    urutan: row.urutan,
    aktif: row.aktif,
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

function kategoriFilter(ids: string[]) {
  return or(
    ...ids.map(
      (id) =>
        sql`${amalans.kategoriIds} @> ${JSON.stringify([id])}::jsonb`,
    ),
  )
}

const listSchema = z.object({
  q: z.string().trim().max(120).optional(),
  kategoriIds: z.array(z.string()).max(20).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
})

export const listAmalan = createServerFn({ method: 'GET' })
  .validator(listSchema.optional())
  .handler(async ({ data }): Promise<ListResult<AmalanSummary>> => {
    const limit = data?.limit ?? 20
    const offset = data?.offset ?? 0
    const conditions = [eq(amalans.aktif, true), isNull(amalans.deletedAt)]

    if (data?.q) {
      const pattern = `%${data.q.replace(/[%_]/g, '\\$&')}%`
      conditions.push(or(ilike(amalans.judul, pattern), ilike(amalans.ringkasan, pattern))!)
    }
    if (data?.kategoriIds?.length) {
      conditions.push(kategoriFilter(data.kategoriIds)!)
    }

    const where = and(...conditions)
    const [rows, countRows] = await Promise.all([
      db
        .select(amalanListFields)
        .from(amalans)
        .where(where)
        .orderBy(asc(amalans.urutan), asc(amalans.judul))
        .limit(limit)
        .offset(offset),
      db.select({ total: sql<number>`count(*)::int` }).from(amalans).where(where),
    ])

    return { items: rows.map(presentSummary), total: countRows[0]?.total ?? 0, limit, offset }
  })

export const getAmalanBySlug = createServerFn({ method: 'GET' })
  .validator(z.object({ slug: z.string().min(1) }))
  .handler(async ({ data }): Promise<AmalanDetail | null> => {
    const rows = await db
      .select()
      .from(amalans)
      .where(and(eq(amalans.slug, data.slug), eq(amalans.aktif, true), isNull(amalans.deletedAt)))
      .limit(1)
    const row = rows[0]
    if (!row) return null

    const ids = row.kategoriIds ?? []
    const categories = ids.length
      ? await db
          .select()
          .from(kategoris)
          .where(inArray(kategoris.id, ids))
          .orderBy(asc(kategoris.nama))
      : []
    return {
      ...present(row),
      categories: categories.map(presentKategori),
    }
  })

/** Detail untuk form edit admin; daftar hanya membawa ringkasan tanpa lirik. */
export const getAmalanById = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }): Promise<Amalan | null> => {
    await requireAdminSession()
    const rows = await db
      .select()
      .from(amalans)
      .where(and(eq(amalans.id, data.id), isNull(amalans.deletedAt)))
      .limit(1)
    const row = rows[0]
    return row ? present(row) : null
  })

const adminListSchema = z.object({
  q: z.string().trim().max(120).optional(),
  aktif: z.enum(['all', 'true', 'false']).optional(),
  limit: z.number().int().min(1).max(200).optional(),
  offset: z.number().int().min(0).optional(),
})

export const listAmalanAdmin = createServerFn({ method: 'GET' })
  .validator(adminListSchema.optional())
  .handler(async ({ data }): Promise<ListResult<AmalanSummary>> => {
    await requireAdminSession()
    const limit = data?.limit ?? 25
    const offset = data?.offset ?? 0
    const conditions = [isNull(amalans.deletedAt)]

    if (data?.q) {
      const pattern = `%${data.q.replace(/[%_]/g, '\\$&')}%`
      conditions.push(or(ilike(amalans.judul, pattern), ilike(amalans.slug, pattern))!)
    }
    if (data?.aktif && data.aktif !== 'all') {
      conditions.push(eq(amalans.aktif, data.aktif === 'true'))
    }

    const where = and(...conditions)
    const [rows, countRows] = await Promise.all([
      db
        .select(amalanListFields)
        .from(amalans)
        .where(where)
        .orderBy(asc(amalans.urutan), asc(amalans.judul))
        .limit(limit)
        .offset(offset),
      db.select({ total: sql<number>`count(*)::int` }).from(amalans).where(where),
    ])

    return { items: rows.map(presentSummary), total: countRows[0]?.total ?? 0, limit, offset }
  })

const amalanFields = {
  judul: z.string().trim().min(1, 'Judul wajib diisi').max(200),
  slug: z.string().trim().max(120).optional(),
  ringkasan: z.string().trim().max(1000).optional(),
  kategori: z.string().trim().max(120).optional(),
  kategoriIds: z.array(z.string()).max(20).optional(),
  ikonUrl: z.string().trim().max(500).optional(),
  urutan: z.number().int().min(0).max(10000).optional(),
  aktif: z.boolean().optional(),
  lyrics: lyricSchema.optional(),
}

const createSchema = z.object(amalanFields)
const updateSchema = z.object({
  id: z.string().min(1),
  judul: amalanFields.judul.optional(),
  slug: amalanFields.slug,
  ringkasan: amalanFields.ringkasan,
  kategori: amalanFields.kategori,
  kategoriIds: amalanFields.kategoriIds,
  ikonUrl: amalanFields.ikonUrl,
  urutan: amalanFields.urutan,
  aktif: amalanFields.aktif,
  lyrics: amalanFields.lyrics,
})

async function uniqueSlug(judul: string, slug: string | undefined, excludeId?: string): Promise<string> {
  const base = slugify(slug || judul) || crypto.randomUUID().slice(0, 8)
  let candidate = base
  let suffix = 2
  for (;;) {
    const rows = await db.select({ id: amalans.id }).from(amalans).where(eq(amalans.slug, candidate))
    const clash = rows.find((row) => row.id !== excludeId)
    if (!clash) return candidate
    candidate = `${base}-${suffix++}`
  }
}

export const saveAmalan = createServerFn({ method: 'POST' })
  .validator(z.union([createSchema, updateSchema]))
  .handler(async ({ data }): Promise<Amalan> => {
    await requireAdminSession()
    const isUpdate = 'id' in data
    const id = isUpdate ? data.id : crypto.randomUUID()
    const slug = await uniqueSlug(data.judul ?? '', data.slug, isUpdate ? id : undefined)

    const values = {
      judul: data.judul ?? '',
      slug,
      ringkasan: data.ringkasan ?? '',
      kategori: data.kategori ?? '',
      kategoriIds: data.kategoriIds ?? [],
      ikonUrl: data.ikonUrl ?? '',
      urutan: data.urutan ?? 0,
      aktif: data.aktif ?? true,
      lyrics: cleanLyrics(data.lyrics),
      updatedAt: new Date(),
    }

    if (isUpdate) {
      const rows = await db
        .update(amalans)
        .set({ ...values, contentVersion: sql`${amalans.contentVersion} + 1` })
        .where(eq(amalans.id, id))
        .returning()
      const row = rows[0]
      if (!row) throw new Error('Amalan tidak ditemukan')
      return present(row)
    }

    const rows = await db.insert(amalans).values({ id, ...values }).returning()
    const row = rows[0]
    if (!row) throw new Error('Gagal menyimpan amalan')
    return present(row)
  })

export const deleteAmalan = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    await requireAdminSession()
    await db
      .update(amalans)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(amalans.id, data.id))
    return { ok: true }
  })
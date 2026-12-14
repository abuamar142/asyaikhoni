import { and, asc, desc, eq, ilike, inArray, isNull, or, sql } from 'drizzle-orm'
import { z } from 'zod'

import { createServerFn } from '@tanstack/react-start'

import { db } from '@/db/client'
import { santris, setorans } from '@/db/schema'
import { findSurah, matchSurah, validateSetoranRange } from '@/lib/quran'
import type { ListResult, SantriKiosk, Setoran, SetoranTerakhir } from '@/lib/types'
import { requireAdminSession } from '@/server/session.server'

const createSchema = z.object({
  santri_id: z.string().trim().min(1),
  surah: z.number().int().min(1).max(114),
  ayat_dari: z.number().int().min(1),
  surah_sampai: z.number().int().min(1).max(114),
  ayat_sampai: z.number().int().min(1),
})

const listSchema = z.object({
  q: z.string().trim().max(120).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
})

const deleteSchema = z.object({ id: z.string().min(1) })
const lastSchema = z.object({ santri_id: z.string().trim().min(1) })

function present(
  row: typeof setorans.$inferSelect,
  santri: { nama: string; program: 'pptq' | 'tpq' },
): Setoran {
  return {
    id: row.id,
    santriId: row.santriId,
    santriNama: santri.nama,
    program: santri.program,
    surah: row.surah,
    surahNama: row.surahNama,
    ayatDari: row.ayatDari,
    surahSampai: row.surahSampai,
    surahSampaiNama: row.surahSampaiNama,
    ayatSampai: row.ayatSampai,
    createdAt: row.createdAt.toISOString(),
  }
}

function searchFilter(q?: string) {
  const term = q?.trim()
  if (!term) return undefined
  const like = `%${term.replace(/[%_\\]/g, '\\$&')}%`
  const parts = [ilike(santris.nama, like)]
  const cocok = matchSurah(term).map((surah) => surah.no)
  if (cocok.length) {
    parts.push(inArray(setorans.surah, cocok), inArray(setorans.surahSampai, cocok))
  }
  return or(...parts)
}

/** Nama santri aktif untuk pemilih di kiosk. Tanpa data pribadi. */
export const listSantriKiosk = createServerFn({ method: 'GET' }).handler(
  async (): Promise<SantriKiosk[]> => {
    await requireAdminSession()
    return db
      .select({
        id: santris.id,
        nama: santris.nama,
        program: santris.program,
        tahunMasuk: santris.tahunMasuk,
      })
      .from(santris)
      .where(and(eq(santris.aktif, true), isNull(santris.deletedAt)))
      .orderBy(asc(santris.nama))
      .limit(1000)
  },
)

/** Titik akhir setoran terakhir, untuk mengisi awal setoran berikutnya. */
export const getSetoranTerakhir = createServerFn({ method: 'GET' })
  .validator(lastSchema)
  .handler(async ({ data }): Promise<SetoranTerakhir | null> => {
    await requireAdminSession()
    const [row] = await db
      .select({
        surah: setorans.surah,
        ayatDari: setorans.ayatDari,
        surahSampai: setorans.surahSampai,
        ayatSampai: setorans.ayatSampai,
        createdAt: setorans.createdAt,
      })
      .from(setorans)
      .where(eq(setorans.santriId, data.santri_id))
      .orderBy(desc(setorans.createdAt))
      .limit(1)
    if (!row) return null
    return { ...row, createdAt: row.createdAt.toISOString() }
  })

export const createSetoran = createServerFn({ method: 'POST' })
  .validator(createSchema)
  .handler(async ({ data }): Promise<Setoran> => {
    const session = await requireAdminSession()

    const [santri] = await db
      .select({ id: santris.id, nama: santris.nama, program: santris.program })
      .from(santris)
      .where(
        and(eq(santris.id, data.santri_id), eq(santris.aktif, true), isNull(santris.deletedAt)),
      )
      .limit(1)

    if (!santri) throw new Error('Santri tidak ditemukan atau sudah tidak aktif.')

    const awal = findSurah(data.surah)
    if (!awal) throw new Error('Surah awal tidak dikenal.')
    const akhir = findSurah(data.surah_sampai)
    if (!akhir) throw new Error('Surah akhir tidak dikenal.')
    const rangeError = validateSetoranRange(
      data.surah,
      data.ayat_dari,
      data.surah_sampai,
      data.ayat_sampai,
    )
    if (rangeError) throw new Error(rangeError)

    const [row] = await db
      .insert(setorans)
      .values({
        id: crypto.randomUUID(),
        santriId: santri.id,
        surah: awal.no,
        surahNama: awal.nama,
        ayatDari: data.ayat_dari,
        surahSampai: akhir.no,
        surahSampaiNama: akhir.nama,
        ayatSampai: data.ayat_sampai,
        dicatatOleh: session.user.id,
      })
      .returning()

    if (!row) throw new Error('Gagal menyimpan setoran.')
    return present(row, santri)
  })

export const listSetoran = createServerFn({ method: 'GET' })
  .validator(listSchema)
  .handler(async ({ data }): Promise<ListResult<Setoran>> => {
    await requireAdminSession()

    const filter = searchFilter(data.q)
    const limit = data.limit ?? 25
    const offset = data.offset ?? 0

    const countQuery = filter
      ? db
          .select({ count: sql<number>`count(*)::int` })
          .from(setorans)
          .innerJoin(santris, eq(setorans.santriId, santris.id))
          .where(filter)
      : db.select({ count: sql<number>`count(*)::int` }).from(setorans)

    const [rows, totals] = await Promise.all([
      db
        .select({
          id: setorans.id,
          santriId: setorans.santriId,
          santriNama: santris.nama,
          program: santris.program,
          surah: setorans.surah,
          surahNama: setorans.surahNama,
          ayatDari: setorans.ayatDari,
          surahSampai: setorans.surahSampai,
          surahSampaiNama: setorans.surahSampaiNama,
          ayatSampai: setorans.ayatSampai,
          createdAt: setorans.createdAt,
        })
        .from(setorans)
        .innerJoin(santris, eq(setorans.santriId, santris.id))
        .where(filter)
        .orderBy(desc(setorans.createdAt))
        .limit(limit)
        .offset(offset),
      countQuery,
    ])

    return {
      items: rows.map((row) => ({
        id: row.id,
        santriId: row.santriId,
        santriNama: row.santriNama,
        program: row.program,
        surah: row.surah,
        surahNama: row.surahNama,
        ayatDari: row.ayatDari,
        surahSampai: row.surahSampai,
        surahSampaiNama: row.surahSampaiNama,
        ayatSampai: row.ayatSampai,
        createdAt: row.createdAt.toISOString(),
      })),
      total: totals[0]?.count ?? 0,
      limit,
      offset,
    }
  })

export const deleteSetoran = createServerFn({ method: 'POST' })
  .validator(deleteSchema)
  .handler(async ({ data }): Promise<{ id: string }> => {
    await requireAdminSession()
    const rows = await db
      .delete(setorans)
      .where(eq(setorans.id, data.id))
      .returning({ id: setorans.id })
    const row = rows[0]
    if (!row) throw new Error('Setoran tidak ditemukan.')
    return row
  })

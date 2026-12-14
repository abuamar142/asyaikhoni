import { and, asc, eq, ilike, isNull, or, sql } from 'drizzle-orm'
import { z } from 'zod'

import { createServerFn } from '@tanstack/react-start'

import { db } from '@/db/client'
import { santris, type Gender, type Program } from '@/db/schema'
import type { ListResult, Santri } from '@/lib/types'
import { normalizeDate, normalizeNik, normalizePhone } from '@/lib/santri-validation'
import { requireAdminSession } from '@/server/session.server'

const GENDERS = ['L', 'P'] as const
const PROGRAMS = ['pptq', 'tpq'] as const
const optionalText = z.string().trim().max(200).optional()

const santriFields = {
  program: z.enum(PROGRAMS),
  nama: z.string().trim().min(1, 'Nama wajib diisi').max(160),
  nik: z.string().trim().max(32).optional(),
  tempat_lahir: optionalText,
  tanggal_lahir: z.string().trim().optional(),
  jenis_kelamin: z.enum(GENDERS).optional().nullable(),
  ayah_nama: optionalText,
  ayah_status: optionalText,
  ibu_nama: optionalText,
  ibu_status: optionalText,
  no_hp: z.string().trim().max(24).optional(),
  tahun_masuk: z.number().int().min(1900).max(2100).optional().nullable(),
  aktif: z.boolean().optional(),
  sembunyikan_publik: z.boolean().optional(),
  catatan: z.string().trim().max(1000).optional(),
}

const createSchema = z.object(santriFields)
const updateSchema = z.object({
  id: z.string().min(1),
  program: z.enum(PROGRAMS).optional(),
  nama: z.string().trim().min(1, 'Nama wajib diisi').max(160).optional(),
  nik: z.string().trim().max(32).optional(),
  tempat_lahir: optionalText,
  tanggal_lahir: z.string().trim().optional(),
  jenis_kelamin: z.enum(GENDERS).optional().nullable(),
  ayah_nama: optionalText,
  ayah_status: optionalText,
  ibu_nama: optionalText,
  ibu_status: optionalText,
  no_hp: z.string().trim().max(24).optional(),
  tahun_masuk: z.number().int().min(1900).max(2100).optional().nullable(),
  aktif: z.boolean().optional(),
  sembunyikan_publik: z.boolean().optional(),
  catatan: z.string().trim().max(1000).optional(),
})

function isDuplicate(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } } | null
  return e?.code === '23505' || e?.cause?.code === '23505'
}

function present(row: typeof santris.$inferSelect): Santri {
  return {
    id: row.id,
    program: row.program,
    nama: row.nama,
    nik: row.nik,
    tempatLahir: row.tempatLahir,
    tanggalLahir: row.tanggalLahir,
    jenisKelamin: row.jenisKelamin as Gender | null,
    ayahNama: row.ayahNama,
    ayahStatus: row.ayahStatus,
    ibuNama: row.ibuNama,
    ibuStatus: row.ibuStatus,
    noHp: row.noHp,
    tahunMasuk: row.tahunMasuk,
    aktif: row.aktif,
    sembunyikanPublik: row.sembunyikanPublik,
    catatan: row.catatan,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

const listSchema = z.object({
  q: z.string().trim().max(120).optional(),
  program: z.enum(['all', ...PROGRAMS]).optional(),
  aktif: z.enum(['all', 'true', 'false']).optional(),
  limit: z.number().int().min(1).max(200).optional(),
  offset: z.number().int().min(0).optional(),
})

export const listSantri = createServerFn({ method: 'GET' })
  .validator(listSchema)
  .handler(async ({ data }): Promise<ListResult<Santri>> => {
    await requireAdminSession()

    const limit = data.limit ?? 25
    const offset = data.offset ?? 0
    const conditions = [isNull(santris.deletedAt)]

    if (data.q) {
      const pattern = `%${data.q.replace(/[%_]/g, '\\$&')}%`
      conditions.push(
        or(
          ilike(santris.nama, pattern),
          ilike(santris.ayahNama, pattern),
          ilike(santris.ibuNama, pattern),
          ilike(santris.noHp, pattern),
        )!,
      )
    }
    if (data.program && data.program !== 'all') {
      conditions.push(eq(santris.program, data.program as Program))
    }
    if (data.aktif && data.aktif !== 'all') {
      conditions.push(eq(santris.aktif, data.aktif === 'true'))
    }

    const where = and(...conditions)
    const [rows, countRows] = await Promise.all([
      db
        .select()
        .from(santris)
        .where(where)
        .orderBy(asc(santris.program), asc(santris.nama))
        .limit(limit)
        .offset(offset),
      db.select({ total: sql<number>`count(*)::int` }).from(santris).where(where),
    ])

    return { items: rows.map(present), total: countRows[0]?.total ?? 0, limit, offset }
  })

export const getSantri = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }): Promise<Santri> => {
    await requireAdminSession()
    const rows = await db.select().from(santris).where(eq(santris.id, data.id)).limit(1)
    const row = rows[0]
    if (!row) throw new Error('Santri tidak ditemukan')
    return present(row)
  })

export const createSantri = createServerFn({ method: 'POST' })
  .validator(createSchema)
  .handler(async ({ data }): Promise<Santri> => {
    await requireAdminSession()

    try {
      const rows = await db
        .insert(santris)
        .values({
          id: crypto.randomUUID(),
          program: data.program,
          nama: data.nama,
          nik: normalizeNik(data.nik),
          tempatLahir: data.tempat_lahir ?? '',
          tanggalLahir: normalizeDate(data.tanggal_lahir),
          jenisKelamin: data.jenis_kelamin ?? null,
          ayahNama: data.ayah_nama ?? '',
          ayahStatus: data.ayah_status ?? '',
          ibuNama: data.ibu_nama ?? '',
          ibuStatus: data.ibu_status ?? '',
          noHp: normalizePhone(data.no_hp),
          tahunMasuk: data.tahun_masuk ?? null,
          aktif: data.aktif ?? true,
          sembunyikanPublik: data.sembunyikan_publik ?? false,
          catatan: data.catatan ?? '',
        })
        .returning()
      const row = rows[0]
      if (!row) throw new Error('Gagal menyimpan santri')
      return present(row)
    } catch (error) {
      if (isDuplicate(error)) throw new Error('NIK sudah dipakai santri lain')
      throw error
    }
  })

export const updateSantri = createServerFn({ method: 'POST' })
  .validator(updateSchema)
  .handler(async ({ data }): Promise<Santri> => {
    await requireAdminSession()

    const patch: Partial<typeof santris.$inferInsert> = { updatedAt: new Date() }
    if (data.program !== undefined) patch.program = data.program
    if (data.nama !== undefined) patch.nama = data.nama
    if (data.nik !== undefined) patch.nik = normalizeNik(data.nik)
    if (data.tempat_lahir !== undefined) patch.tempatLahir = data.tempat_lahir
    if (data.tanggal_lahir !== undefined) patch.tanggalLahir = normalizeDate(data.tanggal_lahir)
    if (data.jenis_kelamin !== undefined) patch.jenisKelamin = data.jenis_kelamin ?? null
    if (data.ayah_nama !== undefined) patch.ayahNama = data.ayah_nama
    if (data.ayah_status !== undefined) patch.ayahStatus = data.ayah_status
    if (data.ibu_nama !== undefined) patch.ibuNama = data.ibu_nama
    if (data.ibu_status !== undefined) patch.ibuStatus = data.ibu_status
    if (data.no_hp !== undefined) patch.noHp = normalizePhone(data.no_hp)
    if (data.tahun_masuk !== undefined) patch.tahunMasuk = data.tahun_masuk ?? null
    if (data.aktif !== undefined) patch.aktif = data.aktif
    if (data.sembunyikan_publik !== undefined) patch.sembunyikanPublik = data.sembunyikan_publik
    if (data.catatan !== undefined) patch.catatan = data.catatan

    try {
      const rows = await db.update(santris).set(patch).where(eq(santris.id, data.id)).returning()
      const row = rows[0]
      if (!row) throw new Error('Santri tidak ditemukan')
      return present(row)
    } catch (error) {
      if (isDuplicate(error)) throw new Error('NIK sudah dipakai santri lain')
      throw error
    }
  })

export const deleteSantri = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    await requireAdminSession()
    await db
      .update(santris)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(santris.id, data.id))
    return { ok: true }
  })
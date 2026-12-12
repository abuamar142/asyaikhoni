import { and, asc, desc, eq, gte, ilike, or, sql, type SQL } from 'drizzle-orm'
import { z } from 'zod'

import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'

import { db } from '@/db/client'
import {
  pendaftaranSantri,
  santris,
  type Gender,
  type PendaftaranStatus,
} from '@/db/schema'
import { birthDateError, generateKode, hitWithinLimit } from '@/lib/pendaftaran-validation'
import { normalizeDate, normalizeNik, normalizePhone } from '@/lib/santri-validation'
import type { ListResult, Pendaftaran } from '@/lib/types'
import { requireAdminSession } from '@/server/session.server'

const PROGRAMS = ['pptq', 'tpq'] as const
const GENDERS = ['L', 'P'] as const
const STATUSES = ['baru', 'disetujui', 'ditolak'] as const
const optionalText = z.string().trim().max(200).optional()

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS
const MAX_PER_IP_HOUR = 5
const MAX_PER_HP_DAY = 3

/** Jendela pembatas laju per IP, cukup untuk satu container app. */
const hitsByIp = new Map<string, number[]>()

function clientIp(): string {
  const headers = getRequestHeaders()
  const forwarded = headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  return headers.get('x-real-ip') ?? 'lokal'
}

/**
 * Server function adalah endpoint HTTP, jadi permintaan POST dari origin lain
 * ditolak walau tidak memakai cookie sesi.
 */
function assertSameOrigin(): void {
  const headers = getRequestHeaders()
  const origin = headers.get('origin')
  if (!origin) return
  let host: string
  try {
    host = new URL(origin).host
  } catch {
    throw new Error('Permintaan ditolak.')
  }
  if (host !== headers.get('host')) throw new Error('Permintaan ditolak.')
}

/**
 * Drizzle membungkus error Postgres sebagai `cause`, dan nama constraint ada di
 * `constraint_name` (bukan `constraint`). Telusuri rantai cause supaya pelanggaran
 * unik bisa dibedakan: NIK duplikat ditolak, kode bentrok dicoba ulang.
 */
function uniqueViolation(error: unknown): string | null {
  let node: unknown = error
  for (let depth = 0; depth < 5 && node; depth += 1) {
    const e = node as
      | { code?: string; constraint?: string; constraint_name?: string; cause?: unknown }
      | null
    if (e?.code === '23505') return e.constraint_name ?? e.constraint ?? ''
    node = e?.cause
  }
  return null
}

function present(row: typeof pendaftaranSantri.$inferSelect): Pendaftaran {
  return {
    id: row.id,
    kode: row.kode,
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
    catatan: row.catatan,
    status: row.status,
    catatanAdmin: row.catatanAdmin,
    santriId: row.santriId,
    createdAt: row.createdAt.toISOString(),
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
  }
}

const submitSchema = z.object({
  program: z.enum(PROGRAMS),
  nama: z.string().trim().min(1, 'Nama lengkap wajib diisi.').max(160),
  nik: z.string().trim().max(32).optional(),
  tempat_lahir: z.string().trim().min(1, 'Tempat lahir wajib diisi.').max(120),
  tanggal_lahir: z.string().trim().min(1, 'Tanggal lahir wajib diisi.'),
  jenis_kelamin: z.enum(GENDERS),
  ayah_nama: z.string().trim().min(1, 'Nama ayah wajib diisi.').max(160),
  ayah_status: optionalText,
  ibu_nama: optionalText,
  ibu_status: optionalText,
  no_hp: z.string().trim().min(1, 'Nomor HP wajib diisi.').max(24),
  catatan: z.string().trim().max(1000).optional(),
  /** Honeypot: manusia tidak melihat atau mengisi field ini. */
  website: z.string().max(200).optional(),
})

export const submitPendaftaran = createServerFn({ method: 'POST' })
  .validator(submitSchema)
  .handler(async ({ data }): Promise<{ kode: string; nama: string }> => {
    assertSameOrigin()

    if (data.website?.trim()) {
      return { kode: generateKode(), nama: data.nama }
    }

    const ip = clientIp()
    const now = Date.now()
    const limited = hitWithinLimit(hitsByIp.get(ip) ?? [], now, HOUR_MS, MAX_PER_IP_HOUR)
    hitsByIp.set(ip, limited.hits)
    if (hitsByIp.size > 1000) {
      for (const [key, hits] of hitsByIp) {
        if (hits.every((at) => now - at >= HOUR_MS)) hitsByIp.delete(key)
      }
    }
    if (!limited.allowed) {
      throw new Error('Terlalu banyak pengiriman dari perangkat ini. Coba lagi dalam satu jam.')
    }

    let nik: string | null = null
    let noHp: string
    let tanggalLahir: string | null
    try {
      nik = normalizeNik(data.nik)
      noHp = normalizePhone(data.no_hp)
      tanggalLahir = normalizeDate(data.tanggal_lahir)
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Data belum valid.')
    }

    const dateError = birthDateError(tanggalLahir ?? '')
    if (dateError) throw new Error(dateError)

    const recentByPhone = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(pendaftaranSantri)
      .where(
        and(
          eq(pendaftaranSantri.noHp, noHp),
          gte(pendaftaranSantri.createdAt, new Date(Date.now() - DAY_MS)),
        ),
      )
    if ((recentByPhone[0]?.total ?? 0) >= MAX_PER_HP_DAY) {
      throw new Error('Nomor HP ini sudah dipakai beberapa kali hari ini. Hubungi pengurus.')
    }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const kode = generateKode()
      try {
        await db.insert(pendaftaranSantri).values({
          id: crypto.randomUUID(),
          kode,
          program: data.program,
          nama: data.nama,
          nik,
          tempatLahir: data.tempat_lahir,
          tanggalLahir,
          jenisKelamin: data.jenis_kelamin,
          ayahNama: data.ayah_nama,
          ayahStatus: data.ayah_status ?? '',
          ibuNama: data.ibu_nama ?? '',
          ibuStatus: data.ibu_status ?? '',
          noHp,
          catatan: data.catatan ?? '',
        })
        return { kode, nama: data.nama }
      } catch (error) {
        const constraint = uniqueViolation(error)
        if (constraint?.includes('nik')) {
          throw new Error('NIK ini sudah pernah didaftarkan. Hubungi pengurus bila perlu perubahan.')
        }
        if (constraint?.includes('kode') && attempt < 2) continue
        console.error('pendaftaran: gagal menyimpan', error)
        throw new Error('Gagal menyimpan pendaftaran. Coba lagi.')
      }
    }

    throw new Error('Gagal menyimpan pendaftaran. Coba lagi.')
  })

const listSchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(['all', ...STATUSES]).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
})

export const listPendaftaran = createServerFn({ method: 'GET' })
  .validator(listSchema)
  .handler(async ({ data }): Promise<ListResult<Pendaftaran>> => {
    await requireAdminSession()

    const limit = data.limit ?? 25
    const offset = data.offset ?? 0
    const conditions: SQL[] = []

    if (data.q) {
      const pattern = `%${data.q.replace(/[%_]/g, '\\$&')}%`
      conditions.push(
        or(
          ilike(pendaftaranSantri.nama, pattern),
          ilike(pendaftaranSantri.kode, pattern),
          ilike(pendaftaranSantri.noHp, pattern),
        )!,
      )
    }
    if (data.status && data.status !== 'all') {
      conditions.push(eq(pendaftaranSantri.status, data.status as PendaftaranStatus))
    }

    const where = conditions.length ? and(...conditions) : undefined
    const order =
      data.status === 'baru' || data.status === 'all'
        ? [asc(pendaftaranSantri.createdAt)]
        : [desc(pendaftaranSantri.createdAt)]

    const [rows, countRows] = await Promise.all([
      db
        .select()
        .from(pendaftaranSantri)
        .where(where)
        .orderBy(...order)
        .limit(limit)
        .offset(offset),
      db.select({ total: sql<number>`count(*)::int` }).from(pendaftaranSantri).where(where),
    ])

    return { items: rows.map(present), total: countRows[0]?.total ?? 0, limit, offset }
  })

export const countPendaftaranBaru = createServerFn({ method: 'GET' }).handler(
  async (): Promise<{ count: number }> => {
    await requireAdminSession()
    const rows = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(pendaftaranSantri)
      .where(eq(pendaftaranSantri.status, 'baru'))
    return { count: rows[0]?.total ?? 0 }
  },
)

export const approvePendaftaran = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }): Promise<{ santriId: string }> => {
    const session = await requireAdminSession()

    try {
      const santriId = await db.transaction(async (tx) => {
        const rows = await tx
          .update(pendaftaranSantri)
          .set({
            status: 'disetujui',
            reviewedBy: session.user.id,
            reviewedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(
            and(eq(pendaftaranSantri.id, data.id), eq(pendaftaranSantri.status, 'baru')),
          )
          .returning()
        const row = rows[0]
        if (!row) throw new Error('Pendaftaran ini sudah diproses.')

        const inserted = await tx
          .insert(santris)
          .values({
            id: crypto.randomUUID(),
            program: row.program,
            nama: row.nama,
            nik: row.nik,
            tempatLahir: row.tempatLahir,
            tanggalLahir: row.tanggalLahir,
            jenisKelamin: row.jenisKelamin,
            ayahNama: row.ayahNama,
            ayahStatus: row.ayahStatus,
            ibuNama: row.ibuNama,
            ibuStatus: row.ibuStatus,
            noHp: row.noHp,
            tahunMasuk: new Date().getFullYear(),
            aktif: true,
            catatan: row.catatan ? `Pendaftaran ${row.kode}: ${row.catatan}` : `Pendaftaran ${row.kode}`,
          })
          .returning({ id: santris.id })
        const newId = inserted[0]?.id
        if (!newId) throw new Error('Gagal menyimpan santri.')

        await tx
          .update(pendaftaranSantri)
          .set({ santriId: newId, updatedAt: new Date() })
          .where(eq(pendaftaranSantri.id, row.id))

        return newId
      })
      return { santriId }
    } catch (error) {
      if (uniqueViolation(error)?.includes('nik')) {
        throw new Error(
          'NIK ini sudah terdaftar sebagai santri. Periksa Data santri sebelum menyetujui.',
        )
      }
      console.error('pendaftaran: gagal menyetujui', error)
      throw new Error('Gagal menyetujui pendaftaran. Coba lagi.')
    }
  })

export const rejectPendaftaran = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      id: z.string().min(1),
      catatan_admin: z.string().trim().min(3, 'Alasan penolakan wajib diisi.').max(500),
    }),
  )
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const session = await requireAdminSession()
    const rows = await db
      .update(pendaftaranSantri)
      .set({
        status: 'ditolak',
        catatanAdmin: data.catatan_admin,
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(pendaftaranSantri.id, data.id), eq(pendaftaranSantri.status, 'baru')))
      .returning({ id: pendaftaranSantri.id })
    if (!rows[0]) throw new Error('Pendaftaran ini sudah diproses.')
    return { ok: true }
  })

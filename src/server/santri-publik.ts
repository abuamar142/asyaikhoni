import { and, asc, eq, ilike, isNull, sql } from 'drizzle-orm'
import { z } from 'zod'

import { createServerFn } from '@tanstack/react-start'

import { db } from '@/db/client'
import { santris } from '@/db/schema'
import { hitWithinLimit } from '@/lib/pendaftaran-validation'
import { normalizeNik } from '@/lib/santri-validation'
import type { SantriPublikDetailResult, SantriPublikResult } from '@/lib/types'
import { isSantriPublikEnabled } from '@/server/pengaturan.server'
import { assertSameOrigin, getClientIp } from '@/server/request.server'

const PAGE_SIZE = 25
const NIK_WINDOW_MS = 10 * 60 * 1000
const MAX_NIK_PER_IP = 8

/** Pembatas pencarian NIK, cukup untuk satu container app. */
const nikHitsByIp = new Map<string, number[]>()

const listSchema = z.object({
  q: z.string().trim().max(80).optional(),
  status: z.enum(['all', 'aktif', 'nonaktif']).optional(),
  page: z.number().int().min(1).max(400).optional(),
})

/**
 * Hanya kolom di select ini yang pernah meninggalkan server. NIK, nomor HP,
 * tanggal lahir, dan data orang tua tidak ikut walau pemanggil memintanya.
 */
export const listSantriPublik = createServerFn({ method: 'GET' })
  .validator(listSchema)
  .handler(async ({ data }): Promise<SantriPublikResult> => {
    if (!(await isSantriPublikEnabled())) return { enabled: false }

    const page = data.page ?? 1
    const conditions = [isNull(santris.deletedAt), eq(santris.sembunyikanPublik, false)]

    if (data.q) {
      const pattern = `%${data.q.replace(/[%_\\]/g, '\\$&')}%`
      conditions.push(ilike(santris.nama, pattern))
    }
    if (data.status === 'aktif') conditions.push(eq(santris.aktif, true))
    if (data.status === 'nonaktif') conditions.push(eq(santris.aktif, false))

    const where = and(...conditions)
    const [rows, countRows] = await Promise.all([
      db
        .select({
          id: santris.id,
          nama: santris.nama,
          program: santris.program,
          tahunMasuk: santris.tahunMasuk,
          aktif: santris.aktif,
        })
        .from(santris)
        .where(where)
        .orderBy(asc(santris.nama), asc(santris.id))
        .limit(PAGE_SIZE)
        .offset((page - 1) * PAGE_SIZE),
      db.select({ total: sql<number>`count(*)::int` }).from(santris).where(where),
    ])

    return {
      enabled: true,
      items: rows,
      total: countRows[0]?.total ?? 0,
      page,
      pageSize: PAGE_SIZE,
    }
  })

/**
 * Pencarian detail memakai NIK sebagai kunci. NIK hanya dibandingkan di server,
 * tidak pernah dikembalikan, dan santri yang disembunyikan tetap tidak ditemukan.
 */
export const getSantriPublikDetail = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      id: z.string().trim().min(1).max(64),
      nik: z.string().trim().min(1).max(32),
    }),
  )
  .handler(async ({ data }): Promise<SantriPublikDetailResult> => {
    if (!(await isSantriPublikEnabled())) return { enabled: false }
    assertSameOrigin()

    const ip = getClientIp()
    const now = Date.now()
    const limited = hitWithinLimit(
      nikHitsByIp.get(ip) ?? [],
      now,
      NIK_WINDOW_MS,
      MAX_NIK_PER_IP,
    )
    nikHitsByIp.set(ip, limited.hits)
    if (nikHitsByIp.size > 1000) {
      for (const [key, hits] of nikHitsByIp) {
        if (hits.every((at) => now - at >= NIK_WINDOW_MS)) nikHitsByIp.delete(key)
      }
    }
    if (!limited.allowed) {
      throw new Error('Terlalu banyak pencarian NIK. Coba lagi beberapa menit lagi.')
    }

    let nik: string | null
    try {
      nik = normalizeNik(data.nik)
    } catch {
      return { found: false }
    }
    if (!nik) return { found: false }

    const rows = await db
      .select({
        nama: santris.nama,
        program: santris.program,
        tahunMasuk: santris.tahunMasuk,
        aktif: santris.aktif,
        jenisKelamin: santris.jenisKelamin,
        tempatLahir: santris.tempatLahir,
        tanggalLahir: santris.tanggalLahir,
      })
      .from(santris)
      .where(
        and(
          eq(santris.id, data.id),
          eq(santris.nik, nik),
          isNull(santris.deletedAt),
          eq(santris.sembunyikanPublik, false),
        ),
      )
      .limit(1)

    const row = rows[0]
    if (!row) return { found: false }
    return { found: true, santri: row }
  })

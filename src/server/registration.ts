import { and, asc, desc, eq, gte, ilike, or, sql, type SQL } from 'drizzle-orm'
import { z } from 'zod'

import { createServerFn } from '@tanstack/react-start'

import { db } from '@/db/client'
import {
  studentRegistrations,
  students,
  type Gender,
  type RegistrationStatus,
} from '@/db/schema'
import { birthDateError, generateCode, hitWithinLimit } from '@/lib/registration-validation'
import { normalizeDate, normalizeNik, normalizePhone } from '@/lib/student-validation'
import type { ListResult, Registration } from '@/lib/types'
import { uniqueViolation } from '@/server/db-errors.server'
import { assertSameOrigin, getClientIp } from '@/server/request.server'
import { requireAdminSession } from '@/server/session.server'

const PROGRAMS = ['pptq', 'tpq'] as const
const GENDERS = ['M', 'F'] as const
const STATUSES = ['pending', 'approved', 'rejected'] as const
const optionalText = z.string().trim().max(200).optional()

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS
const MAX_PER_IP_HOUR = 5
const MAX_PER_HP_DAY = 3

/** Jendela pembatas laju per IP, cukup untuk satu container app. */
const hitsByIp = new Map<string, number[]>()

function present(row: typeof studentRegistrations.$inferSelect): Registration {
  return {
    id: row.id,
    code: row.code,
    program: row.program,
    name: row.name,
    nik: row.nik,
    birthPlace: row.birthPlace,
    birthDate: row.birthDate,
    gender: row.gender as Gender | null,
    fatherName: row.fatherName,
    fatherStatus: row.fatherStatus,
    motherName: row.motherName,
    motherStatus: row.motherStatus,
    phone: row.phone,
    notes: row.notes,
    status: row.status,
    adminNotes: row.adminNotes,
    studentId: row.studentId,
    createdAt: row.createdAt.toISOString(),
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
  }
}

const submitSchema = z.object({
  program: z.enum(PROGRAMS),
  name: z.string().trim().min(1, 'Nama lengkap wajib diisi.').max(160),
  nik: z.string().trim().max(32).optional(),
  birthPlace: z.string().trim().min(1, 'Tempat lahir wajib diisi.').max(120),
  birthDate: z.string().trim().min(1, 'Tanggal lahir wajib diisi.'),
  gender: z.enum(GENDERS),
  fatherName: z.string().trim().min(1, 'Nama ayah wajib diisi.').max(160),
  fatherStatus: optionalText,
  motherName: optionalText,
  motherStatus: optionalText,
  phone: z.string().trim().min(1, 'Nomor HP wajib diisi.').max(24),
  notes: z.string().trim().max(1000).optional(),
  /** Honeypot: manusia tidak melihat atau mengisi field ini. */
  website: z.string().max(200).optional(),
})

export const submitRegistration = createServerFn({ method: 'POST' })
  .validator(submitSchema)
  .handler(async ({ data }): Promise<{ code: string; name: string }> => {
    assertSameOrigin()

    if (data.website?.trim()) {
      return { code: generateCode(), name: data.name }
    }

    const ip = getClientIp()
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
    let phone: string
    let birthDate: string | null
    try {
      nik = normalizeNik(data.nik)
      phone = normalizePhone(data.phone)
      birthDate = normalizeDate(data.birthDate)
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Data belum valid.')
    }

    const dateError = birthDateError(birthDate ?? '')
    if (dateError) throw new Error(dateError)

    const recentByPhone = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(studentRegistrations)
      .where(
        and(
          eq(studentRegistrations.phone, phone),
          gte(studentRegistrations.createdAt, new Date(Date.now() - DAY_MS)),
        ),
      )
    if ((recentByPhone[0]?.total ?? 0) >= MAX_PER_HP_DAY) {
      throw new Error('Nomor HP ini sudah dipakai beberapa kali hari ini. Hubungi pengurus.')
    }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const code = generateCode()
      try {
        await db.insert(studentRegistrations).values({
          id: crypto.randomUUID(),
          code,
          program: data.program,
          name: data.name,
          nik,
          birthPlace: data.birthPlace,
          birthDate,
          gender: data.gender,
          fatherName: data.fatherName,
          fatherStatus: data.fatherStatus ?? '',
          motherName: data.motherName ?? '',
          motherStatus: data.motherStatus ?? '',
          phone,
          notes: data.notes ?? '',
        })
        return { code, name: data.name }
      } catch (error) {
        const constraint = uniqueViolation(error)
        if (constraint?.includes('nik')) {
          throw new Error('NIK ini sudah pernah didaftarkan. Hubungi pengurus bila perlu perubahan.')
        }
        if (constraint?.includes('code') && attempt < 2) continue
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

export const listRegistrations = createServerFn({ method: 'GET' })
  .validator(listSchema)
  .handler(async ({ data }): Promise<ListResult<Registration>> => {
    await requireAdminSession()

    const limit = data.limit ?? 25
    const offset = data.offset ?? 0
    const conditions: SQL[] = []

    if (data.q) {
      const pattern = `%${data.q.replace(/[%_]/g, '\\$&')}%`
      conditions.push(
        or(
          ilike(studentRegistrations.name, pattern),
          ilike(studentRegistrations.code, pattern),
          ilike(studentRegistrations.phone, pattern),
        )!,
      )
    }
    if (data.status && data.status !== 'all') {
      conditions.push(eq(studentRegistrations.status, data.status as RegistrationStatus))
    }

    const where = conditions.length ? and(...conditions) : undefined
    const order =
      data.status === 'pending' || data.status === 'all'
        ? [asc(studentRegistrations.createdAt)]
        : [desc(studentRegistrations.createdAt)]

    const [rows, countRows] = await Promise.all([
      db
        .select()
        .from(studentRegistrations)
        .where(where)
        .orderBy(...order)
        .limit(limit)
        .offset(offset),
      db.select({ total: sql<number>`count(*)::int` }).from(studentRegistrations).where(where),
    ])

    return { items: rows.map(present), total: countRows[0]?.total ?? 0, limit, offset }
  })

export const countPendingRegistrations = createServerFn({ method: 'GET' }).handler(
  async (): Promise<{ count: number }> => {
    await requireAdminSession()
    const rows = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(studentRegistrations)
      .where(eq(studentRegistrations.status, 'pending'))
    return { count: rows[0]?.total ?? 0 }
  },
)

export const approveRegistration = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }): Promise<{ studentId: string }> => {
    const session = await requireAdminSession()

    try {
      const studentId = await db.transaction(async (tx) => {
        const rows = await tx
          .update(studentRegistrations)
          .set({
            status: 'approved',
            reviewedBy: session.user.id,
            reviewedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(studentRegistrations.id, data.id),
              eq(studentRegistrations.status, 'pending'),
            ),
          )
          .returning()
        const row = rows[0]
        if (!row) throw new Error('Pendaftaran ini sudah diproses.')

        const inserted = await tx
          .insert(students)
          .values({
            id: crypto.randomUUID(),
            program: row.program,
            name: row.name,
            nik: row.nik,
            birthPlace: row.birthPlace,
            birthDate: row.birthDate,
            gender: row.gender,
            fatherName: row.fatherName,
            fatherStatus: row.fatherStatus,
            motherName: row.motherName,
            motherStatus: row.motherStatus,
            phone: row.phone,
            entryYear: new Date().getFullYear(),
            active: true,
            notes: row.notes ? `Pendaftaran ${row.code}: ${row.notes}` : `Pendaftaran ${row.code}`,
          })
          .returning({ id: students.id })
        const newId = inserted[0]?.id
        if (!newId) throw new Error('Gagal menyimpan santri.')

        await tx
          .update(studentRegistrations)
          .set({ studentId: newId, updatedAt: new Date() })
          .where(eq(studentRegistrations.id, row.id))

        return newId
      })
      return { studentId }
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

export const rejectRegistration = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      id: z.string().min(1),
      adminNotes: z.string().trim().min(3, 'Alasan penolakan wajib diisi.').max(500),
    }),
  )
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const session = await requireAdminSession()
    const rows = await db
      .update(studentRegistrations)
      .set({
        status: 'rejected',
        adminNotes: data.adminNotes,
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(studentRegistrations.id, data.id),
          eq(studentRegistrations.status, 'pending'),
        ),
      )
      .returning({ id: studentRegistrations.id })
    if (!rows[0]) throw new Error('Pendaftaran ini sudah diproses.')
    return { ok: true }
  })

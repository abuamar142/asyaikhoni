import { and, asc, eq, ilike, isNull, or, sql } from 'drizzle-orm'
import { z } from 'zod'

import { createServerFn } from '@tanstack/react-start'

import { db } from '@/db/client'
import { students, type Gender, type Program } from '@/db/schema'
import type { ListResult, Student } from '@/lib/types'
import { uniqueViolation } from '@/server/db-errors.server'
import { normalizeDate, normalizeNik, normalizePhone } from '@/lib/student-validation'
import { requireAdminSession } from '@/server/session.server'

const GENDERS = ['M', 'F'] as const
const PROGRAMS = ['pptq', 'tpq'] as const
const optionalText = z.string().trim().max(200).optional()

const studentFields = {
  program: z.enum(PROGRAMS),
  name: z.string().trim().min(1, 'Nama wajib diisi').max(160),
  nik: z.string().trim().max(32).optional(),
  birthPlace: optionalText,
  birthDate: z.string().trim().optional(),
  gender: z.enum(GENDERS).optional().nullable(),
  fatherName: optionalText,
  fatherStatus: optionalText,
  motherName: optionalText,
  motherStatus: optionalText,
  phone: z.string().trim().max(24).optional(),
  entryYear: z.number().int().min(1900).max(2100).optional().nullable(),
  active: z.boolean().optional(),
  hideFromPublic: z.boolean().optional(),
  notes: z.string().trim().max(1000).optional(),
}

const createSchema = z.object(studentFields)
const updateSchema = z.object({
  id: z.string().min(1),
  program: z.enum(PROGRAMS).optional(),
  name: z.string().trim().min(1, 'Nama wajib diisi').max(160).optional(),
  nik: z.string().trim().max(32).optional(),
  birthPlace: optionalText,
  birthDate: z.string().trim().optional(),
  gender: z.enum(GENDERS).optional().nullable(),
  fatherName: optionalText,
  fatherStatus: optionalText,
  motherName: optionalText,
  motherStatus: optionalText,
  phone: z.string().trim().max(24).optional(),
  entryYear: z.number().int().min(1900).max(2100).optional().nullable(),
  active: z.boolean().optional(),
  hideFromPublic: z.boolean().optional(),
  notes: z.string().trim().max(1000).optional(),
})

function present(row: typeof students.$inferSelect): Student {
  return {
    id: row.id,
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
    entryYear: row.entryYear,
    active: row.active,
    hideFromPublic: row.hideFromPublic,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

const listSchema = z.object({
  q: z.string().trim().max(120).optional(),
  program: z.enum(['all', ...PROGRAMS]).optional(),
  active: z.enum(['all', 'true', 'false']).optional(),
  limit: z.number().int().min(1).max(200).optional(),
  offset: z.number().int().min(0).optional(),
})

export const listStudents = createServerFn({ method: 'GET' })
  .validator(listSchema)
  .handler(async ({ data }): Promise<ListResult<Student>> => {
    await requireAdminSession()

    const limit = data.limit ?? 25
    const offset = data.offset ?? 0
    const conditions = [isNull(students.deletedAt)]

    if (data.q) {
      const pattern = `%${data.q.replace(/[%_]/g, '\\$&')}%`
      conditions.push(
        or(
          ilike(students.name, pattern),
          ilike(students.fatherName, pattern),
          ilike(students.motherName, pattern),
          ilike(students.phone, pattern),
        )!,
      )
    }
    if (data.program && data.program !== 'all') {
      conditions.push(eq(students.program, data.program as Program))
    }
    if (data.active && data.active !== 'all') {
      conditions.push(eq(students.active, data.active === 'true'))
    }

    const where = and(...conditions)
    const [rows, countRows] = await Promise.all([
      db
        .select()
        .from(students)
        .where(where)
        .orderBy(asc(students.program), asc(students.name))
        .limit(limit)
        .offset(offset),
      db.select({ total: sql<number>`count(*)::int` }).from(students).where(where),
    ])

    return { items: rows.map(present), total: countRows[0]?.total ?? 0, limit, offset }
  })

export const createStudent = createServerFn({ method: 'POST' })
  .validator(createSchema)
  .handler(async ({ data }): Promise<Student> => {
    await requireAdminSession()

    try {
      const rows = await db
        .insert(students)
        .values({
          id: crypto.randomUUID(),
          program: data.program,
          name: data.name,
          nik: normalizeNik(data.nik),
          birthPlace: data.birthPlace ?? '',
          birthDate: normalizeDate(data.birthDate),
          gender: data.gender ?? null,
          fatherName: data.fatherName ?? '',
          fatherStatus: data.fatherStatus ?? '',
          motherName: data.motherName ?? '',
          motherStatus: data.motherStatus ?? '',
          phone: normalizePhone(data.phone),
          entryYear: data.entryYear ?? null,
          active: data.active ?? true,
          hideFromPublic: data.hideFromPublic ?? false,
          notes: data.notes ?? '',
        })
        .returning()
      const row = rows[0]
      if (!row) throw new Error('Gagal menyimpan santri')
      return present(row)
    } catch (error) {
      if (uniqueViolation(error) !== null) throw new Error('NIK sudah dipakai santri lain')
      throw error
    }
  })

export const updateStudent = createServerFn({ method: 'POST' })
  .validator(updateSchema)
  .handler(async ({ data }): Promise<Student> => {
    await requireAdminSession()

    const patch: Partial<typeof students.$inferInsert> = { updatedAt: new Date() }
    if (data.program !== undefined) patch.program = data.program
    if (data.name !== undefined) patch.name = data.name
    if (data.nik !== undefined) patch.nik = normalizeNik(data.nik)
    if (data.birthPlace !== undefined) patch.birthPlace = data.birthPlace
    if (data.birthDate !== undefined) patch.birthDate = normalizeDate(data.birthDate)
    if (data.gender !== undefined) patch.gender = data.gender ?? null
    if (data.fatherName !== undefined) patch.fatherName = data.fatherName
    if (data.fatherStatus !== undefined) patch.fatherStatus = data.fatherStatus
    if (data.motherName !== undefined) patch.motherName = data.motherName
    if (data.motherStatus !== undefined) patch.motherStatus = data.motherStatus
    if (data.phone !== undefined) patch.phone = normalizePhone(data.phone)
    if (data.entryYear !== undefined) patch.entryYear = data.entryYear ?? null
    if (data.active !== undefined) patch.active = data.active
    if (data.hideFromPublic !== undefined) patch.hideFromPublic = data.hideFromPublic
    if (data.notes !== undefined) patch.notes = data.notes

    try {
      const rows = await db.update(students).set(patch).where(eq(students.id, data.id)).returning()
      const row = rows[0]
      if (!row) throw new Error('Santri tidak ditemukan')
      return present(row)
    } catch (error) {
      if (uniqueViolation(error) !== null) throw new Error('NIK sudah dipakai santri lain')
      throw error
    }
  })

export const deleteStudent = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    await requireAdminSession()
    await db
      .update(students)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(students.id, data.id))
    return { ok: true }
  })

import { and, asc, desc, eq, ilike, inArray, isNull, or, sql } from 'drizzle-orm'
import { z } from 'zod'

import { createServerFn } from '@tanstack/react-start'

import { db } from '@/db/client'
import { students, submissions } from '@/db/schema'
import { findSurah, matchSurah, validateSubmissionRange } from '@/lib/quran'
import type { KioskStudent, LastSubmission, ListResult, Submission } from '@/lib/types'
import { requireAdminSession } from '@/server/session.server'

const createSchema = z.object({
  studentId: z.string().trim().min(1),
  surah: z.number().int().min(1).max(114),
  verseFrom: z.number().int().min(1),
  surahTo: z.number().int().min(1).max(114),
  verseTo: z.number().int().min(1),
})

const listSchema = z.object({
  q: z.string().trim().max(120).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
})

const deleteSchema = z.object({ id: z.string().min(1) })
const lastSchema = z.object({ studentId: z.string().trim().min(1) })

function present(
  row: typeof submissions.$inferSelect,
  student: { name: string; program: 'pptq' | 'tpq' },
): Submission {
  return {
    id: row.id,
    studentId: row.studentId,
    studentName: student.name,
    program: student.program,
    surah: row.surah,
    surahName: row.surahName,
    verseFrom: row.verseFrom,
    surahTo: row.surahTo,
    surahToName: row.surahToName,
    verseTo: row.verseTo,
    createdAt: row.createdAt.toISOString(),
  }
}

function searchFilter(q?: string) {
  const term = q?.trim()
  if (!term) return undefined
  const like = `%${term.replace(/[%_\\]/g, '\\$&')}%`
  const parts = [ilike(students.name, like)]
  const matches = matchSurah(term).map((surah) => surah.no)
  if (matches.length) {
    parts.push(inArray(submissions.surah, matches), inArray(submissions.surahTo, matches))
  }
  return or(...parts)
}

/** Nama santri aktif untuk pemilih di kiosk. Tanpa data pribadi. */
export const listKioskStudents = createServerFn({ method: 'GET' }).handler(
  async (): Promise<KioskStudent[]> => {
    await requireAdminSession()
    return db
      .select({
        id: students.id,
        name: students.name,
        program: students.program,
        entryYear: students.entryYear,
      })
      .from(students)
      .where(and(eq(students.active, true), isNull(students.deletedAt)))
      .orderBy(asc(students.name))
      .limit(1000)
  },
)

/** Titik akhir setoran terakhir, untuk mengisi awal setoran berikutnya. */
export const getLastSubmission = createServerFn({ method: 'GET' })
  .validator(lastSchema)
  .handler(async ({ data }): Promise<LastSubmission | null> => {
    await requireAdminSession()
    const [row] = await db
      .select({
        surah: submissions.surah,
        verseFrom: submissions.verseFrom,
        surahTo: submissions.surahTo,
        verseTo: submissions.verseTo,
        createdAt: submissions.createdAt,
      })
      .from(submissions)
      .where(eq(submissions.studentId, data.studentId))
      .orderBy(desc(submissions.createdAt))
      .limit(1)
    if (!row) return null
    return { ...row, createdAt: row.createdAt.toISOString() }
  })

export const createSubmission = createServerFn({ method: 'POST' })
  .validator(createSchema)
  .handler(async ({ data }): Promise<Submission> => {
    const session = await requireAdminSession()

    const [student] = await db
      .select({ id: students.id, name: students.name, program: students.program })
      .from(students)
      .where(
        and(eq(students.id, data.studentId), eq(students.active, true), isNull(students.deletedAt)),
      )
      .limit(1)

    if (!student) throw new Error('Santri tidak ditemukan atau sudah tidak aktif.')

    const first = findSurah(data.surah)
    if (!first) throw new Error('Surah awal tidak dikenal.')
    const last = findSurah(data.surahTo)
    if (!last) throw new Error('Surah akhir tidak dikenal.')
    const rangeError = validateSubmissionRange(
      data.surah,
      data.verseFrom,
      data.surahTo,
      data.verseTo,
    )
    if (rangeError) throw new Error(rangeError)

    const [row] = await db
      .insert(submissions)
      .values({
        id: crypto.randomUUID(),
        studentId: student.id,
        surah: first.no,
        surahName: first.name,
        verseFrom: data.verseFrom,
        surahTo: last.no,
        surahToName: last.name,
        verseTo: data.verseTo,
        recordedBy: session.user.id,
      })
      .returning()

    if (!row) throw new Error('Gagal menyimpan setoran.')
    return present(row, student)
  })

export const listSubmissions = createServerFn({ method: 'GET' })
  .validator(listSchema)
  .handler(async ({ data }): Promise<ListResult<Submission>> => {
    await requireAdminSession()

    const filter = searchFilter(data.q)
    const limit = data.limit ?? 25
    const offset = data.offset ?? 0

    const countQuery = filter
      ? db
          .select({ count: sql<number>`count(*)::int` })
          .from(submissions)
          .innerJoin(students, eq(submissions.studentId, students.id))
          .where(filter)
      : db.select({ count: sql<number>`count(*)::int` }).from(submissions)

    const [rows, totals] = await Promise.all([
      db
        .select({
          id: submissions.id,
          studentId: submissions.studentId,
          studentName: students.name,
          program: students.program,
          surah: submissions.surah,
          surahName: submissions.surahName,
          verseFrom: submissions.verseFrom,
          surahTo: submissions.surahTo,
          surahToName: submissions.surahToName,
          verseTo: submissions.verseTo,
          createdAt: submissions.createdAt,
        })
        .from(submissions)
        .innerJoin(students, eq(submissions.studentId, students.id))
        .where(filter)
        .orderBy(desc(submissions.createdAt))
        .limit(limit)
        .offset(offset),
      countQuery,
    ])

    return {
      items: rows.map((row) => ({
        id: row.id,
        studentId: row.studentId,
        studentName: row.studentName,
        program: row.program,
        surah: row.surah,
        surahName: row.surahName,
        verseFrom: row.verseFrom,
        surahTo: row.surahTo,
        surahToName: row.surahToName,
        verseTo: row.verseTo,
        createdAt: row.createdAt.toISOString(),
      })),
      total: totals[0]?.count ?? 0,
      limit,
      offset,
    }
  })

export const deleteSubmission = createServerFn({ method: 'POST' })
  .validator(deleteSchema)
  .handler(async ({ data }): Promise<{ id: string }> => {
    await requireAdminSession()
    const rows = await db
      .delete(submissions)
      .where(eq(submissions.id, data.id))
      .returning({ id: submissions.id })
    const row = rows[0]
    if (!row) throw new Error('Setoran tidak ditemukan.')
    return row
  })

import { sql } from 'drizzle-orm'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { db, sqlClient } from '@/db/client'
import { students } from '@/db/schema'
import { findPublicStudent } from '@/server/public-students.server'

const STUDENT_ID = 'santri-uji-1'
const NIK = '3518071610950004'

type StudentInsert = typeof students.$inferInsert

async function insertStudent(overrides: Partial<StudentInsert> = {}) {
  await db.insert(students).values({
    id: STUDENT_ID,
    program: 'tpq',
    name: 'Ahmad Fauzi',
    nik: NIK,
    birthPlace: 'Sidoarjo',
    birthDate: '2011-05-06',
    gender: 'M',
    fatherName: 'Budi Santoso',
    motherName: 'Siti Aminah',
    phone: '081234567890',
    entryYear: 2024,
    active: true,
    hideFromPublic: false,
    ...overrides,
  })
}

beforeEach(async () => {
  await db.execute(sql.raw('TRUNCATE TABLE "student_registrations", "students" CASCADE'))
})

afterAll(async () => {
  await sqlClient.end()
})

describe('findPublicStudent', () => {
  it('menemukan santri dengan id dan NIK yang cocok tanpa data pribadi', async () => {
    await insertStudent()

    const result = await findPublicStudent(STUDENT_ID, NIK)
    expect(result.found).toBe(true)
    if (!result.found) return

    expect(result.student).toEqual({
      name: 'Ahmad Fauzi',
      program: 'tpq',
      entryYear: 2024,
      active: true,
      gender: 'M',
      birthPlace: 'Sidoarjo',
      birthDate: '2011-05-06',
    })
    const keys = Object.keys(result.student)
    expect(keys).not.toContain('nik')
    expect(keys).not.toContain('phone')
    expect(keys).not.toContain('fatherName')
    expect(keys).not.toContain('motherName')
  })

  it('menerima NIK dengan spasi sebagai variasi format', async () => {
    await insertStudent()

    const result = await findPublicStudent(STUDENT_ID, '3518 0716 1095 0004')
    expect(result.found).toBe(true)
  })

  it('tidak menemukan bila NIK salah', async () => {
    await insertStudent()

    expect(await findPublicStudent(STUDENT_ID, '3518071610950005')).toEqual({ found: false })
  })

  it('tidak menemukan bila NIK milik santri lain', async () => {
    await insertStudent()
    await insertStudent({ id: 'santri-uji-2', name: 'Santri Kedua', nik: '3518071610950005' })

    expect(await findPublicStudent(STUDENT_ID, '3518071610950005')).toEqual({ found: false })
  })

  it('tidak menemukan santri yang disembunyikan dari publik', async () => {
    await insertStudent({ hideFromPublic: true })

    expect(await findPublicStudent(STUDENT_ID, NIK)).toEqual({ found: false })
  })

  it('tidak menemukan santri yang sudah dihapus', async () => {
    await insertStudent({ deletedAt: new Date() })

    expect(await findPublicStudent(STUDENT_ID, NIK)).toEqual({ found: false })
  })

  it('tidak menemukan dengan NIK tidak valid tanpa melempar error', async () => {
    await insertStudent()

    await expect(findPublicStudent(STUDENT_ID, 'abc')).resolves.toEqual({ found: false })
  })
})

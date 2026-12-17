import { eq, sql } from 'drizzle-orm'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { db, sqlClient } from '@/db/client'
import { studentRegistrations, students } from '@/db/schema'
import { uniqueViolation } from '@/server/db-errors.server'
import {
  ALREADY_PROCESSED_MESSAGE,
  approveRegistrationRecord,
} from '@/server/registration.server'

const REVIEWER_ID = 'admin-uji'
const NIK = '3518071610950004'

type RegistrationInsert = typeof studentRegistrations.$inferInsert

async function insertRegistration(overrides: Partial<RegistrationInsert> = {}) {
  await db.insert(studentRegistrations).values({
    id: 'reg-uji-1',
    code: 'REG-UJI-001',
    program: 'tpq',
    name: 'Ahmad Fauzi',
    nik: NIK,
    birthPlace: 'Sidoarjo',
    birthDate: '2011-05-06',
    gender: 'M',
    fatherName: 'Budi Santoso',
    fatherStatus: 'hidup',
    motherName: 'Siti Aminah',
    motherStatus: 'hidup',
    phone: '081234567890',
    notes: 'Catatan pendaftar',
    ...overrides,
  })
}

async function insertStudent(overrides: Partial<typeof students.$inferInsert> = {}) {
  const id = overrides.id ?? 'santri-uji-1'
  await db.insert(students).values({
    id,
    program: 'tpq',
    name: 'Santri Uji',
    nik: NIK,
    ...overrides,
  })
  return id
}

async function getRegistration(id = 'reg-uji-1') {
  const [row] = await db
    .select()
    .from(studentRegistrations)
    .where(eq(studentRegistrations.id, id))
  if (!row) throw new Error('Pendaftaran uji tidak ditemukan')
  return row
}

async function countStudents() {
  const rows = await db.select({ id: students.id }).from(students)
  return rows.length
}

beforeEach(async () => {
  await db.execute(sql.raw('TRUNCATE TABLE "student_registrations", "students" CASCADE'))
})

afterAll(async () => {
  await sqlClient.end()
})

describe('approveRegistrationRecord', () => {
  it('menyetujui pendaftaran dan menyalin datanya ke tabel santri', async () => {
    await insertRegistration()

    const studentId = await approveRegistrationRecord('reg-uji-1', REVIEWER_ID)
    expect(typeof studentId).toBe('string')

    const [student] = await db.select().from(students).where(eq(students.id, studentId))
    expect(student).toMatchObject({
      name: 'Ahmad Fauzi',
      nik: NIK,
      program: 'tpq',
      phone: '081234567890',
      birthPlace: 'Sidoarjo',
      birthDate: '2011-05-06',
      gender: 'M',
      fatherName: 'Budi Santoso',
      motherName: 'Siti Aminah',
      active: true,
    })

    const registration = await getRegistration()
    expect(registration.status).toBe('approved')
    expect(registration.studentId).toBe(studentId)
    expect(registration.reviewedAt).not.toBeNull()
    expect(registration.reviewedBy).toBe(REVIEWER_ID)
  })

  it('menolak persetujuan kedua secara berurutan dengan pesan sudah diproses', async () => {
    await insertRegistration()
    await approveRegistrationRecord('reg-uji-1', REVIEWER_ID)

    const error = await approveRegistrationRecord('reg-uji-1', REVIEWER_ID).catch(
      (caught: unknown) => caught,
    )
    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).toBe(ALREADY_PROCESSED_MESSAGE)
    expect(await countStudents()).toBe(1)
  })

  it('hanya satu persetujuan paralel yang berhasil', async () => {
    await insertRegistration()

    const results = await Promise.allSettled([
      approveRegistrationRecord('reg-uji-1', REVIEWER_ID),
      approveRegistrationRecord('reg-uji-1', REVIEWER_ID),
    ])

    const fulfilled = results.filter((result) => result.status === 'fulfilled')
    const rejected = results.filter((result) => result.status === 'rejected')
    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)

    const reason = (rejected[0] as PromiseRejectedResult).reason
    expect(reason).toBeInstanceOf(Error)
    expect((reason as Error).message).toBe(ALREADY_PROCESSED_MESSAGE)
    expect(await countStudents()).toBe(1)
  })

  it('menolak pendaftaran bila NIK sudah dipakai santri aktif dan rollback', async () => {
    await insertStudent({ id: 'santri-aktif', nik: NIK })
    await insertRegistration()

    await expect(approveRegistrationRecord('reg-uji-1', REVIEWER_ID)).rejects.toThrow(
      'NIK ini sudah terdaftar sebagai santri. Periksa Data santri sebelum menyetujui.',
    )

    const registration = await getRegistration()
    expect(registration.status).toBe('pending')
    expect(registration.studentId).toBeNull()
    expect(await countStudents()).toBe(1)
  })
})

describe('keunikan NIK santri', () => {
  it('hanya unik di antara santri aktif dan bisa dipakai lagi setelah soft delete', async () => {
    await insertStudent({ id: 'santri-1', nik: NIK })

    let caught: unknown
    try {
      await insertStudent({ id: 'santri-2', nik: NIK, name: 'Santri Kedua' })
    } catch (error) {
      caught = error
    }
    expect(uniqueViolation(caught)).not.toBeNull()

    await db.update(students).set({ deletedAt: new Date() }).where(eq(students.id, 'santri-1'))
    await insertStudent({ id: 'santri-2', nik: NIK, name: 'Santri Kedua' })
    expect(await countStudents()).toBe(2)
  })

  it('menyetujui pendaftaran yang NIK-nya hanya cocok dengan santri terhapus', async () => {
    await insertStudent({ id: 'santri-lama', nik: NIK, deletedAt: new Date() })
    await insertRegistration()

    const studentId = await approveRegistrationRecord('reg-uji-1', REVIEWER_ID)
    const [student] = await db.select().from(students).where(eq(students.id, studentId))
    expect(student?.nik).toBe(NIK)
    expect(student?.deletedAt).toBeNull()
  })
})

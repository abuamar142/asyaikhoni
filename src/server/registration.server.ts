import { and, eq } from 'drizzle-orm'

import { db } from '@/db/client'
import { studentRegistrations, students } from '@/db/schema'
import { uniqueViolation } from '@/server/db-errors.server'

export const ALREADY_PROCESSED_MESSAGE = 'Pendaftaran ini sudah diproses.'

/**
 * Setujui pendaftaran: ubah status, salin datanya ke `students`, lalu tautkan
 * `studentId`. Dipisah dari server function supaya bisa diuji tanpa sesi.
 */
export async function approveRegistrationRecord(
  id: string,
  reviewerId: string,
): Promise<string> {
  try {
    return await db.transaction(async (tx) => {
      const rows = await tx
        .update(studentRegistrations)
        .set({
          status: 'approved',
          reviewedBy: reviewerId,
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(studentRegistrations.id, id),
            eq(studentRegistrations.status, 'pending'),
          ),
        )
        .returning()
      const row = rows[0]
      if (!row) throw new Error(ALREADY_PROCESSED_MESSAGE)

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
  } catch (error) {
    if (error instanceof Error && error.message === ALREADY_PROCESSED_MESSAGE) throw error
    if (uniqueViolation(error)?.includes('nik')) {
      throw new Error(
        'NIK ini sudah terdaftar sebagai santri. Periksa Data santri sebelum menyetujui.',
      )
    }
    console.error('pendaftaran: gagal menyetujui', error)
    throw new Error('Gagal menyetujui pendaftaran. Coba lagi.')
  }
}

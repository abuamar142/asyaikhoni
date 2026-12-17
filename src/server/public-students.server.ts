import { and, eq, isNull } from 'drizzle-orm'

import { db } from '@/db/client'
import { students } from '@/db/schema'
import { normalizeNik } from '@/lib/student-validation'
import type { PublicStudentDetail } from '@/lib/types'

export type PublicStudentLookupResult =
  | { found: false }
  | { found: true; student: PublicStudentDetail }

/**
 * Cari detail santri publik memakai id + NIK. NIK dinormalisasi dan tidak
 * pernah dikembalikan; santri yang disembunyikan atau dihapus tidak ditemukan.
 */
export async function findPublicStudent(
  id: string,
  nikInput: string,
): Promise<PublicStudentLookupResult> {
  let nik: string | null
  try {
    nik = normalizeNik(nikInput)
  } catch {
    return { found: false }
  }
  if (!nik) return { found: false }

  const rows = await db
    .select({
      name: students.name,
      program: students.program,
      entryYear: students.entryYear,
      active: students.active,
      gender: students.gender,
      birthPlace: students.birthPlace,
      birthDate: students.birthDate,
    })
    .from(students)
    .where(
      and(
        eq(students.id, id),
        eq(students.nik, nik),
        isNull(students.deletedAt),
        eq(students.hideFromPublic, false),
      ),
    )
    .limit(1)

  const row = rows[0]
  if (!row) return { found: false }
  return { found: true, student: row }
}

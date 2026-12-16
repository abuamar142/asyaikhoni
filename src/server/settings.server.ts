import { eq } from 'drizzle-orm'

import { db } from '@/db/client'
import { settings } from '@/db/schema'
import { PUBLIC_STUDENTS_KEY } from '@/lib/settings'

/**
 * Server-only: membaca setting publik. Dipisah dari modul server function
 * supaya tidak ikut masuk bundle klien saat route memanggil server function.
 */
export async function isPublicStudentsEnabled(): Promise<boolean> {
  const rows = await db
    .select({ value: settings.value })
    .from(settings)
    .where(eq(settings.key, PUBLIC_STUDENTS_KEY))
    .limit(1)
  return rows[0]?.value === true
}

import { eq } from 'drizzle-orm'

import { db } from '@/db/client'
import { pengaturan } from '@/db/schema'
import { SANTRI_PUBLIK_KEY } from '@/lib/pengaturan'

/**
 * Server-only: membaca setting publik. Dipisah dari modul server function
 * supaya tidak ikut masuk bundle klien saat route memanggil server function.
 */
export async function isSantriPublikEnabled(): Promise<boolean> {
  const rows = await db
    .select({ value: pengaturan.value })
    .from(pengaturan)
    .where(eq(pengaturan.key, SANTRI_PUBLIK_KEY))
    .limit(1)
  return rows[0]?.value === true
}

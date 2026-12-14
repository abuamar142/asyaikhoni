import { z } from 'zod'

import { createServerFn } from '@tanstack/react-start'

import { db } from '@/db/client'
import { pengaturan } from '@/db/schema'
import { SANTRI_PUBLIK_KEY } from '@/lib/pengaturan'
import { isSantriPublikEnabled } from '@/server/pengaturan.server'
import { requireAdminSession } from '@/server/session.server'

export const getPengaturanAdmin = createServerFn({ method: 'GET' }).handler(async () => {
  await requireAdminSession()
  return { santriPublik: await isSantriPublikEnabled() }
})

export const setSantriPublik = createServerFn({ method: 'POST' })
  .validator(z.object({ enabled: z.boolean() }))
  .handler(async ({ data }): Promise<{ santriPublik: boolean }> => {
    await requireAdminSession()

    const updatedAt = new Date()
    await db
      .insert(pengaturan)
      .values({ key: SANTRI_PUBLIK_KEY, value: data.enabled, updatedAt })
      .onConflictDoUpdate({
        target: pengaturan.key,
        set: { value: data.enabled, updatedAt },
      })

    return { santriPublik: data.enabled }
  })

import { z } from 'zod'

import { createServerFn } from '@tanstack/react-start'

import { db } from '@/db/client'
import { settings } from '@/db/schema'
import { PUBLIC_STUDENTS_KEY } from '@/lib/settings'
import { isPublicStudentsEnabled } from '@/server/settings.server'
import { requireAdminSession } from '@/server/session.server'

export const getAdminSettings = createServerFn({ method: 'GET' }).handler(async () => {
  await requireAdminSession()
  return { publicStudents: await isPublicStudentsEnabled() }
})

export const setPublicStudents = createServerFn({ method: 'POST' })
  .validator(z.object({ enabled: z.boolean() }))
  .handler(async ({ data }): Promise<{ publicStudents: boolean }> => {
    await requireAdminSession()

    const updatedAt = new Date()
    await db
      .insert(settings)
      .values({ key: PUBLIC_STUDENTS_KEY, value: data.enabled, updatedAt })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value: data.enabled, updatedAt },
      })

    return { publicStudents: data.enabled }
  })

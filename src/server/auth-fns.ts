import { createServerFn } from '@tanstack/react-start'

import { getSessionOrNull, isAdminSession } from './session.server'

export const getSession = createServerFn({ method: 'GET' }).handler(async () => {
  const session = await getSessionOrNull()
  if (!session) return null
  return {
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      role: session.user.role ?? null,
    },
    isAdmin: isAdminSession(session),
  }
})
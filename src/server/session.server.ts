import { getRequestHeaders } from '@tanstack/react-start/server'

import { auth } from './auth'

export type AdminSession = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>

export async function getSessionOrNull(): Promise<AdminSession | null> {
  return auth.api.getSession({ headers: getRequestHeaders() })
}

export function isAdminSession(session: AdminSession | null): session is AdminSession {
  if (!session) return false
  const role = session.user.role ?? ''
  return role.split(',').map((part) => part.trim()).includes('admin')
}

/**
 * Dipanggil di setiap server function yang menyentuh data admin. Guard route
 * saja tidak cukup: server function adalah endpoint HTTP yang bisa dipanggil
 * langsung.
 */
export async function requireAdminSession(): Promise<AdminSession> {
  const session = await getSessionOrNull()
  if (!isAdminSession(session)) {
    throw new Error('UNAUTHORIZED: butuh sesi admin')
  }
  return session
}
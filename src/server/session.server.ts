import { getRequestHeaders } from '@tanstack/react-start/server'

import { auth } from './auth'

/** Bagian sesi Better Auth yang dipakai guard dan layout admin. */
export type AdminSession = {
  user: {
    id: string
    name: string
    email: string
    role?: string | null
  }
}

/**
 * Satu request bisa memanggil guard beberapa kali (beforeLoad, loader badge,
 * loader halaman). Simpan promise per objek Headers supaya lookup sesi tidak
 * diulang dalam request yang sama. Objek Headers berbeda antar request, jadi
 * hasilnya tidak bocor ke request lain.
 */
const pendingSessions = new WeakMap<Headers, Promise<AdminSession | null>>()

export async function getSessionOrNull(): Promise<AdminSession | null> {
  const headers = getRequestHeaders()
  const pending = pendingSessions.get(headers)
  if (pending) return pending
  const request = auth.api.getSession({ headers })
  pendingSessions.set(headers, request)
  return request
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
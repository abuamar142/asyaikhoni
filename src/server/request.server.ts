import { getRequestHeaders } from '@tanstack/react-start/server'

export function getClientIp(): string {
  const headers = getRequestHeaders()
  const forwarded = headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  return headers.get('x-real-ip') ?? 'lokal'
}

/**
 * Server function adalah endpoint HTTP, jadi permintaan POST dari origin lain
 * ditolak walau tidak memakai cookie sesi.
 */
export function assertSameOrigin(): void {
  const headers = getRequestHeaders()
  const origin = headers.get('origin')
  if (!origin) return
  let host: string
  try {
    host = new URL(origin).host
  } catch {
    throw new Error('Permintaan ditolak.')
  }
  if (host !== headers.get('host')) throw new Error('Permintaan ditolak.')
}

import { getRequestHeaders } from '@tanstack/react-start/server'

import { clientIpFrom } from '@/lib/rate-limit'

export function getClientIp(): string {
  return clientIpFrom(getRequestHeaders())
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

/**
 * IP klien dari nginx. `X-Real-IP` ditimpa nginx dengan `$remote_addr`, jadi
 * tidak bisa dipalsukan klien; entri pertama `X-Forwarded-For` bisa.
 */
export function clientIpFrom(headers: Headers): string {
  return headers.get('x-real-ip')?.trim() || 'local'
}

/**
 * Pembatas laju jendela geser per kunci (biasanya IP) di memori proses; cukup
 * untuk satu container app. Kiriman kedaluwarsa atau bercap waktu masa depan
 * dibuang; map dibersihkan dari kunci kedaluwarsa saat membesar.
 */
export function takeRateLimit(
  store: Map<string, number[]>,
  key: string,
  windowMs: number,
  max: number,
  now: number = Date.now(),
): boolean {
  const hits = (store.get(key) ?? []).filter((at) => now - at < windowMs && at <= now)
  const allowed = hits.length < max
  if (allowed) hits.push(now)
  store.set(key, hits)
  if (store.size > 1000) {
    for (const [other, times] of store) {
      if (times.every((at) => now - at >= windowMs)) store.delete(other)
    }
  }
  return allowed
}

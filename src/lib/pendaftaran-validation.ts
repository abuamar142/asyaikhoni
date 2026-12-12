/**
 * Aturan pendaftaran publik, dipisah dari server function supaya bisa diuji
 * tanpa sesi atau koneksi database.
 */

const KODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const KODE_LENGTH = 6
const YEAR_MS = 365.2425 * 86_400_000
const MIN_AGE_YEARS = 4
const MAX_AGE_YEARS = 60

/** Kode rujukan publik, misalnya PSB-2026-7K3M9Q. Tanpa huruf ambigu. */
export function generateKode(today: Date = new Date()): string {
  const bytes = new Uint8Array(KODE_LENGTH)
  crypto.getRandomValues(bytes)
  const suffix = Array.from(bytes, (byte) => KODE_ALPHABET[byte % KODE_ALPHABET.length]).join('')
  return `PSB-${today.getFullYear()}-${suffix}`
}

/** Mengembalikan pesan kesalahan, atau null bila tanggal lahir masuk akal. */
export function birthDateError(value: string, today: Date = new Date()): string | null {
  if (!value) return 'Tanggal lahir wajib diisi.'
  const date = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return 'Tanggal lahir tidak valid.'

  const now = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  const time = date.getTime()
  if (time > now) return 'Tanggal lahir tidak boleh di masa depan.'

  const age = (now - time) / YEAR_MS
  if (age < MIN_AGE_YEARS) return `Usia minimal ${MIN_AGE_YEARS} tahun.`
  if (age > MAX_AGE_YEARS) return `Usia maksimal ${MAX_AGE_YEARS} tahun.`
  return null
}

/**
 * Pembatas laju sederhana dengan jendela geser. Pemanggil menyimpan daftar
 * waktu kiriman per kunci; fungsi ini membuang yang kedaluwarsa dan menolak
 * bila kuota jendela sudah penuh.
 */
export function hitWithinLimit(
  hits: readonly number[],
  now: number,
  windowMs: number,
  max: number,
): { hits: number[]; allowed: boolean } {
  const fresh = hits.filter((at) => now - at < windowMs && at <= now)
  if (fresh.length >= max) return { hits: fresh, allowed: false }
  return { hits: [...fresh, now], allowed: true }
}

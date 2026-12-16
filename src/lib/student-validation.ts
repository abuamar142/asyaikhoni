import type { Gender } from '@/lib/types'

/**
 * Aturan input santri, dipisah dari server function supaya bisa diuji tanpa
 * sesi admin/DB.
 */
export function normalizeNik(raw: string | null | undefined): string | null {
  if (!raw) return null
  const digits = raw.replace(/\D/g, '')
  if (!digits) return null
  if (digits.length !== 16) throw new Error('NIK harus tepat 16 digit')
  return digits
}

export function normalizePhone(raw: string | null | undefined): string {
  if (!raw) return ''
  let digits = raw.replace(/\D/g, '')
  if (digits.startsWith('62')) digits = `0${digits.slice(2)}`
  if (digits && (digits.length < 9 || digits.length > 15)) {
    throw new Error('Nomor HP harus 9–15 digit')
  }
  return digits
}

export function normalizeDate(raw: string | null | undefined): string | null {
  const value = raw?.trim()
  if (!value) return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Tanggal lahir harus berformat YYYY-MM-DD')
  const date = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error('Tanggal lahir tidak valid')
  }
  return value
}

/** Digit ke-7–8 NIK: tanggal lahir + 40 untuk perempuan. */
export function genderFromNik(nik: string | null): Gender | null {
  if (!nik || nik.length !== 16) return null
  const day = Number(nik.slice(6, 8))
  if (!Number.isFinite(day) || day === 0) return null
  return day > 40 ? 'F' : 'M'
}

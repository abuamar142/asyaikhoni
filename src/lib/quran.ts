export type Surah = {
  no: number
  nama: string
  ayat: number
}

/**
 * Daftar 114 surah dengan jumlah ayat menurut hitungan Kufi. Dipakai untuk
 * memvalidasi rentang ayat di kiosk setoran; tidak ada teks mushaf di sini.
 */
export const SURAH: readonly Surah[] = [
  { no: 1, nama: 'Al-Fatihah', ayat: 7 },
  { no: 2, nama: 'Al-Baqarah', ayat: 286 },
  { no: 3, nama: "Ali 'Imran", ayat: 200 },
  { no: 4, nama: "An-Nisa'", ayat: 176 },
  { no: 5, nama: "Al-Ma'idah", ayat: 120 },
  { no: 6, nama: "Al-An'am", ayat: 165 },
  { no: 7, nama: "Al-A'raf", ayat: 206 },
  { no: 8, nama: 'Al-Anfal', ayat: 75 },
  { no: 9, nama: 'At-Taubah', ayat: 129 },
  { no: 10, nama: 'Yunus', ayat: 109 },
  { no: 11, nama: 'Hud', ayat: 123 },
  { no: 12, nama: 'Yusuf', ayat: 111 },
  { no: 13, nama: "Ar-Ra'd", ayat: 43 },
  { no: 14, nama: 'Ibrahim', ayat: 52 },
  { no: 15, nama: 'Al-Hijr', ayat: 99 },
  { no: 16, nama: 'An-Nahl', ayat: 128 },
  { no: 17, nama: "Al-Isra'", ayat: 111 },
  { no: 18, nama: 'Al-Kahf', ayat: 110 },
  { no: 19, nama: 'Maryam', ayat: 98 },
  { no: 20, nama: 'Ta-Ha', ayat: 135 },
  { no: 21, nama: "Al-Anbiya'", ayat: 112 },
  { no: 22, nama: 'Al-Hajj', ayat: 78 },
  { no: 23, nama: "Al-Mu'minun", ayat: 118 },
  { no: 24, nama: 'An-Nur', ayat: 64 },
  { no: 25, nama: 'Al-Furqan', ayat: 77 },
  { no: 26, nama: "Ash-Shu'ara'", ayat: 227 },
  { no: 27, nama: 'An-Naml', ayat: 93 },
  { no: 28, nama: 'Al-Qasas', ayat: 88 },
  { no: 29, nama: "Al-'Ankabut", ayat: 69 },
  { no: 30, nama: 'Ar-Rum', ayat: 60 },
  { no: 31, nama: 'Luqman', ayat: 34 },
  { no: 32, nama: 'As-Sajdah', ayat: 30 },
  { no: 33, nama: 'Al-Ahzab', ayat: 73 },
  { no: 34, nama: "Saba'", ayat: 54 },
  { no: 35, nama: 'Fatir', ayat: 45 },
  { no: 36, nama: 'Ya-Sin', ayat: 83 },
  { no: 37, nama: 'As-Saffat', ayat: 182 },
  { no: 38, nama: 'Sad', ayat: 88 },
  { no: 39, nama: 'Az-Zumar', ayat: 75 },
  { no: 40, nama: 'Ghafir', ayat: 85 },
  { no: 41, nama: 'Fussilat', ayat: 54 },
  { no: 42, nama: 'Ash-Shura', ayat: 53 },
  { no: 43, nama: 'Az-Zukhruf', ayat: 89 },
  { no: 44, nama: 'Ad-Dukhan', ayat: 59 },
  { no: 45, nama: 'Al-Jathiyah', ayat: 37 },
  { no: 46, nama: 'Al-Ahqaf', ayat: 35 },
  { no: 47, nama: 'Muhammad', ayat: 38 },
  { no: 48, nama: 'Al-Fath', ayat: 29 },
  { no: 49, nama: 'Al-Hujurat', ayat: 18 },
  { no: 50, nama: 'Qaf', ayat: 45 },
  { no: 51, nama: 'Adh-Dhariyat', ayat: 60 },
  { no: 52, nama: 'At-Tur', ayat: 49 },
  { no: 53, nama: 'An-Najm', ayat: 62 },
  { no: 54, nama: 'Al-Qamar', ayat: 55 },
  { no: 55, nama: 'Ar-Rahman', ayat: 78 },
  { no: 56, nama: "Al-Waqi'ah", ayat: 96 },
  { no: 57, nama: 'Al-Hadid', ayat: 29 },
  { no: 58, nama: 'Al-Mujadila', ayat: 22 },
  { no: 59, nama: 'Al-Hashr', ayat: 24 },
  { no: 60, nama: 'Al-Mumtahanah', ayat: 13 },
  { no: 61, nama: 'As-Saff', ayat: 14 },
  { no: 62, nama: "Al-Jumu'ah", ayat: 11 },
  { no: 63, nama: 'Al-Munafiqun', ayat: 11 },
  { no: 64, nama: 'At-Taghabun', ayat: 18 },
  { no: 65, nama: 'At-Talaq', ayat: 12 },
  { no: 66, nama: 'At-Tahrim', ayat: 12 },
  { no: 67, nama: 'Al-Mulk', ayat: 30 },
  { no: 68, nama: 'Al-Qalam', ayat: 52 },
  { no: 69, nama: 'Al-Haqqah', ayat: 52 },
  { no: 70, nama: "Al-Ma'arij", ayat: 44 },
  { no: 71, nama: 'Nuh', ayat: 28 },
  { no: 72, nama: 'Al-Jinn', ayat: 28 },
  { no: 73, nama: 'Al-Muzzammil', ayat: 20 },
  { no: 74, nama: 'Al-Muddassir', ayat: 56 },
  { no: 75, nama: 'Al-Qiyamah', ayat: 40 },
  { no: 76, nama: 'Al-Insan', ayat: 31 },
  { no: 77, nama: 'Al-Mursalat', ayat: 50 },
  { no: 78, nama: "An-Naba'", ayat: 40 },
  { no: 79, nama: "An-Nazi'at", ayat: 46 },
  { no: 80, nama: "'Abasa", ayat: 42 },
  { no: 81, nama: 'At-Takwir', ayat: 29 },
  { no: 82, nama: 'Al-Infitar', ayat: 19 },
  { no: 83, nama: 'Al-Mutaffifin', ayat: 36 },
  { no: 84, nama: 'Al-Inshiqaq', ayat: 25 },
  { no: 85, nama: 'Al-Buruj', ayat: 22 },
  { no: 86, nama: 'At-Tariq', ayat: 17 },
  { no: 87, nama: "Al-A'la", ayat: 19 },
  { no: 88, nama: 'Al-Ghashiyah', ayat: 26 },
  { no: 89, nama: 'Al-Fajr', ayat: 30 },
  { no: 90, nama: 'Al-Balad', ayat: 20 },
  { no: 91, nama: 'Ash-Shams', ayat: 15 },
  { no: 92, nama: 'Al-Lail', ayat: 21 },
  { no: 93, nama: 'Ad-Duha', ayat: 11 },
  { no: 94, nama: 'Ash-Sharh', ayat: 8 },
  { no: 95, nama: 'At-Tin', ayat: 8 },
  { no: 96, nama: "Al-'Alaq", ayat: 19 },
  { no: 97, nama: 'Al-Qadr', ayat: 5 },
  { no: 98, nama: 'Al-Bayyinah', ayat: 8 },
  { no: 99, nama: 'Az-Zalzalah', ayat: 8 },
  { no: 100, nama: "Al-'Adiyat", ayat: 11 },
  { no: 101, nama: "Al-Qari'ah", ayat: 11 },
  { no: 102, nama: 'At-Takathur', ayat: 8 },
  { no: 103, nama: "Al-'Asr", ayat: 3 },
  { no: 104, nama: 'Al-Humazah', ayat: 9 },
  { no: 105, nama: 'Al-Fil', ayat: 5 },
  { no: 106, nama: 'Quraish', ayat: 4 },
  { no: 107, nama: "Al-Ma'un", ayat: 7 },
  { no: 108, nama: 'Al-Kawthar', ayat: 3 },
  { no: 109, nama: 'Al-Kafirun', ayat: 6 },
  { no: 110, nama: 'An-Nasr', ayat: 3 },
  { no: 111, nama: 'Al-Lahab', ayat: 5 },
  { no: 112, nama: 'Al-Ikhlas', ayat: 4 },
  { no: 113, nama: 'Al-Falaq', ayat: 5 },
  { no: 114, nama: 'An-Nas', ayat: 6 },
]

export type Juz = { no: number; surah: number; ayat: number }

/**
 * Awal setiap juz pada pembagian mushaf standar. Juz tidak disimpan di database:
 * nilainya diturunkan dari posisi ayat, jadi tidak bisa berbeda dari setoran.
 */
export const JUZ: readonly Juz[] = [
  { no: 1, surah: 1, ayat: 1 },
  { no: 2, surah: 2, ayat: 142 },
  { no: 3, surah: 2, ayat: 253 },
  { no: 4, surah: 3, ayat: 93 },
  { no: 5, surah: 4, ayat: 24 },
  { no: 6, surah: 4, ayat: 148 },
  { no: 7, surah: 5, ayat: 82 },
  { no: 8, surah: 6, ayat: 111 },
  { no: 9, surah: 7, ayat: 88 },
  { no: 10, surah: 8, ayat: 41 },
  { no: 11, surah: 9, ayat: 93 },
  { no: 12, surah: 11, ayat: 6 },
  { no: 13, surah: 12, ayat: 53 },
  { no: 14, surah: 15, ayat: 1 },
  { no: 15, surah: 17, ayat: 1 },
  { no: 16, surah: 18, ayat: 75 },
  { no: 17, surah: 21, ayat: 1 },
  { no: 18, surah: 23, ayat: 1 },
  { no: 19, surah: 25, ayat: 21 },
  { no: 20, surah: 27, ayat: 56 },
  { no: 21, surah: 29, ayat: 46 },
  { no: 22, surah: 33, ayat: 31 },
  { no: 23, surah: 36, ayat: 28 },
  { no: 24, surah: 39, ayat: 32 },
  { no: 25, surah: 41, ayat: 47 },
  { no: 26, surah: 46, ayat: 1 },
  { no: 27, surah: 51, ayat: 31 },
  { no: 28, surah: 58, ayat: 1 },
  { no: 29, surah: 67, ayat: 1 },
  { no: 30, surah: 78, ayat: 1 },
]

export function findSurah(no: number): Surah | undefined {
  return SURAH[no - 1]
}

function normalNama(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '')
}

/** Surah yang cocok untuk pencarian teks; nomor dicocokkan persis. */
export function matchSurah(query: string): Surah[] {
  const term = query.trim()
  if (!term) return []
  const numeric = Number(term)
  if (Number.isInteger(numeric) && numeric >= 1 && numeric <= 114) {
    const surah = findSurah(numeric)
    return surah ? [surah] : []
  }
  const kata = normalNama(term)
  if (kata.length < 2) return []
  return SURAH.filter((surah) => normalNama(surah.nama).includes(kata))
}

/** Juz yang memuat posisi ayat, atau undefined bila posisi tidak valid. */
export function juzFor(surahNo: number, ayat: number): Juz | undefined {
  const surah = findSurah(surahNo)
  if (!surah || !Number.isInteger(ayat) || ayat < 1 || ayat > surah.ayat) return undefined
  for (let index = JUZ.length - 1; index >= 0; index -= 1) {
    const juz = JUZ[index]
    if (!juz) continue
    if (surahNo > juz.surah || (surahNo === juz.surah && ayat >= juz.ayat)) return juz
  }
  return undefined
}

type AyatPoint = { surah: number; ayat: number }

/** Ayat berikutnya, pindah ke surah berikutnya bila sudah di akhir surah. */
export function nextAyah(surahNo: number, ayat: number): AyatPoint | null {
  const surah = findSurah(surahNo)
  if (!surah || !Number.isInteger(ayat) || ayat < 1 || ayat > surah.ayat) return null
  if (ayat < surah.ayat) return { surah: surahNo, ayat: ayat + 1 }
  if (surahNo < SURAH.length) return { surah: surahNo + 1, ayat: 1 }
  return null
}

type SetoranSuggestion = {
  surah: number
  ayatDari: number
  surahSampai: number
  ayatSampai: number
}

/**
 * Saran awal setoran: lanjut satu ayat dari titik akhir setoran sebelumnya.
 * Tanpa setoran sebelumnya, mulai dari Al-Fatihah 1. Bila sudah di An-Nas 6,
 * tidak ada saran (null) dan santri memilih sendiri.
 */
export function suggestSetoran(last: AyatPoint | null): SetoranSuggestion | null {
  const mulai = last ? nextAyah(last.surah, last.ayat) : { surah: 1, ayat: 1 }
  if (!mulai) return null
  const surah = findSurah(mulai.surah)
  if (!surah) return null
  return {
    surah: mulai.surah,
    ayatDari: mulai.ayat,
    surahSampai: mulai.surah,
    ayatSampai: Math.min(surah.ayat, mulai.ayat + 1),
  }
}

/**
 * Mengembalikan pesan kesalahan pertama, atau null bila rentang valid.
 * Dipakai di klien untuk umpan balik cepat dan di server sebagai guard.
 */
export function validateSetoranRange(
  surahDari: number,
  ayatDari: number,
  surahSampai: number,
  ayatSampai: number,
): string | null {
  const awal = findSurah(surahDari)
  if (!awal) return 'Surah awal tidak dikenal.'
  const akhir = findSurah(surahSampai)
  if (!akhir) return 'Surah akhir tidak dikenal.'
  if (!Number.isInteger(ayatDari) || !Number.isInteger(ayatSampai)) {
    return 'Ayat harus berupa angka bulat.'
  }
  if (ayatDari < 1 || ayatSampai < 1) return 'Nomor ayat dimulai dari 1.'
  if (ayatDari > awal.ayat) return `${awal.nama} hanya memiliki ${awal.ayat} ayat.`
  if (ayatSampai > akhir.ayat) return `${akhir.nama} hanya memiliki ${akhir.ayat} ayat.`
  if (surahDari > surahSampai) return 'Surah awal tidak boleh setelah surah akhir.'
  if (surahDari === surahSampai && ayatDari > ayatSampai) {
    return 'Ayat awal tidak boleh melebihi ayat akhir pada surah yang sama.'
  }
  return null
}

export function formatSetoranRange(
  surahDari: number,
  ayatDari: number,
  surahSampai: number,
  ayatSampai: number,
): string {
  const awal = findSurah(surahDari)
  const akhir = findSurah(surahSampai)
  if (!awal || !akhir) return `${surahDari}:${ayatDari} - ${surahSampai}:${ayatSampai}`
  if (surahDari === surahSampai) return `${awal.nama} ${ayatDari}-${ayatSampai}`
  return `${awal.nama} ${ayatDari} - ${akhir.nama} ${ayatSampai}`
}

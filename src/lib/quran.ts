export type Surah = {
  no: number
  name: string
  verses: number
}

/**
 * Daftar 114 surah dengan jumlah ayat menurut hitungan Kufi. Dipakai untuk
 * memvalidasi rentang ayat di kiosk setoran; tidak ada teks mushaf di sini.
 */
export const SURAH: readonly Surah[] = [
  { no: 1, name: 'Al-Fatihah', verses: 7 },
  { no: 2, name: 'Al-Baqarah', verses: 286 },
  { no: 3, name: "Ali 'Imran", verses: 200 },
  { no: 4, name: "An-Nisa'", verses: 176 },
  { no: 5, name: "Al-Ma'idah", verses: 120 },
  { no: 6, name: "Al-An'am", verses: 165 },
  { no: 7, name: "Al-A'raf", verses: 206 },
  { no: 8, name: 'Al-Anfal', verses: 75 },
  { no: 9, name: 'At-Taubah', verses: 129 },
  { no: 10, name: 'Yunus', verses: 109 },
  { no: 11, name: 'Hud', verses: 123 },
  { no: 12, name: 'Yusuf', verses: 111 },
  { no: 13, name: "Ar-Ra'd", verses: 43 },
  { no: 14, name: 'Ibrahim', verses: 52 },
  { no: 15, name: 'Al-Hijr', verses: 99 },
  { no: 16, name: 'An-Nahl', verses: 128 },
  { no: 17, name: "Al-Isra'", verses: 111 },
  { no: 18, name: 'Al-Kahf', verses: 110 },
  { no: 19, name: 'Maryam', verses: 98 },
  { no: 20, name: 'Ta-Ha', verses: 135 },
  { no: 21, name: "Al-Anbiya'", verses: 112 },
  { no: 22, name: 'Al-Hajj', verses: 78 },
  { no: 23, name: "Al-Mu'minun", verses: 118 },
  { no: 24, name: 'An-Nur', verses: 64 },
  { no: 25, name: 'Al-Furqan', verses: 77 },
  { no: 26, name: "Ash-Shu'ara'", verses: 227 },
  { no: 27, name: 'An-Naml', verses: 93 },
  { no: 28, name: 'Al-Qasas', verses: 88 },
  { no: 29, name: "Al-'Ankabut", verses: 69 },
  { no: 30, name: 'Ar-Rum', verses: 60 },
  { no: 31, name: 'Luqman', verses: 34 },
  { no: 32, name: 'As-Sajdah', verses: 30 },
  { no: 33, name: 'Al-Ahzab', verses: 73 },
  { no: 34, name: "Saba'", verses: 54 },
  { no: 35, name: 'Fatir', verses: 45 },
  { no: 36, name: 'Ya-Sin', verses: 83 },
  { no: 37, name: 'As-Saffat', verses: 182 },
  { no: 38, name: 'Sad', verses: 88 },
  { no: 39, name: 'Az-Zumar', verses: 75 },
  { no: 40, name: 'Ghafir', verses: 85 },
  { no: 41, name: 'Fussilat', verses: 54 },
  { no: 42, name: 'Ash-Shura', verses: 53 },
  { no: 43, name: 'Az-Zukhruf', verses: 89 },
  { no: 44, name: 'Ad-Dukhan', verses: 59 },
  { no: 45, name: 'Al-Jathiyah', verses: 37 },
  { no: 46, name: 'Al-Ahqaf', verses: 35 },
  { no: 47, name: 'Muhammad', verses: 38 },
  { no: 48, name: 'Al-Fath', verses: 29 },
  { no: 49, name: 'Al-Hujurat', verses: 18 },
  { no: 50, name: 'Qaf', verses: 45 },
  { no: 51, name: 'Adh-Dhariyat', verses: 60 },
  { no: 52, name: 'At-Tur', verses: 49 },
  { no: 53, name: 'An-Najm', verses: 62 },
  { no: 54, name: 'Al-Qamar', verses: 55 },
  { no: 55, name: 'Ar-Rahman', verses: 78 },
  { no: 56, name: "Al-Waqi'ah", verses: 96 },
  { no: 57, name: 'Al-Hadid', verses: 29 },
  { no: 58, name: 'Al-Mujadila', verses: 22 },
  { no: 59, name: 'Al-Hashr', verses: 24 },
  { no: 60, name: 'Al-Mumtahanah', verses: 13 },
  { no: 61, name: 'As-Saff', verses: 14 },
  { no: 62, name: "Al-Jumu'ah", verses: 11 },
  { no: 63, name: 'Al-Munafiqun', verses: 11 },
  { no: 64, name: 'At-Taghabun', verses: 18 },
  { no: 65, name: 'At-Talaq', verses: 12 },
  { no: 66, name: 'At-Tahrim', verses: 12 },
  { no: 67, name: 'Al-Mulk', verses: 30 },
  { no: 68, name: 'Al-Qalam', verses: 52 },
  { no: 69, name: 'Al-Haqqah', verses: 52 },
  { no: 70, name: "Al-Ma'arij", verses: 44 },
  { no: 71, name: 'Nuh', verses: 28 },
  { no: 72, name: 'Al-Jinn', verses: 28 },
  { no: 73, name: 'Al-Muzzammil', verses: 20 },
  { no: 74, name: 'Al-Muddassir', verses: 56 },
  { no: 75, name: 'Al-Qiyamah', verses: 40 },
  { no: 76, name: 'Al-Insan', verses: 31 },
  { no: 77, name: 'Al-Mursalat', verses: 50 },
  { no: 78, name: "An-Naba'", verses: 40 },
  { no: 79, name: "An-Nazi'at", verses: 46 },
  { no: 80, name: "'Abasa", verses: 42 },
  { no: 81, name: 'At-Takwir', verses: 29 },
  { no: 82, name: 'Al-Infitar', verses: 19 },
  { no: 83, name: 'Al-Mutaffifin', verses: 36 },
  { no: 84, name: 'Al-Inshiqaq', verses: 25 },
  { no: 85, name: 'Al-Buruj', verses: 22 },
  { no: 86, name: 'At-Tariq', verses: 17 },
  { no: 87, name: "Al-A'la", verses: 19 },
  { no: 88, name: 'Al-Ghashiyah', verses: 26 },
  { no: 89, name: 'Al-Fajr', verses: 30 },
  { no: 90, name: 'Al-Balad', verses: 20 },
  { no: 91, name: 'Ash-Shams', verses: 15 },
  { no: 92, name: 'Al-Lail', verses: 21 },
  { no: 93, name: 'Ad-Duha', verses: 11 },
  { no: 94, name: 'Ash-Sharh', verses: 8 },
  { no: 95, name: 'At-Tin', verses: 8 },
  { no: 96, name: "Al-'Alaq", verses: 19 },
  { no: 97, name: 'Al-Qadr', verses: 5 },
  { no: 98, name: 'Al-Bayyinah', verses: 8 },
  { no: 99, name: 'Az-Zalzalah', verses: 8 },
  { no: 100, name: "Al-'Adiyat", verses: 11 },
  { no: 101, name: "Al-Qari'ah", verses: 11 },
  { no: 102, name: 'At-Takathur', verses: 8 },
  { no: 103, name: "Al-'Asr", verses: 3 },
  { no: 104, name: 'Al-Humazah', verses: 9 },
  { no: 105, name: 'Al-Fil', verses: 5 },
  { no: 106, name: 'Quraish', verses: 4 },
  { no: 107, name: "Al-Ma'un", verses: 7 },
  { no: 108, name: 'Al-Kawthar', verses: 3 },
  { no: 109, name: 'Al-Kafirun', verses: 6 },
  { no: 110, name: 'An-Nasr', verses: 3 },
  { no: 111, name: 'Al-Lahab', verses: 5 },
  { no: 112, name: 'Al-Ikhlas', verses: 4 },
  { no: 113, name: 'Al-Falaq', verses: 5 },
  { no: 114, name: 'An-Nas', verses: 6 },
]

export type Juz = { no: number; surah: number; verse: number }

/**
 * Awal setiap juz pada pembagian mushaf standar. Juz tidak disimpan di database:
 * nilainya diturunkan dari posisi ayat, jadi tidak bisa berbeda dari setoran.
 */
export const JUZ: readonly Juz[] = [
  { no: 1, surah: 1, verse: 1 },
  { no: 2, surah: 2, verse: 142 },
  { no: 3, surah: 2, verse: 253 },
  { no: 4, surah: 3, verse: 93 },
  { no: 5, surah: 4, verse: 24 },
  { no: 6, surah: 4, verse: 148 },
  { no: 7, surah: 5, verse: 82 },
  { no: 8, surah: 6, verse: 111 },
  { no: 9, surah: 7, verse: 88 },
  { no: 10, surah: 8, verse: 41 },
  { no: 11, surah: 9, verse: 93 },
  { no: 12, surah: 11, verse: 6 },
  { no: 13, surah: 12, verse: 53 },
  { no: 14, surah: 15, verse: 1 },
  { no: 15, surah: 17, verse: 1 },
  { no: 16, surah: 18, verse: 75 },
  { no: 17, surah: 21, verse: 1 },
  { no: 18, surah: 23, verse: 1 },
  { no: 19, surah: 25, verse: 21 },
  { no: 20, surah: 27, verse: 56 },
  { no: 21, surah: 29, verse: 46 },
  { no: 22, surah: 33, verse: 31 },
  { no: 23, surah: 36, verse: 28 },
  { no: 24, surah: 39, verse: 32 },
  { no: 25, surah: 41, verse: 47 },
  { no: 26, surah: 46, verse: 1 },
  { no: 27, surah: 51, verse: 31 },
  { no: 28, surah: 58, verse: 1 },
  { no: 29, surah: 67, verse: 1 },
  { no: 30, surah: 78, verse: 1 },
]

export function findSurah(no: number): Surah | undefined {
  return SURAH[no - 1]
}

function normalizeName(value: string): string {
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
  const word = normalizeName(term)
  if (word.length < 2) return []
  return SURAH.filter((surah) => normalizeName(surah.name).includes(word))
}

/** Juz yang memuat posisi ayat, atau undefined bila posisi tidak valid. */
export function juzFor(surahNo: number, verse: number): Juz | undefined {
  const surah = findSurah(surahNo)
  if (!surah || !Number.isInteger(verse) || verse < 1 || verse > surah.verses) return undefined
  for (let index = JUZ.length - 1; index >= 0; index -= 1) {
    const juz = JUZ[index]
    if (!juz) continue
    if (surahNo > juz.surah || (surahNo === juz.surah && verse >= juz.verse)) return juz
  }
  return undefined
}

type VersePoint = { surah: number; verse: number }

/** Ayat berikutnya, pindah ke surah berikutnya bila sudah di akhir surah. */
export function nextVerse(surahNo: number, verse: number): VersePoint | null {
  const surah = findSurah(surahNo)
  if (!surah || !Number.isInteger(verse) || verse < 1 || verse > surah.verses) return null
  if (verse < surah.verses) return { surah: surahNo, verse: verse + 1 }
  if (surahNo < SURAH.length) return { surah: surahNo + 1, verse: 1 }
  return null
}

type SubmissionSuggestion = {
  surah: number
  verseFrom: number
  surahTo: number
  verseTo: number
}

/**
 * Saran awal setoran: lanjut satu ayat dari titik akhir setoran sebelumnya.
 * Tanpa setoran sebelumnya, mulai dari Al-Fatihah 1. Bila sudah di An-Nas 6,
 * tidak ada saran (null) dan santri memilih sendiri.
 */
export function suggestSubmission(last: VersePoint | null): SubmissionSuggestion | null {
  const start = last ? nextVerse(last.surah, last.verse) : { surah: 1, verse: 1 }
  if (!start) return null
  const surah = findSurah(start.surah)
  if (!surah) return null
  return {
    surah: start.surah,
    verseFrom: start.verse,
    surahTo: start.surah,
    verseTo: Math.min(surah.verses, start.verse + 1),
  }
}

/**
 * Mengembalikan pesan kesalahan pertama, atau null bila rentang valid.
 * Dipakai di klien untuk umpan balik cepat dan di server sebagai guard.
 */
export function validateSubmissionRange(
  surahFrom: number,
  verseFrom: number,
  surahTo: number,
  verseTo: number,
): string | null {
  const first = findSurah(surahFrom)
  if (!first) return 'Surah awal tidak dikenal.'
  const last = findSurah(surahTo)
  if (!last) return 'Surah akhir tidak dikenal.'
  if (!Number.isInteger(verseFrom) || !Number.isInteger(verseTo)) {
    return 'Ayat harus berupa angka bulat.'
  }
  if (verseFrom < 1 || verseTo < 1) return 'Nomor ayat dimulai dari 1.'
  if (verseFrom > first.verses) return `${first.name} hanya memiliki ${first.verses} ayat.`
  if (verseTo > last.verses) return `${last.name} hanya memiliki ${last.verses} ayat.`
  if (surahFrom > surahTo) return 'Surah awal tidak boleh setelah surah akhir.'
  if (surahFrom === surahTo && verseFrom > verseTo) {
    return 'Ayat awal tidak boleh melebihi ayat akhir pada surah yang sama.'
  }
  return null
}

export function formatSubmissionRange(
  surahFrom: number,
  verseFrom: number,
  surahTo: number,
  verseTo: number,
): string {
  const first = findSurah(surahFrom)
  const last = findSurah(surahTo)
  if (!first || !last) return `${surahFrom}:${verseFrom} - ${surahTo}:${verseTo}`
  if (surahFrom === surahTo) return `${first.name} ${verseFrom}-${verseTo}`
  return `${first.name} ${verseFrom} - ${last.name} ${verseTo}`
}

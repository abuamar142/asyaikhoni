import { describe, expect, it } from 'vitest'

import {
  JUZ,
  SURAH,
  findSurah,
  formatSetoranRange,
  juzFor,
  matchSurah,
  nextAyah,
  suggestSetoran,
  validateSetoranRange,
} from '../src/lib/quran'

describe('data surah', () => {
  it('memuat 114 surah berurutan', () => {
    expect(SURAH).toHaveLength(114)
    SURAH.forEach((surah, index) => {
      expect(surah.no).toBe(index + 1)
      expect(surah.ayat).toBeGreaterThan(0)
    })
  })

  it('total ayat 6236', () => {
    expect(SURAH.reduce((total, surah) => total + surah.ayat, 0)).toBe(6236)
  })

  it('mengenali surah pertama dan terakhir', () => {
    expect(findSurah(1)).toMatchObject({ nama: 'Al-Fatihah', ayat: 7 })
    expect(findSurah(114)).toMatchObject({ nama: 'An-Nas', ayat: 6 })
    expect(findSurah(115)).toBeUndefined()
  })
})

describe('matchSurah', () => {
  it('mencari nama tanpa peduli apostrof dan tanda hubung', () => {
    expect(matchSurah('baq').map((surah) => surah.no)).toEqual([2])
    expect(matchSurah('ali imran').map((surah) => surah.no)).toEqual([3])
    expect(matchSurah("ali 'imran").map((surah) => surah.no)).toEqual([3])
    expect(matchSurah('ya-sin').map((surah) => surah.no)).toEqual([36])
  })

  it('mencocokkan nomor surah secara persis', () => {
    expect(matchSurah('2').map((surah) => surah.no)).toEqual([2])
    expect(matchSurah('114').map((surah) => surah.no)).toEqual([114])
    expect(matchSurah('115')).toEqual([])
  })

  it('tidak mencari nama dengan satu huruf', () => {
    expect(matchSurah('a')).toEqual([])
  })
})

describe('data juz', () => {
  it('memuat 30 juz dengan batas yang naik', () => {
    expect(JUZ).toHaveLength(30)
    JUZ.forEach((juz, index) => {
      expect(juz.no).toBe(index + 1)
      const sebelumnya = JUZ[index - 1]
      if (!sebelumnya) return
      const naik =
        juz.surah > sebelumnya.surah ||
        (juz.surah === sebelumnya.surah && juz.ayat > sebelumnya.ayat)
      expect(naik).toBe(true)
    })
    expect(JUZ[0]).toMatchObject({ no: 1, surah: 1, ayat: 1 })
    expect(JUZ[1]).toMatchObject({ no: 2, surah: 2, ayat: 142 })
    expect(JUZ[29]).toMatchObject({ no: 30, surah: 78, ayat: 1 })
  })

  it('menentukan juz dari posisi ayat', () => {
    expect(juzFor(1, 1)?.no).toBe(1)
    expect(juzFor(2, 141)?.no).toBe(1)
    expect(juzFor(2, 142)?.no).toBe(2)
    expect(juzFor(2, 253)?.no).toBe(3)
    expect(juzFor(3, 92)?.no).toBe(3)
    expect(juzFor(3, 93)?.no).toBe(4)
    expect(juzFor(114, 6)?.no).toBe(30)
  })

  it('menolak posisi di luar mushaf', () => {
    expect(juzFor(0, 1)).toBeUndefined()
    expect(juzFor(115, 1)).toBeUndefined()
    expect(juzFor(2, 287)).toBeUndefined()
    expect(juzFor(2, 0)).toBeUndefined()
    expect(juzFor(2, 1.5)).toBeUndefined()
  })
})

describe('nextAyah', () => {
  it('maju satu ayat dalam surah yang sama', () => {
    expect(nextAyah(2, 5)).toEqual({ surah: 2, ayat: 6 })
  })

  it('pindah surah setelah ayat terakhir', () => {
    expect(nextAyah(1, 7)).toEqual({ surah: 2, ayat: 1 })
    expect(nextAyah(2, 286)).toEqual({ surah: 3, ayat: 1 })
    expect(nextAyah(114, 5)).toEqual({ surah: 114, ayat: 6 })
  })

  it('berhenti di akhir mushaf', () => {
    expect(nextAyah(114, 6)).toBeNull()
    expect(nextAyah(115, 1)).toBeNull()
    expect(nextAyah(2, 287)).toBeNull()
  })
})

describe('suggestSetoran', () => {
  it('tanpa setoran sebelumnya mulai dari Al-Fatihah 1', () => {
    expect(suggestSetoran(null)).toEqual({
      surah: 1,
      ayatDari: 1,
      surahSampai: 1,
      ayatSampai: 2,
    })
  })

  it('melanjutkan satu ayat dari akhir setoran sebelumnya', () => {
    expect(suggestSetoran({ surah: 2, ayat: 5 })).toEqual({
      surah: 2,
      ayatDari: 6,
      surahSampai: 2,
      ayatSampai: 7,
    })
  })

  it('menjepit akhir ayat bila mulai di ayat terakhir surah', () => {
    expect(suggestSetoran({ surah: 2, ayat: 285 })).toEqual({
      surah: 2,
      ayatDari: 286,
      surahSampai: 2,
      ayatSampai: 286,
    })
  })

  it('ganti surah bila setoran sebelumnya berakhir di akhir surah', () => {
    expect(suggestSetoran({ surah: 2, ayat: 286 })).toEqual({
      surah: 3,
      ayatDari: 1,
      surahSampai: 3,
      ayatSampai: 2,
    })
    expect(suggestSetoran({ surah: 1, ayat: 7 })).toEqual({
      surah: 2,
      ayatDari: 1,
      surahSampai: 2,
      ayatSampai: 2,
    })
  })

  it('tidak menyarankan apa pun setelah An-Nas 6', () => {
    expect(suggestSetoran({ surah: 114, ayat: 6 })).toBeNull()
  })
})

describe('validateSetoranRange', () => {
  it('menerima rentang dalam satu surah', () => {
    expect(validateSetoranRange(2, 5, 2, 10)).toBeNull()
    expect(validateSetoranRange(1, 1, 1, 7)).toBeNull()
  })

  it('menerima rentang yang berpindah surah', () => {
    expect(validateSetoranRange(2, 286, 3, 1)).toBeNull()
    expect(validateSetoranRange(1, 7, 2, 5)).toBeNull()
  })

  it('menerima satu ayat', () => {
    expect(validateSetoranRange(2, 5, 2, 5)).toBeNull()
  })

  it('menolak surah yang tidak ada', () => {
    expect(validateSetoranRange(0, 1, 1, 1)).toContain('Surah awal')
    expect(validateSetoranRange(1, 1, 115, 1)).toContain('Surah akhir')
  })

  it('menolak ayat di luar jumlah surah', () => {
    expect(validateSetoranRange(1, 1, 1, 8)).toContain('7 ayat')
    expect(validateSetoranRange(114, 1, 114, 7)).toContain('6 ayat')
    expect(validateSetoranRange(2, 287, 3, 1)).toContain('286 ayat')
  })

  it('menolak urutan surah terbalik', () => {
    expect(validateSetoranRange(3, 1, 2, 5)).toContain('setelah surah akhir')
  })

  it('menolak urutan ayat terbalik pada surah yang sama', () => {
    expect(validateSetoranRange(2, 10, 2, 5)).toContain('tidak boleh melebihi')
  })

  it('menolak nomor nol dan angka pecahan', () => {
    expect(validateSetoranRange(2, 0, 2, 5)).toContain('dimulai dari 1')
    expect(validateSetoranRange(2, 1, 2, 0)).toContain('dimulai dari 1')
    expect(validateSetoranRange(2, 1.5, 2, 5)).toContain('angka bulat')
  })
})

describe('formatSetoranRange', () => {
  it('meringkas rentang satu surah', () => {
    expect(formatSetoranRange(2, 5, 2, 10)).toBe('Al-Baqarah 5-10')
  })

  it('menampilkan kedua surah untuk rentang lintas surah', () => {
    expect(formatSetoranRange(2, 286, 3, 1)).toBe("Al-Baqarah 286 - Ali 'Imran 1")
  })
})

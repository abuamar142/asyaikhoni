import { describe, expect, it } from 'vitest'

import { SURAH, findSurah, validateSetoranRange } from '../src/lib/quran'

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

describe('validateSetoranRange', () => {
  it('menerima rentang yang wajar', () => {
    expect(validateSetoranRange(2, 5, 10)).toBeNull()
    expect(validateSetoranRange(1, 1, 7)).toBeNull()
  })

  it('menolak surah yang tidak ada', () => {
    expect(validateSetoranRange(0, 1, 1)).toContain('tidak dikenal')
    expect(validateSetoranRange(115, 1, 1)).toContain('tidak dikenal')
  })

  it('menolak ayat di luar jumlah surah', () => {
    expect(validateSetoranRange(1, 1, 8)).toContain('7 ayat')
    expect(validateSetoranRange(114, 1, 7)).toContain('6 ayat')
  })

  it('menolak urutan terbalik dan nomor nol', () => {
    expect(validateSetoranRange(2, 10, 5)).toContain('tidak boleh melebihi')
    expect(validateSetoranRange(2, 0, 5)).toContain('dimulai dari 1')
    expect(validateSetoranRange(2, 1, 0)).toContain('dimulai dari 1')
  })

  it('menolak angka pecahan', () => {
    expect(validateSetoranRange(2, 1.5, 5)).toContain('angka bulat')
  })
})

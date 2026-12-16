import { describe, expect, it } from 'vitest'

import {
  birthDateError,
  generateCode,
  hitWithinLimit,
} from '../src/lib/registration-validation'

const TODAY = new Date(Date.UTC(2026, 0, 15))

describe('generateCode', () => {
  it('memakai tahun berjalan dan awalan PSB', () => {
    expect(generateCode(TODAY)).toMatch(/^PSB-2026-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/)
  })

  it('tidak memakai huruf ambigu', () => {
    for (let index = 0; index < 50; index += 1) {
      const suffix = generateCode(TODAY).split('-')[2]
      expect(suffix).not.toMatch(/[01IO]/)
    }
  })

  it('menghasilkan kode berbeda antar pemanggilan', () => {
    const codes = new Set(Array.from({ length: 20 }, () => generateCode(TODAY)))
    expect(codes.size).toBeGreaterThan(1)
  })
})

describe('birthDateError', () => {
  it('mewajibkan tanggal', () => {
    expect(birthDateError('', TODAY)).toMatch(/wajib/i)
  })

  it('menolak tanggal tidak valid', () => {
    expect(birthDateError('bukan-tanggal', TODAY)).toMatch(/tidak valid/i)
  })

  it('menolak tanggal di masa depan', () => {
    expect(birthDateError('2026-02-01', TODAY)).toMatch(/masa depan/i)
  })

  it('menolak usia di bawah batas', () => {
    expect(birthDateError('2022-06-01', TODAY)).toMatch(/minimal/i)
  })

  it('menolak usia di atas batas', () => {
    expect(birthDateError('1960-01-01', TODAY)).toMatch(/maksimal/i)
  })

  it('menerima usia wajar', () => {
    expect(birthDateError('2016-01-15', TODAY)).toBeNull()
  })
})

describe('hitWithinLimit', () => {
  const WINDOW = 60_000
  const NOW = 1_700_000_000_000

  it('mengizinkan sampai kuota penuh', () => {
    let hits: number[] = []
    for (let index = 0; index < 5; index += 1) {
      const result = hitWithinLimit(hits, NOW + index, WINDOW, 5)
      expect(result.allowed).toBe(true)
      hits = result.hits
    }
    const blocked = hitWithinLimit(hits, NOW + 10, WINDOW, 5)
    expect(blocked.allowed).toBe(false)
    expect(blocked.hits).toHaveLength(5)
  })

  it('mengizinkan lagi setelah jendela lewat', () => {
    const hits = [NOW - 3_000_000, NOW - 2_000_000]
    const result = hitWithinLimit(hits, NOW, WINDOW, 1)
    expect(result.allowed).toBe(true)
    expect(result.hits).toEqual([NOW])
  })

  it('tidak menyimpan kiriman dari masa depan', () => {
    const result = hitWithinLimit([NOW + 1_000_000], NOW, WINDOW, 5)
    expect(result.hits).toEqual([NOW])
  })
})

import { describe, expect, it } from 'vitest'

import { birthDateError, generateCode } from '../src/lib/registration-validation'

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

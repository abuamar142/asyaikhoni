import { describe, expect, it } from 'vitest'

import {
  genderFromNik,
  normalizeDate,
  normalizeNik,
  normalizePhone,
} from '../src/lib/student-validation'

describe('normalizeNik', () => {
  it('membuang pemisah dan mempertahankan 16 digit', () => {
    expect(normalizeNik('351807-161095-0004')).toBe('3518071610950004')
  })

  it('mengembalikan null untuk kosong', () => {
    expect(normalizeNik('')).toBeNull()
    expect(normalizeNik(undefined)).toBeNull()
  })

  it('menolak panjang selain 16', () => {
    expect(() => normalizeNik('3518')).toThrow(/16 digit/)
  })
})

describe('normalizePhone', () => {
  it('mengubah 62 menjadi 0 dan membuang pemisah', () => {
    expect(normalizePhone('62878-6172-7868')).toBe('087861727868')
  })

  it('menolak nomor terlalu pendek', () => {
    expect(() => normalizePhone('0812')).toThrow(/9–15 digit/)
  })

  it('kosong boleh', () => {
    expect(normalizePhone('')).toBe('')
  })
})

describe('normalizeDate', () => {
  it('menerima ISO date', () => {
    expect(normalizeDate('2011-01-08')).toBe('2011-01-08')
  })

  it('menolak format lain', () => {
    expect(() => normalizeDate('08-01-2011')).toThrow(/YYYY-MM-DD/)
  })

  it('menolak tanggal mustahil', () => {
    expect(() => normalizeDate('2011-02-31')).toThrow(/tidak valid/)
  })
})

describe('genderFromNik', () => {
  it('laki-laki bila tanggal < 40', () => {
    expect(genderFromNik('3518071610950004')).toBe('M')
  })

  it('perempuan bila tanggal > 40', () => {
    expect(genderFromNik('3518076311200001')).toBe('F')
  })

  it('null tanpa NIK valid', () => {
    expect(genderFromNik(null)).toBeNull()
  })
})
import { describe, expect, it } from 'vitest'

import { uniqueViolation } from '../src/server/db-errors.server'

describe('uniqueViolation', () => {
  it('menemukan 23505 di cause bersarang', () => {
    const error = {
      message: 'Failed query',
      cause: { code: '23505', constraint_name: 'students_nik_unique' },
    }
    expect(uniqueViolation(error)).toBe('students_nik_unique')
  })

  it('mengembalikan string kosong bila nama constraint tidak ada', () => {
    expect(uniqueViolation({ cause: { code: '23505' } })).toBe('')
  })

  it('mengabaikan error selain pelanggaran unik', () => {
    expect(uniqueViolation({ code: '23503' })).toBeNull()
    expect(uniqueViolation(null)).toBeNull()
    expect(uniqueViolation(new Error('lain'))).toBeNull()
  })

  it('menelusuri beberapa lapis cause', () => {
    const error = { cause: { cause: { cause: { code: '23505', constraint: 'code' } } } }
    expect(uniqueViolation(error)).toBe('code')
  })
})

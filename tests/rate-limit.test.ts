import { describe, expect, it } from 'vitest'

import { clientIpFrom, takeRateLimit } from '../src/lib/rate-limit'

describe('clientIpFrom', () => {
  it('mengabaikan x-forwarded-for palsu dan memakai x-real-ip', () => {
    const headers = new Headers({
      'x-forwarded-for': '203.0.113.9',
      'x-real-ip': '198.51.100.7',
    })
    expect(clientIpFrom(headers)).toBe('198.51.100.7')
  })

  it('mengembalikan local bila x-real-ip tidak ada', () => {
    expect(clientIpFrom(new Headers({ 'x-forwarded-for': '203.0.113.9' }))).toBe('local')
    expect(clientIpFrom(new Headers())).toBe('local')
  })
})

describe('takeRateLimit', () => {
  const WINDOW = 60_000
  const NOW = 1_700_000_000_000

  it('mengizinkan sampai batas lalu memblokir dalam jendela', () => {
    const store = new Map<string, number[]>()
    for (let index = 0; index < 3; index += 1) {
      expect(takeRateLimit(store, '1.2.3.4', WINDOW, 3, NOW + index)).toBe(true)
    }
    expect(takeRateLimit(store, '1.2.3.4', WINDOW, 3, NOW + 10)).toBe(false)
  })

  it('mengizinkan lagi setelah jendela lewat', () => {
    const store = new Map<string, number[]>()
    expect(takeRateLimit(store, '1.2.3.4', WINDOW, 1, NOW)).toBe(true)
    expect(takeRateLimit(store, '1.2.3.4', WINDOW, 1, NOW + WINDOW)).toBe(true)
  })

  it('tidak menghitung kiriman bercap waktu masa depan', () => {
    const store = new Map([['1.2.3.4', [NOW + 1_000_000]]])
    expect(takeRateLimit(store, '1.2.3.4', WINDOW, 1, NOW)).toBe(true)
    expect(store.get('1.2.3.4')).toEqual([NOW])
  })

  it('memisahkan kuota antar kunci', () => {
    const store = new Map<string, number[]>()
    expect(takeRateLimit(store, 'a', WINDOW, 1, NOW)).toBe(true)
    expect(takeRateLimit(store, 'b', WINDOW, 1, NOW)).toBe(true)
    expect(takeRateLimit(store, 'a', WINDOW, 1, NOW + 1)).toBe(false)
  })
})

import { useEffect } from 'react'

import { useToast } from '@/components/providers'

/**
 * Mendaftarkan service worker di produksi. Dev dilewati: cache akan
 * menyembunyikan perubahan kode.
 */
export function PwaRegister() {
  const { push } = useToast()

  useEffect(() => {
    if (!import.meta.env.PROD) return
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return

    let cancelled = false

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        if (cancelled) return
        let announced = false
        const announce = () => {
          if (announced) return
          announced = true
          push('Versi baru tersedia.', 'info', {
            label: 'Muat ulang',
            onClick: () => window.location.reload(),
          })
        }
        if (registration.waiting && navigator.serviceWorker.controller) announce()
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing
          installing?.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) announce()
          })
        })
      })
      .catch(() => {
        // Offline support is best effort; the app still works without it.
      })

    return () => {
      cancelled = true
    }
  }, [push])

  return null
}
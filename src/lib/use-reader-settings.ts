import { useCallback, useEffect, useState } from 'react'

const LATIN_KEY = 'amalan-show-latin'
const FONT_KEY = 'amalan-font-size'

function clamp(value: number): number {
  return Math.min(36, Math.max(14, Math.round(value)))
}

export function useReaderSettings() {
  const [showLatin, setShowLatin] = useState(true)
  const [fontSize, setFontSize] = useState(24)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const latin = localStorage.getItem(LATIN_KEY)
      if (latin !== null) setShowLatin(JSON.parse(latin) === true)
      const size = Number(localStorage.getItem(FONT_KEY))
      if (Number.isFinite(size) && size > 0) setFontSize(clamp(size))
    } catch {
      // localStorage bisa diblokir; pengaturan default tetap dipakai.
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    try {
      localStorage.setItem(LATIN_KEY, JSON.stringify(showLatin))
      localStorage.setItem(FONT_KEY, String(fontSize))
    } catch {
      // abaikan
    }
  }, [showLatin, fontSize, ready])

  const toggleLatin = useCallback(() => setShowLatin((value) => !value), [])
  const increase = useCallback(() => setFontSize((value) => clamp(value + 1)), [])
  const decrease = useCallback(() => setFontSize((value) => clamp(value - 1)), [])
  const reset = useCallback(() => setFontSize(24), [])

  return { showLatin, toggleLatin, fontSize, increase, decrease, reset }
}
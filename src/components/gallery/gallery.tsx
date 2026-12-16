import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { createPortal } from 'react-dom'

import { GALLERY_CATEGORY_LABELS, fallbackGallery, gallerySrcSet } from '@/lib/gallery'
import type { GalleryPhoto } from '@/lib/types'
import { cn } from '@/lib/utils'

export function GalleryImage({
  photo,
  sizes,
  className,
  loading = 'lazy',
  fetchPriority,
}: {
  photo: GalleryPhoto
  sizes: string
  className?: string
  loading?: 'eager' | 'lazy'
  fetchPriority?: 'high' | 'low' | 'auto'
}) {
  const fallback = fallbackGallery(photo)
  if (!fallback) return null
  return (
    <picture>
      <source type="image/avif" srcSet={gallerySrcSet(photo.variants, 'avif')} sizes={sizes} />
      <img
        src={fallback.webp}
        srcSet={gallerySrcSet(photo.variants, 'webp')}
        sizes={sizes}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        loading={loading}
        decoding="async"
        fetchPriority={fetchPriority}
        className={className}
      />
    </picture>
  )
}

export function GalleryCollection({
  photos,
  layout = 'full',
}: {
  photos: readonly GalleryPhoto[]
  layout?: 'teaser' | 'full'
}) {
  const [active, setActive] = useState<number | null>(null)
  const sizes =
    layout === 'teaser'
      ? '(min-width: 1280px) 610px, (min-width: 640px) 50vw, 100vw'
      : '(min-width: 1280px) 410px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'

  return (
    <>
      <div className={cn('gap-4', layout === 'teaser' ? 'columns-1 sm:columns-2' : 'columns-1 sm:columns-2 lg:columns-3')}>
        {photos.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setActive(index)}
            aria-label={`Lihat foto: ${photo.caption}`}
            className="group mb-4 block w-full break-inside-avoid overflow-hidden rounded-2xl border border-line bg-white text-left shadow-sm transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-emerald-600/30 focus-visible:ring-offset-2"
          >
            <span className="block overflow-hidden bg-stone-100">
              <GalleryImage
                photo={photo}
                sizes={sizes}
                className="block h-auto w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            </span>
            <span className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="text-[13px] font-semibold text-stone-800">{photo.caption}</span>
              <span className="text-[10px] font-semibold tracking-[0.16em] text-emerald-700 uppercase">
                {GALLERY_CATEGORY_LABELS[photo.category]}
              </span>
            </span>
          </button>
        ))}
      </div>
      {active !== null ? (
        <GalleryLightbox
          photos={photos}
          index={active}
          onClose={() => setActive(null)}
          onStep={(step) => setActive((current) => (current === null ? current : (current + step + photos.length) % photos.length))}
        />
      ) : null}
    </>
  )
}

function GalleryLightbox({
  photos,
  index,
  onClose,
  onStep,
}: {
  photos: readonly GalleryPhoto[]
  index: number
  onClose: () => void
  onStep: (step: number) => void
}) {
  const photo = photos[index]
  const closeRef = useRef<HTMLButtonElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)

  // Efek ini hanya berjalan saat lightbox dipasang/dilepas. Jangan masukkan
  // index atau callback ke dependensinya: fokus tombol tutup tidak boleh
  // berpindah setiap pengguna menekan panah berikutnya.
  useEffect(() => {
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      if (previousFocus.current?.isConnected) previousFocus.current.focus()
    }
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      else if (event.key === 'ArrowLeft') onStep(-1)
      else if (event.key === 'ArrowRight') onStep(1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose, onStep])

  function trapFocus(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Tab') return
    const focusables = event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled])')
    if (focusables.length === 0) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (!first || !last) return
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  if (!photo) return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Galeri: ${photo.caption}`}
      tabIndex={-1}
      className="fixed inset-0 z-[90] flex flex-col bg-stone-950/95 text-white backdrop-blur-sm outline-none"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      onKeyDown={trapFocus}
    >
      <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <p className="text-xs font-semibold tracking-[0.18em] text-white/70 uppercase">
          {GALLERY_CATEGORY_LABELS[photo.category]} · {index + 1} / {photos.length}
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Tutup galeri"
          className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-16"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose()
        }}
      >
        <GalleryImage
          photo={photo}
          sizes="96vw"
          loading="eager"
          className="max-h-[72dvh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
        />
        {photos.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => onStep(-1)}
              aria-label="Foto sebelumnya"
              className="absolute top-1/2 left-2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-stone-950/70 text-white transition-colors hover:bg-stone-900 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none sm:left-5 sm:h-11 sm:w-11"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onStep(1)}
              aria-label="Foto berikutnya"
              className="absolute top-1/2 right-2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-stone-950/70 text-white transition-colors hover:bg-stone-900 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none sm:right-5 sm:h-11 sm:w-11"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        ) : null}
      </div>

      <div aria-live="polite" className="px-4 py-4 text-center sm:px-6 sm:py-5">
        <p className="font-serif text-lg font-medium">{photo.caption}</p>
        <p className="mt-1 text-xs text-white/60">
          Dokumentasi {GALLERY_CATEGORY_LABELS[photo.category].toLowerCase()} PPTQ Asy-Syaikhoni
        </p>
      </div>
    </div>,
    document.body,
  )
}

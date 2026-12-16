import { createFileRoute } from '@tanstack/react-router'
import { Image as ImageIcon, Play } from 'lucide-react'

import { GalleryCollection } from '@/components/gallery/gallery'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { EmptyState } from '@/components/ui'
import { profile } from '@/data/profile'
import { listPublicGalleries } from '@/server/gallery'

export const Route = createFileRoute('/galeri')({
  loader: async () => ({ photos: await listPublicGalleries() }),
  head: () => ({
    meta: [
      { title: 'Galeri · PPTQ Asy-Syaikhoni' },
      {
        name: 'description',
        content:
          'Galeri foto kegiatan, fasilitas, dan suasana kehidupan santri di PPTQ Asy-Syaikhoni, Nganjuk, Jawa Timur.',
      },
      { property: 'og:title', content: 'Galeri PPTQ Asy-Syaikhoni' },
      {
        property: 'og:description',
        content: 'Potret kehidupan pondok: kegiatan santri, fasilitas, dan suasana belajar di PPTQ Asy-Syaikhoni.',
      },
      { property: 'og:url', content: 'https://asyaikhoni.abuamar.online/galeri' },
    ],
    links: [{ rel: 'canonical', href: 'https://asyaikhoni.abuamar.online/galeri' }],
  }),
  component: GalleryPage,
})

function GalleryPage() {
  const { photos } = Route.useLoaderData()

  return (
    <div className="min-h-dvh bg-paper">
      <SiteHeader />
      <main>
        <section className="border-b border-line bg-gradient-to-br from-emerald-50 via-paper to-amber-50">
          <div className="mx-auto max-w-[1280px] px-5 py-14 sm:px-6 sm:py-20">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-800 uppercase">Galeri</p>
            <h1 className="mt-4 max-w-3xl font-serif text-4xl leading-[1.1] font-semibold tracking-[-0.03em] text-ink sm:text-5xl">
              Potret <em className="font-light text-emerald-800 italic">kehidupan</em> pondok
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base">
              Suasana belajar, ibadah, dan kebersamaan santri di PPTQ Asy-Syaikhoni, Nganjuk.
            </p>
            <p className="mt-3 text-xs font-medium text-stone-500">{photos.length} foto · dokumentasi pondok</p>
          </div>
        </section>

        <section className="bg-white">
          <div className="mx-auto max-w-[1280px] px-5 py-14 sm:px-6 lg:py-20">
            {photos.length === 0 ? (
              <EmptyState
                icon={<ImageIcon className="h-5 w-5" aria-hidden="true" />}
                title="Belum ada foto"
                description="Pengurus pondok belum menambahkan foto ke galeri."
              />
            ) : (
              <GalleryCollection photos={photos} />
            )}

            <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-paper px-5 py-5 sm:flex-row sm:items-center sm:px-6">
              <div>
                <p className="text-sm font-semibold text-stone-800">Ingin melihat lebih banyak?</p>
                <p className="mt-0.5 text-xs leading-relaxed text-stone-500">
                  Video profil dan dokumentasi kegiatan tersedia di kanal resmi pondok.
                </p>
              </div>
              <a
                href={profile.social.youtube}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-emerald-200 bg-white px-4 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Buka YouTube
              </a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

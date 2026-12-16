import { createFileRoute } from '@tanstack/react-router'

import {
  AboutSection,
  ContactSection,
  FacilitiesSection,
  GalleryTeaser,
  Hero,
  HistoryTeaser,
  ProgramsSection,
  TestimonialsSection,
} from '@/components/landing'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { profile } from '@/data/profile'
import type { GalleryPhoto } from '@/lib/types'
import { listPublicGalleries } from '@/server/gallery'

export const Route = createFileRoute('/')({
  loader: async () => ({ photos: await listPublicGalleries() }),
  head: () => ({
    meta: [
      { title: `${profile.shortName} | Pondok Pesantren Tahfidzul Qur'an` },
      { name: 'description', content: profile.description },
      { property: 'og:title', content: profile.shortName },
      { property: 'og:description', content: profile.tagline },
      { property: 'og:url', content: 'https://asyaikhoni.abuamar.online/' },
    ],
    links: [{ rel: 'canonical', href: 'https://asyaikhoni.abuamar.online/' }],
  }),
  component: HomePage,
})

function HomePage() {
  const { photos } = Route.useLoaderData()
  const hero = photos.find((photo) => photo.id === 'gedung-pondok') ?? photos[0]
  const about = ['karpet-mushola', 'mushaf-saku']
    .map((id) => photos.find((photo) => photo.id === id))
    .filter((photo): photo is GalleryPhoto => Boolean(photo))
  const teaser = photos.filter((photo) => photo.showOnHome)

  return (
    <div className="min-h-dvh bg-paper">
      <SiteHeader />
      <main>
        <Hero photo={hero} />
        <AboutSection photos={about} />
        <ProgramsSection />
        <FacilitiesSection />
        <GalleryTeaser photos={teaser} total={photos.length} />
        <HistoryTeaser />
        <TestimonialsSection />
        <ContactSection />
      </main>
      <SiteFooter />
    </div>
  )
}

import { createFileRoute } from '@tanstack/react-router'

import {
  AboutSection,
  ContactSection,
  FacilitiesSection,
  GalleryTeaser,
  Hero,
  ProgramsSection,
  SejarahTeaser,
  TestimonialsSection,
} from '@/components/landing'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { pondok } from '@/data/pondok'

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: `${pondok.shortName} | Pondok Pesantren Tahfidzul Qur'an` },
      { name: 'description', content: pondok.description },
      { property: 'og:title', content: pondok.shortName },
      { property: 'og:description', content: pondok.tagline },
      { property: 'og:url', content: 'https://asyaikhoni.abuamar.online/' },
    ],
    links: [
      { rel: 'canonical', href: 'https://asyaikhoni.abuamar.online/' },
      {
        rel: 'preload',
        as: 'image',
        type: 'image/avif',
        href: '/galeri/gedung-pondok-1024.avif',
        imageSrcSet:
          '/galeri/gedung-pondok-640.avif 640w, /galeri/gedung-pondok-1024.avif 1024w, /galeri/gedung-pondok-1600.avif 1600w',
        imageSizes: '(min-width: 1280px) 540px, (min-width: 1024px) 42vw, (min-width: 640px) 76vw, 92vw',
      },
    ],
  }),
  component: HomePage,
})

function HomePage() {
  return (
    <div className="min-h-dvh bg-paper">
      <SiteHeader />
      <main>
        <Hero />
        <AboutSection />
        <ProgramsSection />
        <FacilitiesSection />
        <GalleryTeaser />
        <SejarahTeaser />
        <TestimonialsSection />
        <ContactSection />
      </main>
      <SiteFooter />
    </div>
  )
}
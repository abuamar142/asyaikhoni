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
import type { GaleriFoto } from '@/lib/types'
import { listGaleriPublik } from '@/server/galeri'

export const Route = createFileRoute('/')({
  loader: async () => ({ fotos: await listGaleriPublik() }),
  head: () => ({
    meta: [
      { title: `${pondok.shortName} | Pondok Pesantren Tahfidzul Qur'an` },
      { name: 'description', content: pondok.description },
      { property: 'og:title', content: pondok.shortName },
      { property: 'og:description', content: pondok.tagline },
      { property: 'og:url', content: 'https://asyaikhoni.abuamar.online/' },
    ],
    links: [{ rel: 'canonical', href: 'https://asyaikhoni.abuamar.online/' }],
  }),
  component: HomePage,
})

function HomePage() {
  const { fotos } = Route.useLoaderData()
  const hero = fotos.find((foto) => foto.id === 'gedung-pondok') ?? fotos[0]
  const about = ['karpet-mushola', 'mushaf-saku']
    .map((id) => fotos.find((foto) => foto.id === id))
    .filter((foto): foto is GaleriFoto => Boolean(foto))
  const teaser = fotos.filter((foto) => foto.tampilBeranda)

  return (
    <div className="min-h-dvh bg-paper">
      <SiteHeader />
      <main>
        <Hero foto={hero} />
        <AboutSection fotos={about} />
        <ProgramsSection />
        <FacilitiesSection />
        <GalleryTeaser fotos={teaser} total={fotos.length} />
        <SejarahTeaser />
        <TestimonialsSection />
        <ContactSection />
      </main>
      <SiteFooter />
    </div>
  )
}

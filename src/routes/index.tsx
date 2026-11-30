import { createFileRoute } from '@tanstack/react-router'

import {
  AboutSection,
  ContactSection,
  FacilitiesSection,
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
    links: [{ rel: 'canonical', href: 'https://asyaikhoni.abuamar.online/' }],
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
        <SejarahTeaser />
        <TestimonialsSection />
        <ContactSection />
      </main>
      <SiteFooter />
    </div>
  )
}
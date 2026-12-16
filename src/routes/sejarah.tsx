import { createFileRoute } from '@tanstack/react-router'
import { GraduationCap, Quote } from 'lucide-react'

import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { history } from '@/data/history'

export const Route = createFileRoute('/sejarah')({
  head: () => ({
    meta: [
      { title: 'Sejarah · PPTQ Asy-Syaikhoni' },
      {
        name: 'description',
        content:
          'Sejarah dan perjalanan PPTQ Asy-Syaikhoni dari tahun 2008 hingga sekarang, visi misi, dan para pendiri pesantren.',
      },
      { property: 'og:title', content: 'Sejarah PPTQ Asy-Syaikhoni' },
      { property: 'og:url', content: 'https://asyaikhoni.abuamar.online/sejarah' },
    ],
    links: [{ rel: 'canonical', href: 'https://asyaikhoni.abuamar.online/sejarah' }],
  }),
  component: HistoryPage,
})

function HistoryPage() {
  return (
    <div className="min-h-dvh bg-paper">
      <SiteHeader />
      <main>
        <section className="border-b border-line bg-gradient-to-br from-emerald-50 via-paper to-amber-50">
          <div className="mx-auto max-w-[1280px] px-5 py-14 sm:px-6 sm:py-20">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-800 uppercase">Tentang kami</p>
            <h1 className="mt-4 max-w-3xl font-serif text-4xl leading-[1.1] font-semibold tracking-[-0.03em] text-ink sm:text-5xl">
              Sejarah <em className="font-light text-emerald-800 italic">PPTQ Asy-Syaikhoni</em>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base">
              Perjalanan pondok dari asrama pertama pada 2008 sampai era digital, dijaga dengan visi
              yang sama: mencetak generasi Qur&apos;ani yang berakhlak mulia.
            </p>
          </div>
        </section>

        <section className="border-b border-line bg-white">
          <div className="mx-auto max-w-[1280px] px-5 py-14 sm:px-6 lg:py-20">
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-800 uppercase">Visi</p>
                <blockquote className="mt-3 rounded-2xl border border-line bg-paper p-6">
                  <Quote className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                  <p className="mt-3 font-serif text-xl leading-relaxed text-stone-800">{history.vision}</p>
                </blockquote>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-800 uppercase">Misi</p>
                <ol className="mt-3 space-y-3">
                  {history.mission.map((item, index) => (
                    <li key={item} className="flex gap-3 rounded-xl border border-line bg-white p-4">
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-[11px] font-bold text-white">
                        {index + 1}
                      </span>
                      <p className="text-sm leading-relaxed text-stone-600">{item}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-paper">
          <div className="mx-auto max-w-[1280px] px-5 py-14 sm:px-6 lg:py-20">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-800 uppercase">Timeline</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
              Tonggak <em className="font-light text-emerald-800 italic">perjalanan</em>
            </h2>
            <ol className="mt-10 space-y-6 border-l border-emerald-200 pl-6 sm:pl-8">
              {history.timeline.map((item) => (
                <li key={item.id} className="relative">
                  <span className="absolute top-1.5 -left-[31px] h-3 w-3 rounded-full border-2 border-paper bg-emerald-700 sm:-left-[39px]" />
                  <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                        {item.year}
                      </span>
                      <h3 className="text-sm font-semibold text-stone-900">{item.title}</h3>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-stone-600">{item.description}</p>
                    <ul className="mt-3 space-y-1.5">
                      {item.highlights.map((highlight) => (
                        <li key={highlight} className="flex gap-2 text-xs text-stone-500">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-600" />
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-t border-line bg-white">
          <div className="mx-auto max-w-[1280px] px-5 py-14 sm:px-6 lg:py-20">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-800 uppercase">Pendiri & pengasuh</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
              Yang merawat <em className="font-light text-emerald-800 italic">amanah</em>
            </h2>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {history.founders.map((item) => (
                <article key={item.id} className="rounded-2xl border border-line bg-paper p-5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-700 text-white">
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-sm font-semibold text-stone-900">{item.name}</h3>
                  <p className="text-[11px] font-medium text-emerald-800">{item.role}</p>
                  <p className="mt-2 text-xs leading-relaxed text-stone-500">{item.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
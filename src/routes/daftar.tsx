import { createFileRoute } from '@tanstack/react-router'
import { MessageCircle, Phone } from 'lucide-react'

import { RegistrationForm } from '@/components/registration/registration-form'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { profile } from '@/data/profile'

const STEPS = [
  'Isi form dengan data calon santri sesuai akta atau kartu keluarga.',
  'Simpan kode pendaftaran yang muncul setelah form terkirim.',
  'Hubungi pengurus lewat WhatsApp dan sebutkan kode tersebut.',
  'Pengurus memverifikasi dokumen, lalu data resmi masuk sebagai santri.',
]

export const Route = createFileRoute('/daftar')({
  head: () => ({
    meta: [
      { title: 'Pendaftaran Santri Baru · PPTQ Asy-Syaikhoni' },
      {
        name: 'description',
        content:
          'Form pendaftaran santri baru PPTQ Asy-Syaikhoni Nganjuk. Isi data calon santri, simpan kode pendaftaran, lalu hubungi pengurus untuk verifikasi.',
      },
      { property: 'og:title', content: 'Pendaftaran Santri Baru · PPTQ Asy-Syaikhoni' },
      { property: 'og:url', content: 'https://asyaikhoni.abuamar.online/daftar' },
      { property: 'og:type', content: 'website' },
    ],
    links: [{ rel: 'canonical', href: 'https://asyaikhoni.abuamar.online/daftar' }],
  }),
  component: RegistrationPage,
})

function RegistrationPage() {
  return (
    <div className="min-h-dvh bg-paper">
      <SiteHeader />
      <main>
        <section className="border-b border-line bg-gradient-to-br from-emerald-50 via-paper to-amber-50">
          <div className="mx-auto max-w-[1080px] px-5 py-12 sm:px-6 sm:py-16">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-800 uppercase">
              Pendaftaran santri baru
            </p>
            <h1 className="mt-4 max-w-2xl font-serif text-4xl leading-[1.1] font-semibold tracking-[-0.03em] text-ink sm:text-5xl">
              Mulai langkah <em className="font-light text-emerald-800 italic">mondok</em> di{' '}
              <span className="whitespace-nowrap">Asy-Syaikhoni</span>.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base">
              Isi data calon santri di bawah ini. Setelah terkirim, kamu akan menerima kode
              pendaftaran untuk dibawa saat menghubungi pengurus.
            </p>
          </div>
        </section>

        <section className="bg-paper">
          <div className="mx-auto grid max-w-[1080px] gap-6 px-5 py-10 sm:px-6 lg:grid-cols-[1.6fr_1fr] lg:py-14">
            <RegistrationForm />

            <aside className="space-y-4">
              <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <h2 className="font-serif text-xl font-semibold tracking-[-0.01em] text-ink">
                  Alur pendaftaran
                </h2>
                <ol className="mt-4 space-y-3">
                  {STEPS.map((step, index) => (
                    <li key={step} className="flex gap-3">
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-[11px] font-bold text-white">
                        {index + 1}
                      </span>
                      <p className="text-xs leading-relaxed text-stone-600">{step}</p>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <h2 className="font-serif text-xl font-semibold tracking-[-0.01em] text-ink">
                  Butuh bantuan?
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-stone-600">
                  Pengurus siap membantu bila ada isian yang belum jelas. Hubungi pada jam kerja
                  pondok.
                </p>
                <div className="mt-4 space-y-2">
                  <a
                    href={profile.social.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-10 items-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    WhatsApp pengurus
                  </a>
                  <a
                    href={`tel:${profile.contact.phone.replace(/\D/g, '')}`}
                    className="flex h-10 items-center gap-2 rounded-lg border border-line px-4 text-sm font-semibold text-stone-700 transition-colors hover:border-emerald-200 hover:bg-emerald-50"
                  >
                    <Phone className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    {profile.contact.phone}
                  </a>
                </div>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
                <p className="text-[11px] font-semibold tracking-[0.16em] text-amber-800 uppercase">
                  Catatan
                </p>
                <p className="mt-2 text-xs leading-relaxed text-stone-600">
                  Form ini bukan pengganti verifikasi dokumen. Keputusan penerimaan tetap melalui
                  wawancara dan pemeriksaan berkas oleh pengurus.
                </p>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

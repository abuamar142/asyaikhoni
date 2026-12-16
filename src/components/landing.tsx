import { Link } from '@tanstack/react-router'
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  GraduationCap,
  Heart,
  Home,
  Landmark,
  Library,
  MapPin,
  MoonStar,
  Sparkles,
  Star,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import type { ComponentType } from 'react'

import { GalleryImage, GalleryCollection } from '@/components/gallery/gallery'
import { profile } from '@/data/profile'
import type { GalleryPhoto } from '@/lib/types'

type IconProps = { className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }

const PROGRAM_ICONS: Record<string, ComponentType<IconProps>> = {
  'book-open': BookOpen,
  'academic-cap': GraduationCap,
  heart: Heart,
  users: Users,
}

const FACILITY_ICONS: Record<string, ComponentType<IconProps>> = {
  home: Home,
  mosque: Landmark,
  library: Library,
  book: BookOpen,
  sports: MoonStar,
  restaurant: UtensilsCrossed,
}

export function Hero({ photo }: { photo?: GalleryPhoto }) {
  return (
    <section id="home" className="relative overflow-hidden bg-gradient-to-br from-emerald-50 via-paper to-amber-50">
      <div aria-hidden="true" className="paper-texture pointer-events-none absolute inset-0 opacity-[0.05]" />
      <div
        className={`relative mx-auto grid max-w-[1280px] items-center gap-12 px-5 py-16 sm:px-6 sm:py-24 ${photo ? 'lg:grid-cols-[1.1fr_0.9fr]' : ''}`}
      >
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-3 py-1 text-[11px] font-semibold tracking-[0.16em] text-emerald-800 uppercase">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Nganjuk · Jawa Timur
          </p>
          <h1 className="mt-5 font-serif text-4xl leading-[1.08] font-semibold tracking-[-0.03em] text-ink sm:text-5xl lg:text-6xl">
            Mencetak generasi <em className="font-light text-emerald-800 italic">Qur&apos;ani</em> yang berakhlak mulia.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-600">{profile.description}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/daftar"
              className="inline-flex h-11 items-center rounded-lg bg-emerald-700 px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800"
            >
              Daftar Santri Baru
            </Link>
            <Link
              to="/amalan"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-line bg-white px-6 text-sm font-semibold text-stone-700 shadow-sm transition-colors hover:border-emerald-200 hover:bg-emerald-50"
            >
              <BookOpen className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Buka Khazanah Amalan
            </Link>
          </div>
          <dl className="mt-10 grid max-w-lg grid-cols-2 gap-4 sm:grid-cols-4">
            {profile.stats.map((stat) => (
              <div key={stat.id}>
                <dt className="text-[11px] font-medium tracking-wide text-stone-500 uppercase">{stat.label}</dt>
                <dd className="font-serif text-2xl font-semibold text-emerald-900">{stat.number}</dd>
              </div>
            ))}
          </dl>
        </div>

        {photo ? (
          <figure className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div aria-hidden="true" className="absolute -inset-4 rounded-[2rem] border border-emerald-100/70" />
            <div className="relative overflow-hidden rounded-2xl border border-line bg-white shadow-xl">
              <GalleryImage
                photo={photo}
                sizes="(min-width: 1280px) 540px, (min-width: 1024px) 42vw, (min-width: 640px) 76vw, 92vw"
                loading="eager"
                fetchPriority="high"
                className="aspect-[4/3] w-full object-cover"
              />
              <figcaption className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-stone-600">
                <span className="font-medium text-stone-800">{photo.caption}</span>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] text-emerald-700">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  Nganjuk
                </span>
              </figcaption>
            </div>
          </figure>
        ) : null}
      </div>
    </section>
  )
}

export function AboutSection({ photos }: { photos: GalleryPhoto[] }) {
  return (
    <section id="about" className="border-y border-line bg-white">
      <div className="mx-auto grid max-w-[1280px] gap-12 px-5 py-16 sm:px-6 lg:grid-cols-2 lg:py-20">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-800 uppercase">Tentang pondok</p>
          <h2 className="mt-3 font-serif text-3xl leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
            Lingkungan yang tenang untuk <em className="font-light text-emerald-800 italic">menghafal</em> dan bertumbuh.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-stone-600">
            {profile.name} memadukan program tahfidz, kajian ilmu agama, dan pembinaan akhlak dalam keseharian
            asrama. Santri dibimbing ustadz dan ustadzah dengan target hafalan yang terukur.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-stone-600">
            Kami percaya hafalan terbaik tumbuh di lingkungan yang bersih, aman, dan saling menjaga.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/sejarah"
              className="inline-flex h-10 items-center rounded-lg border border-line bg-white px-4 text-sm font-semibold text-stone-700 hover:border-emerald-200 hover:bg-emerald-50"
            >
              Baca sejarah lengkap
            </Link>
            <a
              href={profile.contact.maps}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Lihat lokasi
            </a>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {photos.map((photo) => (
            <figure key={photo.id} className="overflow-hidden rounded-2xl border border-line bg-paper shadow-sm">
              <GalleryImage
                photo={photo}
                sizes="(min-width: 1280px) 300px, (min-width: 1024px) 24vw, (min-width: 640px) 45vw, 92vw"
                className="aspect-[4/3] w-full object-cover"
              />
              <figcaption className="px-4 py-2.5 text-[11px] font-medium text-stone-500">{photo.caption}</figcaption>
            </figure>
          ))}
          <blockquote className="rounded-2xl border border-line bg-paper p-5 sm:col-span-2">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-emerald-700 uppercase">Falsafah pondok</p>
            <p aria-hidden="true" className="arabic mt-3 text-2xl leading-[1.9] text-ink">
              خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ
            </p>
            <p className="mt-2 text-xs leading-relaxed text-stone-600">
              &ldquo;Sebaik-baik kalian adalah yang mempelajari Al-Qur&apos;an dan mengajarkannya.&rdquo;
            </p>
            <footer className="mt-4 flex items-center gap-3 border-t border-line pt-3">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <p className="text-[11px] font-semibold text-stone-700">Tahfidz · Adab · Ilmu · Sejak 2008</p>
            </footer>
          </blockquote>
        </div>
      </div>
    </section>
  )
}

export function ProgramsSection() {
  return (
    <section className="bg-paper">
      <div className="mx-auto max-w-[1280px] px-5 py-16 sm:px-6 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-800 uppercase">Program</p>
          <h2 className="mt-3 font-serif text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
            Empat pilar <em className="font-light text-emerald-800 italic">pendidikan</em>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-stone-600">
            Kurikulum disusun agar santri kuat dalam hafalan, ilmu, adab, dan kegiatan penunjang.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {profile.programs.map((program) => {
            const Icon = PROGRAM_ICONS[program.icon] ?? BookOpen
            return (
              <article key={program.id} className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-sm font-semibold text-stone-900">{program.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-500">{program.description}</p>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {program.features.map((feature) => (
                    <li key={feature} className="rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-medium text-stone-600">
                      {feature}
                    </li>
                  ))}
                </ul>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function FacilitiesSection() {
  return (
    <section className="border-y border-line bg-white">
      <div className="mx-auto max-w-[1280px] px-5 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-800 uppercase">Fasilitas</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
              Pendukung <em className="font-light text-emerald-800 italic">keseharian</em> santri
            </h2>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-stone-500">
            Fasilitas dasar yang dirawat bersama, agar fokus santri tetap pada hafalan dan adab.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {profile.facilities.map((facility) => {
            const Icon = FACILITY_ICONS[facility.icon] ?? Home
            return (
              <div key={facility.id} className="flex gap-4 rounded-2xl border border-line bg-paper p-5">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-stone-900">{facility.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-500">{facility.description}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function GalleryTeaser({ photos, total }: { photos: GalleryPhoto[]; total: number }) {
  if (photos.length === 0) return null
  return (
    <section id="galeri" className="bg-paper">
      <div className="mx-auto max-w-[1280px] px-5 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-800 uppercase">Galeri</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
              Kehidupan <em className="font-light text-emerald-800 italic">di pondok</em>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-600">
              Suasana belajar, ibadah, dan kebersamaan santri di PPTQ Asy-Syaikhoni.
            </p>
          </div>
          <Link
            to="/galeri"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-stone-700 shadow-sm transition-colors hover:border-emerald-200 hover:bg-emerald-50"
          >
            Lihat semua {total} foto
            <ArrowRight className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-10">
          <GalleryCollection photos={photos} layout="teaser" />
        </div>
      </div>
    </section>
  )
}

export function HistoryTeaser() {
  return (
    <section className="bg-emerald-900 text-white">
      <div className="mx-auto grid max-w-[1280px] items-center gap-8 px-5 py-14 sm:px-6 lg:grid-cols-[1fr_auto]">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-300 uppercase">Sejak 2008</p>
          <h2 className="mt-3 font-serif text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
            Perjalanan <em className="font-light text-amber-300 italic">khidmah</em> yang terus tumbuh.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-emerald-100/80">
            Dari asrama pertama hingga program digital, setiap tahap dijaga dengan visi yang sama:
            mencetak generasi Qur&apos;ani.
          </p>
        </div>
        <Link
          to="/sejarah"
          className="inline-flex h-11 items-center justify-center rounded-lg bg-amber-300 px-6 text-sm font-semibold text-emerald-950 transition-colors hover:bg-amber-200"
        >
          Lihat timeline
        </Link>
      </div>
    </section>
  )
}

export function TestimonialsSection() {
  return (
    <section id="testimonials" className="bg-paper">
      <div className="mx-auto max-w-[1280px] px-5 py-16 sm:px-6 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-800 uppercase">Testimoni</p>
          <h2 className="mt-3 font-serif text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
            Kata mereka yang <em className="font-light text-emerald-800 italic">berkunjung</em>
          </h2>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {profile.testimonials.map((item) => (
            <figure key={item.id} className="flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-sm">
              <div className="flex gap-0.5 text-amber-500" aria-label={`${item.rating} dari 5`}>
                {Array.from({ length: item.rating }).map((_, index) => (
                  <Star key={index} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                ))}
              </div>
              <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-stone-600">
                &ldquo;{item.content}&rdquo;
              </blockquote>
              <figcaption className="mt-4 border-t border-line pt-3">
                <p className="text-xs font-semibold text-stone-800">{item.name}</p>
                <p className="text-[11px] text-stone-500">{item.role}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

export function ContactSection() {
  return (
    <section id="contact" className="border-t border-line bg-white">
      <div className="mx-auto grid max-w-[1280px] gap-10 px-5 py-16 sm:px-6 lg:grid-cols-2 lg:py-20">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-emerald-800 uppercase">Pendaftaran</p>
          <h2 className="mt-3 font-serif text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
            Mari bergabung atau <em className="font-light text-emerald-800 italic">berkunjung</em>.
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-stone-600">
            Hubungi pengurus untuk informasi pendaftaran santri baru, jadwal kunjungan, atau kerja sama.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={profile.social.whatsapp}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center rounded-lg bg-emerald-700 px-6 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Chat WhatsApp
            </a>
            <a
              href={`mailto:${profile.contact.email}`}
              className="inline-flex h-11 items-center rounded-lg border border-line bg-white px-6 text-sm font-semibold text-stone-700 hover:border-emerald-200 hover:bg-emerald-50"
            >
              Kirim email
            </a>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-paper p-6">
          <dl className="space-y-4 text-sm">
            <div className="flex gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <div>
                <dt className="text-xs font-semibold text-stone-500">Alamat</dt>
                <dd className="mt-0.5 text-stone-700">{profile.contact.address}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <div>
                <dt className="text-xs font-semibold text-stone-500">Kunjungan</dt>
                <dd className="mt-0.5 text-stone-700">Setiap hari, 08.00–16.00 WIB (konfirmasi dulu via WhatsApp)</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <div>
                <dt className="text-xs font-semibold text-stone-500">Pendaftaran</dt>
                <dd className="mt-0.5 text-stone-700">Sepanjang tahun, kuota terbatas per angkatan</dd>
              </div>
            </div>
          </dl>
          <a
            href={profile.contact.maps}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-lg border border-emerald-200 bg-white text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
          >
            Buka peta lokasi
          </a>
        </div>
      </div>
    </section>
  )
}
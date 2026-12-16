import { Link } from '@tanstack/react-router'
import { Camera, Mail, MapPin, Phone, Play } from 'lucide-react'

import { profile } from '@/data/profile'

export function SiteFooter() {
  return (
    <footer className="no-print border-t border-line bg-[#f7f5ef]">
      <div className="mx-auto grid max-w-[1280px] gap-8 px-5 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-3">
            <img src="/logo-mark.png" alt="" width={40} height={40} className="h-10 w-10" />
            <div>
              <p className="text-sm font-semibold text-emerald-900">{profile.shortName}</p>
              <p className="text-xs text-stone-500">Nganjuk, Jawa Timur</p>
            </div>
          </div>
          <p className="mt-4 max-w-xs text-xs leading-relaxed text-stone-600">{profile.description}</p>
        </div>

        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-stone-500 uppercase">Jelajahi</p>
          <ul className="mt-3 space-y-2 text-sm text-stone-600">
            <li><Link to="/" className="hover:text-emerald-700">Beranda</Link></li>
            <li><Link to="/sejarah" className="hover:text-emerald-700">Sejarah</Link></li>
            <li><Link to="/galeri" className="hover:text-emerald-700">Galeri</Link></li>
            <li><Link to="/amalan" className="hover:text-emerald-700">Amalan</Link></li>
            <li><Link to="/amalan/koleksi" className="hover:text-emerald-700">Koleksi Saya</Link></li>
            <li><Link to="/santri" className="hover:text-emerald-700">Daftar Santri</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-stone-500 uppercase">Kontak</p>
          <ul className="mt-3 space-y-2.5 text-sm text-stone-600">
            <li className="flex gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <a href={profile.contact.maps} target="_blank" rel="noreferrer" className="hover:text-emerald-700">
                {profile.contact.address}
              </a>
            </li>
            <li className="flex gap-2">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <a href={`tel:+62${profile.contact.phone.replace(/\D/g, '').replace(/^0/, '')}`} className="hover:text-emerald-700">
                {profile.contact.phone}
              </a>
            </li>
            <li className="flex gap-2">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <a href={`mailto:${profile.contact.email}`} className="hover:text-emerald-700">
                {profile.contact.email}
              </a>
            </li>
          </ul>
          <div className="mt-4 flex gap-2">
            <a
              href={profile.social.instagram}
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-emerald-800 hover:border-emerald-200"
            >
              <Camera className="h-4 w-4" />
            </a>
            <a
              href={profile.social.youtube}
              target="_blank"
              rel="noreferrer"
              aria-label="YouTube"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-emerald-800 hover:border-emerald-200"
            >
              <Play className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-line px-5 py-5 text-center text-[11px] text-stone-500 sm:px-6">
        <p>© {new Date().getFullYear()} {profile.name}. Semua hak dilindungi.</p>
        <p className="mt-1">بَارَكَ اللهُ فِيْكُمْ · dibuat untuk khidmah ilmu.</p>
      </div>
    </footer>
  )
}
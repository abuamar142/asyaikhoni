# PRODUCT: Asy-Syaikhoni

Landing, katalog amalan offline, dan panel admin dalam satu app TanStack Start.
Menggantikan Vue landing + `asyaikhoni-service` (Go) + bagian Asy-Syaikhoni di
CMS. Project lain di CMS tidak berubah.

## Stack

- **Framework:** TanStack Start 1.x (Vite 8, React 19, SSR + prerender)
- **Data:** PostgreSQL 17, Drizzle ORM + Drizzle migrations
- **Auth:** Better Auth 1.7: email/password, cookie HttpOnly, plugin admin
- **Offline:** Dexie 4 (`AsyaikhoniOfflineDB` v1), service worker
- **UI:** Tailwind CSS v4, Fraunces/DM Sans/Amiri, lucide-react
- **Runtime:** Bun 1.4 + srvx (Docker), nginx reverse proxy

## Arsitektur

```mermaid
flowchart TB
  B["Browser<br/>publik + admin"] --> APP["asyaikhoni-app<br/>TanStack Start"]
  APP --> PG[("Postgres<br/>amalans · kategoris · share_bundles<br/>santris · pendaftaran_santri · pengaturan<br/>setorans · Better Auth")]
  APP --> UP[("volume uploads<br/>ikon amalan")]
  APP --> SW["/sw.js<br/>publik + asset saja"]
```

Satu proses, satu database. Tidak ada REST layer terpisah: route loader
memanggil server function, dan server function memakai Drizzle langsung.

## Route map

| Route | Rendering | Catatan |
|---|---|---|
| `/` | prerender | landing statis |
| `/sejarah` | prerender | konten statis |
| `/amalan` | SSR | search `q`, `kategori`, `page` |
| `/amalan/$slug` | SSR | fallback Dexie saat offline |
| `/amalan/koleksi` | client-only | Dexie, `noindex` |
| `/amalan/share/$shareId` | SSR | bundle beku, `noindex` |
| `/daftar` | SSR | form pendaftaran santri baru |
| `/santri` | SSR | daftar publik, `noindex`, toggle pengaturan |
| `/login` | SSR | `noindex`, redirect bila sudah admin |
| `/admin/*` | SSR | guard `beforeLoad` + `requireAdminSession()` |
| `/admin/pendaftaran` | SSR | antrean, setujui, tolak pendaftaran |
| `/admin/pengaturan` | SSR | toggle publikasi daftar santri |
| `/admin/setoran` | SSR | daftar setoran hafalan |
| `/kiosk/setoran` | SSR | input setoran, admin only |
| `/api/auth/$` | server route | handler Better Auth |
| `/api/upload` | server route | admin only, ≤5 MB |
| `/uploads/$file` | server route | serve file dengan cache immutable |
| `/api/health` | server route | health check Docker/nginx |
| `/sitemap.xml` | server route | slug diambil dari DB |

## Server functions

| Modul | Fungsi | Akses |
|---|---|---|
| `server/santri.ts` | `listSantri`, `createSantri`, `updateSantri`, `deleteSantri` | admin |
| `server/santri-publik.ts` | `listSantriPublik`, `getSantriPublikDetail` | publik, hanya saat pengaturan aktif |
| `server/pengaturan.ts` | `getPengaturanAdmin`, `setSantriPublik` | admin |
| `server/pendaftaran.ts` | `submitPendaftaran`, `listPendaftaran`, `countPendaftaranBaru`, `approvePendaftaran`, `rejectPendaftaran` | publik / admin |
| `server/setoran.ts` | `listSantriKiosk`, `getSetoranTerakhir`, `createSetoran`, `listSetoran`, `deleteSetoran` | admin |
| `server/amalan.ts` | `listAmalan`, `getAmalanBySlug`, `listAmalanAdmin`, `saveAmalan`, `deleteAmalan` | publik / admin |
| `server/kategori.ts` | `listKategori`, `saveKategori`, `deleteKategori` | publik / admin |
| `server/share.ts` | `createShare`, `getShare` | publik + rate limit |
| `server/auth-fns.ts` | `getSession` | dipakai guard route |

Aturan: setiap fungsi yang menyentuh data admin memanggil
`requireAdminSession()` **di dalam handler**. Guard route hanya UX.

## Skema database

| Tabel | Kolom penting |
|---|---|
| `amalans` | `id`, `judul`, `slug` unik, `ringkasan`, `kategori`, `kategori_ids` jsonb, `ikon_url`, `urutan`, `aktif`, `content_version`, `lyrics` jsonb, `deleted_at` |
| `kategoris` | `id`, `nama`, `slug` unik, `deskripsi` |
| `share_bundles` | `id`, `public_share_id` unik (8 char), `title`, `items` jsonb (lirik dibekukan) |
| `santris` | `id`, `program` (pptq/tpq), `nama`, `nik` unik nullable, lahir, orang tua, `no_hp`, `tahun_masuk`, `aktif`, `sembunyikan_publik`, `catatan`, `deleted_at` |
| `pendaftaran_santri` | `id`, `kode` unik, `program`, data calon, `status` (baru/disetujui/ditolak), `santri_id`, `catatan_admin`, `reviewed_by`, `reviewed_at` |
| `pengaturan` | `key` primer, `value` jsonb, `updated_at` |
| `setorans` | `id`, `santri_id`, `surah`/`surah_sampai`, `surah_nama`/`surah_sampai_nama`, `ayat_dari`/`ayat_sampai`, `dicatat_oleh`, `created_at` |
| `user/session/account/verification` | dibuat Better Auth CLI |

Lirik disimpan sebagai JSONB (`{arab, latin}`), bukan tabel baris, karena
selalu dibaca utuh per amalan dan ikut dibekukan di share bundle.

## Auth

- Email/password, `disableSignUp` kecuali `ALLOW_SIGNUP=true` saat bootstrap.
- Admin plugin: `user.role` berisi `admin`.
- Sesi 7 hari, `updateAge` 1 hari, rate limit global 20/menit.
- `trustedOrigins` = domain produksi + localhost.
- Akun pertama dibuat `bun run db:seed admin`; setelah itu sign-up dimatikan.

## Offline & PWA

- Dexie `AsyaikhoniOfflineDB` v1: `saved_amalan` (compound `[amalan_id+folder_id]`),
  `folders` (nesting `parent_id`).
- `/amalan/$slug` menangkap kegagalan loader lalu membaca Dexie berdasarkan slug.
- Share saat offline membuat bundle di `localStorage` (`share_bundle:<id>`).
- Service worker: network-first untuk navigasi, cache-first untuk asset;
  `/admin`, `/login`, `/daftar`, `/santri`, `/kiosk`, `/api`, `/uploads`
  dikecualikan agar PII tidak tersimpan.
- `manifest.webmanifest`, ikon 192/512, fallback `/offline.html`.

## SEO

- `/` dan `/sejarah` diprerender saat build.
- Halaman dari DB memakai SSR agar edit admin langsung terlihat (tanpa rebuild).
- `head()` per route: title, description, canonical, OG.
- `/sitemap.xml` membaca slug aktif; `robots.txt` melarang `/admin`, `/kiosk`,
  `/login`, `/api`, dan `/uploads`.

## Konvensi

- Nama field mengikuti bahasa data lama (`judul`, `nik`, `no_hp`) agar impor
  tidak perlu pemetaan; permukaan React memakai camelCase.
- Error server function = `Error` dengan pesan Indonesia yang aman ditampilkan.
- NIK/HP dinormalisasi di `lib/santri-validation.ts` dan diuji Vitest.
- Soft delete untuk amalan dan santri; kategori dihapus permanen dan ditolak
  bila masih dipakai.
- Upload ikon disimpan di volume (`UPLOAD_DIR`), bukan database.

## Deploy

Detail perintah ada di README. Ringkasnya: build image Bun → migrate
(`src/db/migrate.ts`) → `up -d --force-recreate` → health check
`/api/health` → verifikasi digest image (jebakan tag `:latest`).

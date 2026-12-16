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
  APP --> PG[("Postgres<br/>practices · categories · share_bundles<br/>students · student_registrations · settings<br/>submissions · galleries · Better Auth")]
  APP --> UP[("volume uploads<br/>ikon amalan + foto galeri")]
  APP --> SW["/sw.js<br/>publik + asset saja"]
```

Satu proses, satu database. Tidak ada REST layer terpisah: route loader
memanggil server function, dan server function memakai Drizzle langsung.

## Route map

| Route | Rendering | Catatan |
|---|---|---|
| `/` | prerender | landing statis |
| `/sejarah` | prerender | konten statis |
| `/galeri` | SSR | galeri foto publik + lightbox |
| `/amalan` | SSR | search `q`, `category`, `page` |
| `/amalan/$slug` | SSR | fallback Dexie saat offline |
| `/amalan/koleksi` | client-only | Dexie, `noindex` |
| `/amalan/share/$shareId` | SSR | bundle beku, `noindex` |
| `/daftar` | SSR | form pendaftaran santri baru |
| `/santri` | SSR | daftar publik, `noindex`, toggle pengaturan |
| `/login` | SSR | `noindex`, redirect bila sudah admin |
| `/admin/*` | SSR | guard `beforeLoad` + `requireAdminSession()` |
| `/admin/pendaftaran` | SSR | antrean, setujui, tolak pendaftaran |
| `/admin/galeri` | SSR | kelola foto galeri |
| `/admin/pengaturan` | SSR | toggle publikasi daftar santri |
| `/admin/setoran` | SSR | daftar setoran hafalan |
| `/kiosk/setoran` | SSR | input setoran, admin only |
| `/api/auth/$` | server route | handler Better Auth |
| `/api/upload` | server route | admin only, ≤5 MB |
| `/api/upload-gallery` | server route | admin only, foto galeri + varian |
| `/uploads/$file` | server route | serve file dengan cache immutable |
| `/api/health` | server route | health check Docker/nginx |
| `/sitemap.xml` | server route | slug diambil dari DB |

## Server functions

| Modul | Fungsi | Akses |
|---|---|---|
| `server/student.ts` | `listStudents`, `createStudent`, `updateStudent`, `deleteStudent` | admin |
| `server/public-students.ts` | `listPublicStudents`, `getPublicStudentDetail` | publik, hanya saat pengaturan aktif |
| `server/settings.ts` | `getAdminSettings`, `setPublicStudents` | admin |
| `server/registration.ts` | `submitRegistration`, `listRegistrations`, `countPendingRegistrations`, `approveRegistration`, `rejectRegistration` | publik / admin |
| `server/submission.ts` | `listKioskStudents`, `getLastSubmission`, `createSubmission`, `listSubmissions`, `deleteSubmission` | admin |
| `server/practice.ts` | `listPractices`, `getPracticeBySlug`, `getPracticeById`, `listAdminPractices`, `savePractice`, `deletePractice` | publik / admin |
| `server/category.ts` | `listCategories`, `saveCategory`, `deleteCategory` | publik / admin |
| `server/gallery.ts` | `listPublicGalleries`, `listAdminGalleries`, `saveGallery`, `deleteGallery`, `moveGallery` | publik / admin |
| `server/share.ts` | `createShare`, `getShare` | publik + rate limit |
| `server/auth-fns.ts` | `getSession` | dipakai guard route |

Aturan: setiap fungsi yang menyentuh data admin memanggil
`requireAdminSession()` **di dalam handler**. Guard route hanya UX.

## Skema database

| Tabel | Kolom penting |
|---|---|
| `practices` | `id`, `title`, `slug` unik, `summary`, `category`, `category_ids` jsonb, `icon_url`, `sort_order`, `active`, `content_version`, `lyrics` jsonb, `deleted_at` |
| `categories` | `id`, `name`, `slug` unik, `description` |
| `share_bundles` | `id`, `public_share_id` unik (8 char), `title`, `items` jsonb (lirik dibekukan, key `practice_id`) |
| `students` | `id`, `program` (pptq/tpq), `name`, `nik` unik nullable, `birth_place`, `birth_date`, `gender` (M/F), orang tua, `phone`, `entry_year`, `active`, `hide_from_public`, `notes`, `deleted_at` |
| `student_registrations` | `id`, `code` unik, `program`, data calon, `status` (pending/approved/rejected), `student_id`, `admin_notes`, `reviewed_by`, `reviewed_at` |
| `settings` | `key` primer (`public_students`), `value` jsonb, `updated_at` |
| `submissions` | `id`, `student_id`, `surah`/`surah_to`, `surah_name`/`surah_to_name`, `verse_from`/`verse_to`, `recorded_by`, `created_at` |
| `galleries` | `id`, `caption`, `category` (Building/Facility/Activity/Detail), `alt`, `width`, `height`, `variants` jsonb (`{width, avif, webp}`), `sort_order`, `visible`, `show_on_home` |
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
  `folders` (nesting `parent_id`). Nama store/field sengaja dipertahankan agar
  koleksi offline pengguna lama tidak hilang.
- `/amalan/$slug` menangkap kegagalan loader lalu membaca Dexie berdasarkan slug.
- Share saat offline membuat bundle di `localStorage` (`share_bundle:<id>`);
  pembaca menerima key lama `amalan_id` maupun baru `practice_id`.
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

- Identifier kode, tabel, kolom, tipe, dan server function berbahasa Inggris.
  URL, teks UI, pesan error, dan istilah Al-Qur'an tetap Indonesia.
- Error server function = `Error` dengan pesan Indonesia yang aman ditampilkan.
- NIK/HP dinormalisasi di `lib/student-validation.ts` dan diuji Vitest.
- Soft delete untuk amalan dan santri; kategori dihapus permanen dan ditolak
  bila masih dipakai.
- Upload ikon dan foto galeri disimpan di volume (`UPLOAD_DIR`), bukan database.

## Deploy

Detail perintah ada di README. Ringkasnya: build image Bun → migrate
(`src/db/migrate.ts`) → `up -d --force-recreate` → health check
`/api/health` → verifikasi digest image (jebakan tag `:latest`).

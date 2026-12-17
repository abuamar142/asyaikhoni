# 🕌 Asy-Syaikhoni: satu app fullstack

Landing page, katalog amalan offline, dan panel admin (santri, amalan, kategori)
dalam **satu repo, satu container, satu database**. Menggantikan kombinasi
Vue + Go service + CMS untuk project ini.

## Stack

| Lapis | Pilihan |
|---|---|
| Framework | TanStack Start 1.x + TanStack Router (file-based) |
| UI | React 19 + Tailwind CSS v4 (Fraunces, DM Sans, Amiri) |
| Database | PostgreSQL 17 + Drizzle ORM |
| Auth | Better Auth 1.7 (email/password, admin plugin), cookie HttpOnly |
| Offline | Dexie 4 (`AsyaikhoniOfflineDB`) + service worker |
| Deploy | Docker (Bun + srvx) di VPS, nginx reverse proxy |

## Fitur

- **Publik:** beranda, sejarah, galeri foto `/galeri`, katalog amalan (cari + filter kategori), detail
  lirik Arab/Latin (ukuran huruf & toggle Latin), koleksi offline, share bundle,
  form pendaftaran `/daftar`, daftar santri di `/santri` (bisa dimatikan) dengan
  pencarian nama; klik satu baris untuk membuka detail lewat NIK.
- **Admin** (`/login` → `/admin`): kelola galeri foto (upload, caption, kategori,
  urutan, tampil di `/galeri` dan beranda), antrean pendaftaran, CRUD santri (PPTQ/TPQ,
  termasuk sembunyikan santri dari daftar publik), kiosk setoran hafalan + daftar
  setoran, CRUD amalan + editor lirik + upload ikon, CRUD kategori, pengaturan
  publikasi situs.
- **SEO:** SSR untuk halaman dari database (termasuk beranda dan `/galeri`), prerender `/sejarah`,
  sitemap dinamis, robots (admin `noindex`).
- **PWA:** manifest + service worker; cache hanya halaman publik/asset:
  `/admin`, `/login`, `/daftar`, `/santri`, `/api`, dan `/uploads` tidak pernah
  masuk cache.
- **Privasi:** data santri penuh (NIK, HP, orang tua, catatan) hanya lewat server
  function yang lolos `requireAdminSession()`. Halaman publik `/santri` hanya
  menerima nama, program, tahun masuk, dan status; cek detail lewat NIK
  mengembalikan data kelahiran tanpa HP/orang tua/catatan, dan hanya aktif bila
  pengurus menyalakannya di `/admin/pengaturan`.

## Struktur

```
src/
├─ routes/                 # file-based routes (URL tetap Indonesia)
│  ├─ index.tsx            # landing
│  ├─ sejarah.tsx
│  ├─ galeri.tsx           # galeri foto + lightbox
│  ├─ amalan/index.tsx     # katalog (SSR + search params)
│  ├─ amalan/$slug.tsx     # detail + fallback IndexedDB saat offline
│  ├─ amalan/koleksi.tsx   # koleksi offline (client-only)
│  ├─ amalan/share/$shareId.tsx
│  ├─ daftar.tsx           # form pendaftaran publik
│  ├─ santri.tsx           # daftar santri publik (toggle di pengaturan)
│  ├─ login.tsx
│  ├─ admin.tsx            # guard + shell
│  ├─ admin/{santri,amalan,kategori,pendaftaran,pengaturan,setoran,galeri}.tsx
│  ├─ kiosk/setoran.tsx    # input setoran hafalan (admin)
│  ├─ api/auth/$.ts        # Better Auth handler
│  ├─ api/upload-gallery.ts # upload foto galeri + varian AVIF/WebP (admin)
│  ├─ api/health.ts
│  ├─ uploads/$file.ts     # serve file upload
│  └─ sitemap[.]xml.ts
├─ server/                 # server functions (student, public-students, gallery, settings, registration, submission, practice, category, share, auth)
├─ db/                     # schema, auth-schema, client, migrate, seed
├─ lib/                    # types, utils, validasi, offline Dexie, share
├─ components/             # UI, landing, admin, practice, gallery, registration
└─ data/                   # konten landing & sejarah
```

Konvensi penamaan: identifier kode, tabel/kolom database, tipe, dan server
function memakai bahasa Inggris. URL publik/admin, teks UI, pesan error, dan
istilah Al-Qur'an (`surah`, `juz`, `verse` untuk nomor ayat) tetap Indonesia
atau sesuai istilahnya. Skema IndexedDB (`saved_amalan`, `amalan_id`, `judul`,
`ringkasan`) sengaja tidak diubah supaya koleksi offline pengguna lama tetap
terbaca.

## Development

Prasyarat: Bun 1.4+, Docker.

```bash
bun install
cp .env.example .env          # isi BETTER_AUTH_SECRET
docker compose up -d db       # Postgres dev di 127.0.0.1:5458
bun run db:migrate            # terapkan drizzle/*
bun run db:seed               # 63 amalan + 2 kategori (+ santri bila seed/santri.json ada)
bun run dev                   # http://localhost:5173
```

Perintah lain:

```bash
bun run typecheck
bun run test                  # vitest (validasi pendaftaran, NIK/HP, logika setoran)
TEST_DATABASE_URL=postgres://asyaikhoni:asyaikhoni@127.0.0.1:5458/asyaikhoni_test bun run test:db  # integrasi DB (database uji di-reset)
bun run build                 # SSR + prerender /sejarah
bun run db:generate           # setelah mengubah src/db/schema.ts
```

### Membuat akun admin pertama

Sign-up publik mati. Bootstrap sekali:

```bash
# .env: ALLOW_SIGNUP=true, ADMIN_EMAIL=..., ADMIN_PASSWORD=...
bun run db:seed admin
# lalu set ALLOW_SIGNUP=false dan restart
```

`db:seed` idempoten: amalan/kategori memakai ID lama, santri dicek lewat NIK
(atau nama untuk baris tanpa NIK). Nama file seed: `seed/practices.json` dan
`seed/santri.json` (gitignored).

### Data santri

- Sumber awal: `docs/*.docx` (PII, **gitignored**).
- `seed/santri.json` juga gitignored. Impor dengan `bun run db:seed student`
  (alias lama `santri` tetap diterima).
- 41 baris awal: 25 punya NIK, 16 baru nama. Enam baris diberi catatan
  konfirmasi (NIK vs tanggal lahir, HP mirip, nama ibu kosong).
- Soft delete (`deleted_at`): data hilang dari UI, tetap ada di database.

## Produksi

Repo di `/opt/asyaikhoni`, container `asyaikhoni-app` di `127.0.0.1:8094`,
database `asyaikhoni-app-db`. `.env` produksi berisi:

```dotenv
DATABASE_URL=postgres://asyaikhoni:...@db:5432/asyaikhoni
BETTER_AUTH_URL=https://asyaikhoni.abuamar.online
BETTER_AUTH_SECRET=<openssl rand -hex 32>
ALLOW_SIGNUP=false
UPLOAD_DIR=/app/uploads
PORT=8094
SITE_URL=https://asyaikhoni.abuamar.online
POSTGRES_PASSWORD=<password kuat>
```

Urutan deploy (di `/opt/asyaikhoni`):

```bash
git fetch --depth=1 && git checkout main && git pull --ff-only
docker compose -f docker-compose.prod.yml build app
docker compose -f docker-compose.prod.yml up -d db
docker compose -f docker-compose.prod.yml run --rm app bun run src/db/migrate.ts
docker compose -f docker-compose.prod.yml up -d --force-recreate app
curl -fsS http://127.0.0.1:8094/api/health
```

`--force-recreate` wajib: tag `:latest` tidak berubah, Compose tidak akan
mengganti container bila hanya isi image yang berubah.

### Backup

`/opt/ops/bin/backup.sh` (cron 02:00) menulis ke `/home/ubuntu/backups/<tanggal>/`:

- `asyaikhoni-web-prod.sql.gz`: dump database `asyaikhoni-app-db`.
- `asyaikhoni-web-uploads-prod.tar.gz`: isi volume `asyaikhoni-uploads` (foto galeri dari admin).

`backup-offsite.sh` (cron 03:00) menyalin keduanya ke R2. Uji pemulihan dari R2
ke Postgres sementara, membandingkan jumlah baris dengan prod dan memastikan semua
file galeri yang dirujuk database ada di arsip:

```bash
sudo /opt/ops/bin/restore-test-asyaikhoni.sh
```

Impor santri sekali (PII tidak masuk image; mount dari host):

```bash
docker compose -f docker-compose.prod.yml run --rm \
  -v /opt/asyaikhoni/seed/santri.json:/app/seed/santri.json \
  app bun run src/db/seed.ts student
```

### nginx

```nginx
server {
    server_name asyaikhoni.abuamar.online;

    client_max_body_size 6m;

    # Wajib: app memakai X-Real-IP untuk pembatas laju. Tanpa ini semua
    # pengunjung terlihat sebagai IP Cloudflare.
    include snippets/cloudflare-real-ip.conf;

    location / {
        proxy_pass http://127.0.0.1:8094;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

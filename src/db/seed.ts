import { eq } from 'drizzle-orm'

import { db } from '@/db/client'
import * as authSchema from '@/db/auth-schema'
import { amalans, kategoris, santris, type Gender, type Program } from '@/db/schema'
import { genderFromNik, normalizeNik, normalizePhone } from '@/lib/santri-validation'
import { auth } from '@/server/auth'
import amalanSeed from '../../seed/amalan.json'

type SantriSeed = {
  program: Program
  nama: string
  nik?: string | null
  tempat_lahir?: string
  tanggal_lahir?: string | null
  jenis_kelamin?: Gender | null
  ayah_nama?: string
  ayah_status?: string
  ibu_nama?: string
  ibu_status?: string
  no_hp?: string
  tahun_masuk?: number | null
  catatan?: string
}

async function seedAmalan() {
  const { kategori, amalan } = amalanSeed as {
    kategori: { id: string; nama: string; slug: string; deskripsi?: string }[]
    amalan: {
      id: string
      judul: string
      slug: string
      ringkasan?: string
      kategori?: string
      kategori_ids?: string[]
      ikon_url?: string
      urutan?: number
      aktif?: boolean
      content_version?: number
      lyrics?: { id?: string; arab: string; latin?: string | null }[]
    }[]
  }

  await db.insert(kategoris).values(kategori.map((k) => ({
    id: k.id,
    nama: k.nama,
    slug: k.slug,
    deskripsi: k.deskripsi ?? '',
  }))).onConflictDoNothing()

  await db.insert(amalans).values(amalan.map((a) => ({
    id: a.id,
    judul: a.judul,
    slug: a.slug,
    ringkasan: a.ringkasan ?? '',
    kategori: a.kategori ?? '',
    kategoriIds: a.kategori_ids ?? [],
    ikonUrl: a.ikon_url ?? '',
    urutan: a.urutan ?? 0,
    aktif: a.aktif ?? true,
    contentVersion: a.content_version ?? 1,
    lyrics: (a.lyrics ?? []).map((l) => ({
      ...(l.id ? { id: l.id } : {}),
      arab: l.arab,
      latin: l.latin ?? null,
    })),
  }))).onConflictDoNothing()

  console.log(`amalan: ${amalan.length} baris, kategori: ${kategori.length} baris`)
}

async function seedSantri() {
  const file = Bun.file('seed/santri.json')
  if (!(await file.exists())) {
    console.log('santri: seed/santri.json tidak ada — dilewati')
    return
  }

  const rows = (await file.json()) as SantriSeed[]
  let inserted = 0
  let skipped = 0

  for (const row of rows) {
    const nik = normalizeNik(row.nik)
    const existing = await db
      .select({ id: santris.id })
      .from(santris)
      .where(nik ? eq(santris.nik, nik) : eq(santris.nama, row.nama))
      .limit(1)

    if (existing.length > 0) {
      skipped++
      continue
    }

    const catatan = [
      row.catatan ?? '',
      row.nik && !nik ? `NIK mentah tidak valid: ${row.nik}` : '',
    ].filter(Boolean).join(' · ')

    await db.insert(santris).values({
      id: crypto.randomUUID(),
      program: row.program,
      nama: row.nama,
      nik,
      tempatLahir: row.tempat_lahir ?? '',
      tanggalLahir: row.tanggal_lahir ?? null,
      jenisKelamin: row.jenis_kelamin ?? genderFromNik(nik),
      ayahNama: row.ayah_nama ?? '',
      ayahStatus: row.ayah_status ?? '',
      ibuNama: row.ibu_nama ?? '',
      ibuStatus: row.ibu_status ?? '',
      noHp: normalizePhone(row.no_hp),
      tahunMasuk: row.tahun_masuk ?? null,
      catatan,
    })
    inserted++
  }

  console.log(`santri: ${inserted} masuk, ${skipped} sudah ada`)
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD

  if (!email || !password) {
    console.log('admin: ADMIN_EMAIL/ADMIN_PASSWORD tidak di-set — dilewati')
    return
  }
  if (process.env.ALLOW_SIGNUP !== 'true') {
    console.log('admin: butuh ALLOW_SIGNUP=true untuk membuat akun pertama — dilewati')
    return
  }

  const existing = await db
    .select({ id: authSchema.user.id })
    .from(authSchema.user)
    .where(eq(authSchema.user.email, email))
    .limit(1)

  if (existing.length === 0) {
    await auth.api.signUpEmail({
      body: { email, password, name: 'Administrator' },
    })
  }

  await db
    .update(authSchema.user)
    .set({ role: 'admin', emailVerified: true })
    .where(eq(authSchema.user.email, email))

  console.log(`admin: ${email} siap dengan role admin`)
}

async function main() {
  const step = process.argv[2]
  if (step === 'amalan' || !step) await seedAmalan()
  if (step === 'admin' || !step) await seedAdmin()
  if (step === 'santri' || !step) await seedSantri()
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
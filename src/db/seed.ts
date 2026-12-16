import { eq } from 'drizzle-orm'

import { db } from '@/db/client'
import * as authSchema from '@/db/auth-schema'
import { categories, practices, students, type Gender, type Program } from '@/db/schema'
import { genderFromNik, normalizeNik, normalizePhone } from '@/lib/student-validation'
import { auth } from '@/server/auth'
import practiceSeed from '../../seed/practices.json'

type StudentSeed = {
  program: Program
  name: string
  nik?: string | null
  birthPlace?: string
  birthDate?: string | null
  gender?: Gender | null
  fatherName?: string
  fatherStatus?: string
  motherName?: string
  motherStatus?: string
  phone?: string
  entryYear?: number | null
  notes?: string
}

async function seedPractices() {
  const { categories: categoryRows, practices: practiceRows } = practiceSeed as {
    categories: { id: string; name: string; slug: string; description?: string }[]
    practices: {
      id: string
      title: string
      slug: string
      summary?: string
      category?: string
      categoryIds?: string[]
      iconUrl?: string
      sortOrder?: number
      active?: boolean
      contentVersion?: number
      lyrics?: { id?: string; arab: string; latin?: string | null }[]
    }[]
  }

  await db.insert(categories).values(categoryRows.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description ?? '',
  }))).onConflictDoNothing()

  await db.insert(practices).values(practiceRows.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    summary: p.summary ?? '',
    category: p.category ?? '',
    categoryIds: p.categoryIds ?? [],
    iconUrl: p.iconUrl ?? '',
    sortOrder: p.sortOrder ?? 0,
    active: p.active ?? true,
    contentVersion: p.contentVersion ?? 1,
    lyrics: (p.lyrics ?? []).map((l) => ({
      ...(l.id ? { id: l.id } : {}),
      arab: l.arab,
      latin: l.latin ?? null,
    })),
  }))).onConflictDoNothing()

  console.log(`amalan: ${practiceRows.length} baris, kategori: ${categoryRows.length} baris`)
}

async function seedStudents() {
  const file = Bun.file('seed/santri.json')
  if (!(await file.exists())) {
    console.log('santri: seed/santri.json tidak ada, dilewati')
    return
  }

  const rows = (await file.json()) as StudentSeed[]
  let inserted = 0
  let skipped = 0

  for (const row of rows) {
    const nik = normalizeNik(row.nik)
    const existing = await db
      .select({ id: students.id })
      .from(students)
      .where(nik ? eq(students.nik, nik) : eq(students.name, row.name))
      .limit(1)

    if (existing.length > 0) {
      skipped++
      continue
    }

    const notes = [
      row.notes ?? '',
      row.nik && !nik ? `NIK mentah tidak valid: ${row.nik}` : '',
    ].filter(Boolean).join(' · ')

    await db.insert(students).values({
      id: crypto.randomUUID(),
      program: row.program,
      name: row.name,
      nik,
      birthPlace: row.birthPlace ?? '',
      birthDate: row.birthDate ?? null,
      gender: row.gender ?? genderFromNik(nik),
      fatherName: row.fatherName ?? '',
      fatherStatus: row.fatherStatus ?? '',
      motherName: row.motherName ?? '',
      motherStatus: row.motherStatus ?? '',
      phone: normalizePhone(row.phone),
      entryYear: row.entryYear ?? null,
      notes,
    })
    inserted++
  }

  console.log(`santri: ${inserted} masuk, ${skipped} sudah ada`)
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD

  if (!email || !password) {
    console.log('admin: ADMIN_EMAIL/ADMIN_PASSWORD tidak di-set, dilewati')
    return
  }
  if (process.env.ALLOW_SIGNUP !== 'true') {
    console.log('admin: butuh ALLOW_SIGNUP=true untuk membuat akun pertama, dilewati')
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
  if (step === 'practice' || step === 'amalan' || !step) await seedPractices()
  if (step === 'admin' || !step) await seedAdmin()
  if (step === 'student' || step === 'santri' || !step) await seedStudents()
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})

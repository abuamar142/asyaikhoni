import { resolve } from 'node:path'

import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'

/**
 * Siapkan database uji dari nol: hapus, buat ulang, lalu terapkan migrasi.
 * Hanya mau menyentuh database yang namanya berakhiran `_test`.
 */
export default async function setup() {
  const databaseUrl = process.env.TEST_DATABASE_URL
  if (!databaseUrl) {
    throw new Error(
      'TEST_DATABASE_URL belum di-set. Contoh: postgres://asyaikhoni:asyaikhoni@127.0.0.1:5458/asyaikhoni_test',
    )
  }

  const parsed = new URL(databaseUrl)
  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''))
  if (!databaseName.endsWith('_test')) {
    throw new Error(
      `Database uji harus berakhiran _test, bukan "${databaseName}". Database ini tidak disentuh.`,
    )
  }

  const maintenanceUrl = new URL(databaseUrl)
  maintenanceUrl.pathname = '/postgres'
  const admin = postgres(maintenanceUrl.toString(), { max: 1 })
  const quotedName = `"${databaseName.replace(/"/g, '""')}"`

  try {
    await admin.unsafe(`DROP DATABASE IF EXISTS ${quotedName} WITH (FORCE)`)
    await admin.unsafe(`CREATE DATABASE ${quotedName}`)
  } finally {
    await admin.end()
  }

  const testClient = postgres(databaseUrl, { max: 1 })
  try {
    await migrate(drizzle(testClient), {
      migrationsFolder: resolve(process.cwd(), 'drizzle'),
    })
  } finally {
    await testClient.end()
  }
}

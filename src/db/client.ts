import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('DATABASE_URL belum di-set')
}

// Satu pool per proses. `prepare: false` aman untuk pooler (PgBouncer) dan
// tidak dibutuhkan oleh query sederhana aplikasi ini.
const client = postgres(connectionString, { max: 10, prepare: false })

export const db = drizzle(client)
export { client as sqlClient }
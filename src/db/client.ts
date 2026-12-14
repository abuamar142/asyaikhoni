import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('DATABASE_URL belum di-set')
}

// Satu pool per proses. Prepared statement dipakai secara default karena app
// terhubung langsung ke Postgres. Set DATABASE_PREPARE=false kalau nanti
// dipasang PgBouncer dalam mode transaction pooling.
const prepare = process.env.DATABASE_PREPARE !== 'false'
const client = postgres(connectionString, { max: 10, prepare })

export const db = drizzle(client)
export { client as sqlClient }
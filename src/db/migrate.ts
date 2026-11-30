import { migrate } from 'drizzle-orm/postgres-js/migrator'

import { db, sqlClient } from './client'

// Drizzle's CLI `migrate` hangs under Bun on this setup; the programmatic
// migrator uses the same journal/table and exits cleanly, so deploy calls this.
await migrate(db, { migrationsFolder: './drizzle' })
await sqlClient.end()
console.log('migrations applied')
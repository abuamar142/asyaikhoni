type DbError = {
  code?: string
  constraint?: string
  constraint_name?: string
  cause?: unknown
}

/**
 * Drizzle membungkus error Postgres sebagai `cause`, dan nama constraint ada di
 * `constraint_name` (bukan `constraint`). Telusuri rantai cause supaya pemanggil
 * bisa membedakan pelanggaran unik tanpa bergantung pada satu bentuk error.
 */
export function uniqueViolation(error: unknown): string | null {
  let node: unknown = error
  for (let depth = 0; depth < 5 && node; depth += 1) {
    const current = node as DbError | null
    if (current?.code === '23505') {
      return current.constraint_name ?? current.constraint ?? ''
    }
    node = current?.cause
  }
  return null
}

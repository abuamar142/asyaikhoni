import { createFileRoute } from '@tanstack/react-router'
import { and, asc, eq, isNull } from 'drizzle-orm'

import { db } from '@/db/client'
import { practices } from '@/db/schema'

const SITE = process.env.SITE_URL ?? 'https://asyaikhoni.abuamar.online'

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (char) => {
    switch (char) {
      case '<': return '&lt;'
      case '>': return '&gt;'
      case '&': return '&amp;'
      case "'": return '&apos;'
      default: return '&quot;'
    }
  })
}

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async () => {
        const rows = await db
          .select({ slug: practices.slug, updatedAt: practices.updatedAt })
          .from(practices)
          .where(and(eq(practices.active, true), isNull(practices.deletedAt)))
          .orderBy(asc(practices.slug))

        const staticPaths = ['/', '/sejarah', '/galeri', '/daftar', '/amalan', '/amalan/koleksi']
        const urls = [
          ...staticPaths.map((path) => ({ loc: `${SITE}${path}`, lastmod: undefined })),
          ...rows.map((row) => ({
            loc: `${SITE}/amalan/${row.slug}`,
            lastmod: row.updatedAt.toISOString().slice(0, 10),
          })),
        ]

        const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url) =>
      `  <url><loc>${escapeXml(url.loc)}</loc>${url.lastmod ? `<lastmod>${url.lastmod}</lastmod>` : ''}</url>`,
  )
  .join('\n')}
</urlset>`

        return new Response(body, {
          headers: { 'Content-Type': 'application/xml; charset=utf-8' },
        })
      },
    },
  },
})
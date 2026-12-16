import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Bookmark, Filter, Library, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { PracticeCard } from '@/components/practice/practice-card'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Button, EmptyState, PageHero, Pagination, SearchInput } from '@/components/ui'
import { db, ensureDbReady } from '@/lib/offline/db'
import { cn } from '@/lib/utils'
import { listPractices } from '@/server/practice'
import { listCategories } from '@/server/category'

const PAGE_SIZE = 12

type Search = {
  q?: string
  category?: string
  page?: number
}

function validateSearch(raw: Record<string, unknown>): Search {
  return {
    q: typeof raw.q === 'string' && raw.q.trim() ? raw.q.trim().slice(0, 120) : undefined,
    category: typeof raw.category === 'string' && raw.category.trim() ? raw.category.trim() : undefined,
    page:
      typeof raw.page === 'number' && raw.page > 1
        ? Math.max(2, Math.floor(raw.page))
        : undefined,
  }
}

export const Route = createFileRoute('/amalan/')({
  validateSearch,
  loaderDeps: ({ search }) => ({
    q: search.q,
    category: search.category,
    page: search.page ?? 1,
  }),
  loader: async ({ deps }) => {
    const categoryIds = deps.category ? deps.category.split(',').filter(Boolean) : []
    const offset = (deps.page - 1) * PAGE_SIZE
    const [result, categories] = await Promise.all([
      listPractices({ data: { q: deps.q, categoryIds, limit: PAGE_SIZE, offset } }),
      listCategories(),
    ])
    return { ...result, categories, page: deps.page }
  },
  head: () => ({
    meta: [
      { title: 'Amalan · PPTQ Asy-Syaikhoni' },
      {
        name: 'description',
        content: 'Daftar amalan, doa, wirid, dan sholawat yang diamalkan di PPTQ Asy-Syaikhoni.',
      },
      { property: 'og:url', content: 'https://asyaikhoni.abuamar.online/amalan' },
    ],
    links: [{ rel: 'canonical', href: 'https://asyaikhoni.abuamar.online/amalan' }],
  }),
  component: PracticeListPage,
})

function PracticeListPage() {
  const { items, total, categories, page } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/amalan/' })
  const [query, setQuery] = useState(search.q ?? '')
  const selected = search.category ? search.category.split(',').filter(Boolean) : []
  const savedIds = useLiveQuery(
    async () => {
      await ensureDbReady()
      const keys = await db.saved_amalan.orderBy('amalan_id').uniqueKeys()
      return new Set(keys.map((key) => String(key)))
    },
    [],
    new Set<string>(),
  )

  useEffect(() => {
    setQuery(search.q ?? '')
  }, [search.q])

  useEffect(() => {
    if (query.trim() === (search.q ?? '')) return
    const timer = window.setTimeout(() => {
      void navigate({
        search: (prev) => ({ ...prev, q: query.trim() || undefined, page: undefined }),
        replace: true,
      })
    }, 350)
    return () => window.clearTimeout(timer)
  }, [query, search.q, navigate])

  function toggleCategory(id: string) {
    const next = selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]
    void navigate({
      search: (prev) => ({ ...prev, category: next.length ? next.join(',') : undefined, page: undefined }),
      replace: true,
    })
  }

  function goToPage(nextPage: number) {
    void navigate({ search: (prev) => ({ ...prev, page: nextPage }) })
  }

  return (
    <div className="min-h-dvh bg-paper">
      <SiteHeader />
      <main className="pt-0">
        <PageHero
          eyebrow="Khazanah · PPTQ Asy-Syaikhoni"
          eyebrowAccent="Nganjuk · Est 2008"
          title="Kumpulan"
          titleAccent="Amalan"
          description="Doa, wirid, dan sholawat yang diamalkan di lingkungan pondok, tersusun rapi untuk dibaca, dihafal, dan disimpan offline."
          actions={
            <>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 py-1 pr-3 pl-1 text-[13px] font-medium text-emerald-900">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-700 text-white">
                  <Library className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="font-semibold">{total}</span> amalan
                <span className="h-4 w-px bg-emerald-200" />
                <span className="text-xs text-emerald-700">{categories.length} kategori</span>
              </span>
              <Link
                to="/amalan/koleksi"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-[13px] font-semibold text-stone-700 shadow-sm hover:border-emerald-200 hover:bg-emerald-50"
              >
                <Bookmark className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                Koleksi Saya
              </Link>
            </>
          }
          aside={
            <>
              <p className="mb-2 text-[11px] font-semibold tracking-[0.16em] text-stone-500 uppercase">
                Katalog terdokumentasi
              </p>
              <p className="font-serif text-5xl font-light tracking-[-0.04em] text-ink">
                {String(total).padStart(2, '0')}
              </p>
              <p className="mt-1.5 text-sm text-stone-500">amalan tersimpan</p>
            </>
          }
        />

        <div className="sticky top-16 z-20 border-y border-line bg-paper/95 backdrop-blur">
          <div className="mx-auto max-w-[1280px] px-5 py-4 sm:px-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <SearchInput
                  value={query}
                  onChange={setQuery}
                  placeholder="Cari judul atau ringkasan amalan…"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-stone-500 uppercase">
                  <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                  Kategori
                </span>
                {categories.map((category) => {
                  const active = selected.includes(category.id)
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => toggleCategory(category.id)}
                      aria-pressed={active}
                      className={cn(
                        'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                        active
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-line bg-white text-stone-600 hover:border-emerald-200 hover:bg-emerald-50',
                      )}
                    >
                      {category.name}
                    </button>
                  )
                })}
                {selected.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => void navigate({ search: (prev) => ({ ...prev, category: undefined, page: undefined }), replace: true })}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-xs font-medium text-stone-500 hover:text-emerald-800"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                    Reset
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <section className="mx-auto max-w-[1280px] px-5 py-10 sm:px-6">
          {items.length === 0 ? (
            <EmptyState
              title="Belum ada amalan yang cocok"
              description="Coba kata kunci lain atau lepaskan filter kategori."
              action={
                <Button
                  variant="secondary"
                  onClick={() => void navigate({ search: {}, replace: true })}
                >
                  Tampilkan semua
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((practice) => (
                  <PracticeCard
                    key={practice.id}
                    practice={practice}
                    saved={savedIds.has(practice.id)}
                  />
                ))}
              </div>
              <div className="mt-8">
                <Pagination
                  total={total}
                  limit={PAGE_SIZE}
                  offset={(page - 1) * PAGE_SIZE}
                  onChange={(offset) => goToPage(Math.floor(offset / PAGE_SIZE) + 1)}
                />
              </div>
            </>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

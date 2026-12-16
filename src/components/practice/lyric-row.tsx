import type { LyricRow } from '@/lib/types'

function splitParts(value: string | null | undefined): string[] {
  if (!value) return []
  return value
    .split('•')
    .map((part) => part.trim())
    .filter(Boolean)
}

export function LyricRowView({
  row,
  showLatin,
  fontSize,
}: {
  row: LyricRow
  showLatin: boolean
  fontSize: number
}) {
  const arabParts = splitParts(row.arab)
  const latinParts = splitParts(row.latin)
  const split = arabParts.length > 1

  return (
    <div className="border-b border-stone-100 py-4 last:border-b-0">
      <div className={split ? 'grid gap-5 sm:grid-cols-2' : ''}>
        {arabParts.map((arab, index) => (
          <div key={`${arab}-${index}`}>
            <p className="arabic text-ink" style={{ fontSize, lineHeight: 1.9 }}>
              {arab}
            </p>
            {showLatin && split && latinParts[index] ? (
              <p className="mt-1.5 text-sm leading-relaxed text-stone-500 italic">{latinParts[index]}</p>
            ) : null}
          </div>
        ))}
      </div>
      {!split && showLatin && latinParts.length > 0 ? (
        <p className="mt-1.5 text-sm leading-relaxed text-stone-500 italic">{latinParts.join(' · ')}</p>
      ) : null}
    </div>
  )
}

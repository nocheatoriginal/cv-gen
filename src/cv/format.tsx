import type { ReactNode } from 'react'
import type { DateFormat, Entry, Lang } from '../types'

const MONTHS: Record<Lang, string[]> = {
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
}
const SHORT: Record<Lang, string[]> = {
  de: ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
}

/** Formats "YYYY-MM" / "YYYY"; anything else is returned verbatim (free text). */
export function formatDate(value: string, fmt: DateFormat, lang: Lang): string {
  const v = value.trim()
  const m = /^(\d{4})-(\d{1,2})$/.exec(v)
  if (!m) return v
  const year = m[1]
  const mi = Math.min(Math.max(parseInt(m[2], 10), 1), 12) - 1
  const mm = String(mi + 1).padStart(2, '0')
  switch (fmt) {
    case 'MM/YYYY':
      return `${mm}/${year}`
    case 'MM.YYYY':
      return `${mm}.${year}`
    case 'MMM YYYY':
      return `${SHORT[lang][mi]} ${year}`
    case 'MMMM YYYY':
      return `${MONTHS[lang][mi]} ${year}`
    case 'YYYY':
      return year
  }
}

type Span = Pick<Entry, 'start' | 'end' | 'current'>

/** All time spans of an entry that have any date, newest first (like the CV itself). */
export function entrySpans(e: Entry): Span[] {
  const key = (p: Span) => `${p.current ? '9999-99' : p.end || p.start}|${p.start}`
  return [e, ...(e.periods ?? [])]
    .filter((p) => p.start.trim() || p.end.trim() || p.current)
    .sort((a, b) => key(b).localeCompare(key(a)))
}

function formatSpan(p: Span, fmt: DateFormat, lang: Lang, present: string): string {
  const s = formatDate(p.start, fmt, lang)
  const end = p.current ? present : formatDate(p.end, fmt, lang)
  if (s && end) return s === end ? s : `${s} – ${end}`
  return s || end
}

/** One formatted string per time span (newest first). */
export function formatRanges(e: Entry, fmt: DateFormat, lang: Lang, present: string): string[] {
  return entrySpans(e).map((p) => formatSpan(p, fmt, lang, present))
}

export function formatRange(e: Entry, fmt: DateFormat, lang: Lang, present: string): string {
  return formatRanges(e, fmt, lang, present).join(', ')
}

export const prettyUrl = (url: string) => url.replace(/^https?:\/\//, '').replace(/\/$/, '')

export const hrefFor = (url: string) => {
  const u = url.trim()
  if (!u) return ''
  if (/^(https?:|mailto:|tel:)/i.test(u)) return u
  if (/^[^\s@]+@[^\s@]+$/.test(u)) return `mailto:${u}`
  return `https://${u}`
}

/** Inline markup: **bold**, *italic*, [text](url) and bare URLs. */
export function inline(text: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\(([^)]+)\)|(https?:\/\/[^\s)]+)/g
  let last = 0
  let m: RegExpExecArray | null
  let k = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    if (m[1] !== undefined) out.push(<strong key={k++}>{m[1]}</strong>)
    else if (m[2] !== undefined) out.push(<em key={k++}>{m[2]}</em>)
    else if (m[3] !== undefined)
      out.push(
        <a key={k++} href={hrefFor(m[4])}>
          {m[3]}
        </a>,
      )
    else if (m[5] !== undefined)
      out.push(
        <a key={k++} href={m[5]}>
          {m[5]}
        </a>,
      )
    last = re.lastIndex
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** Multi-line text → paragraphs and bullet lists ("- ", "• ", "* "). */
export function RichText({ text, className }: { text: string; className?: string }) {
  const lines = text.split('\n')
  const blocks: ReactNode[] = []
  let bullets: string[] = []
  const flush = () => {
    if (bullets.length) {
      blocks.push(
        <ul key={blocks.length}>
          {bullets.map((b, i) => (
            <li key={i}>{inline(b)}</li>
          ))}
        </ul>,
      )
      bullets = []
    }
  }
  for (const raw of lines) {
    const line = raw.trimEnd()
    const b = /^\s*(?:[-•*–])\s+(.*)$/.exec(line)
    if (b) {
      bullets.push(b[1])
      continue
    }
    flush()
    if (line.trim()) blocks.push(<p key={blocks.length}>{inline(line)}</p>)
  }
  flush()
  if (!blocks.length) return null
  return <div className={className ?? 'cv-rich'}>{blocks}</div>
}

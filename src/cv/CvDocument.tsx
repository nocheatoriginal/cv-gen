import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import type { CVDoc, Column } from '../types'
import { fontFamily, templateColumns, templateInfo } from '../defaults'
import { BlockView, Header, sectionBlocks, type Block, type Ctx } from './blocks'
import './cv.css'

const PAGE_H = (297 * 96) / 25.4 // A4 height in CSS px

type PageLayout = Record<Column, string[]>

function readableOn(hex: string): string {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex)
  if (!m) return '#fff'
  const [r, g, b] = [m[1], m[2], m[3]].map((x) => {
    const c = parseInt(x, 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return L > 0.45 ? '#1d1d1f' : '#ffffff'
}

export function useCvStructure(doc: CVDoc) {
  return useMemo(() => {
    const t = templateInfo(doc.design.template)
    const singleColumn = !t.twoColumn
    const columns: Column[] = singleColumn ? ['main'] : templateColumns(t.id)
    const base = { doc, singleColumn }
    const blocks: Record<Column, Block[]> = { main: [], side: [] }
    if (singleColumn) {
      blocks.main = sectionBlocks(doc.sections, base, 'main')
    } else {
      blocks.main = sectionBlocks(
        doc.sections.filter((s) => s.column === 'main'),
        base,
        'main',
      )
      blocks.side = sectionBlocks(
        doc.sections.filter((s) => s.column === 'side'),
        base,
        'side',
      )
    }
    const hasHeader = !t.profileInSide
    if (!hasHeader) blocks.side.unshift({ key: 'profile', type: 'profile' })
    if (doc.signature.visible) blocks.main.push({ key: 'signature', type: 'signature' })
    const byKey = new Map<string, Block>()
    for (const c of columns) for (const b of blocks[c]) byKey.set(b.key, b)
    return { columns, blocks, byKey, singleColumn, hasHeader }
  }, [doc])
}

export function pageStyle(doc: CVDoc): { className: string; style: CSSProperties } {
  const d = doc.design
  const className = [
    'cv-page',
    templateInfo(d.template).base ? `tpl-${templateInfo(d.template).base}` : '',
    `tpl-${d.template}`,
    `hs-${d.headingStyle}`,
    d.uppercaseHeadings ? 'hs-upper' : '',
    `sk-${d.skillStyle}`,
    d.highlightSummary ? 'hl-summary' : '',
    d.linkUnderline ? '' : 'no-ul',
    d.showIcons ? '' : 'no-icons',
    doc.basics.photoVisible ? 'has-photo' : '',
  ]
    .filter(Boolean)
    .join(' ')
  const style = {
    '--accent': d.accent,
    '--on-accent': readableOn(d.accent),
    '--side-bg': d.sidebarBg,
    '--on-side': readableOn(d.sidebarBg),
    '--body-font': fontFamily(d.bodyFont),
    '--head-font': fontFamily(d.headingFont),
    '--fs': `${d.fontSize}pt`,
    '--lh': d.lineHeight,
    '--m': `${d.margin}mm`,
    '--sg': `${d.sectionGap}mm`,
    '--eg': `${d.entryGap}mm`,
    '--side-w': `${d.sideWidth}%`,
    '--photo': `${d.photoSize}mm`,
  } as CSSProperties
  return { className, style }
}

interface PagesProps {
  doc: CVDoc
  pages: PageLayout[]
  selected?: string | null
  onSelect?: (id: string) => void
  /** index of the first page in `pages` (header only on page 0) */
  offset?: number
}

function Pages({ doc, pages, selected, onSelect, offset = 0 }: PagesProps) {
  const s = useCvStructure(doc)
  const { className, style } = pageStyle(doc)
  return (
    <>
      {pages.map((p, i) => (
        <div key={i} className={className} style={style} lang={doc.lang}>
          {i + offset === 0 && s.hasHeader && (
            <div
              className={`cv-header-wrap ${selected === 'basics' ? 'is-selected' : ''}`}
              data-label="Grunddaten"
              onClick={onSelect ? () => onSelect('basics') : undefined}
            >
              <Header doc={doc} />
            </div>
          )}
          <div className="cv-cols">
            {s.columns.map((c) => {
              const ctx: Ctx = { doc, column: c, singleColumn: s.singleColumn }
              return (
                <div key={c} className={`cv-col cv-col-${c}`}>
                  {p[c].map((key, j) => {
                    const b = s.byKey.get(key)
                    if (!b) return null
                    return (
                      <BlockView
                        key={key}
                        block={b}
                        ctx={ctx}
                        first={j === 0}
                        selected={selected}
                        onSelect={onSelect}
                      />
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </>
  )
}

/** Renders every block once, unpaginated, off-screen, to measure heights. */
function Measure({ doc, measureRef }: { doc: CVDoc; measureRef: React.RefObject<HTMLDivElement | null> }) {
  const s = useCvStructure(doc)
  const all: PageLayout = {
    main: s.blocks.main.map((b) => b.key),
    side: s.blocks.side.map((b) => b.key),
  }
  return createPortal(
    <div className="cv-measure" ref={measureRef} aria-hidden>
      <Pages doc={doc} pages={[all]} />
    </div>,
    document.body,
  )
}

function paginate(root: HTMLElement, s: ReturnType<typeof useCvStructure>): PageLayout[] {
  const page = root.querySelector<HTMLElement>('.cv-page')
  if (!page) return []
  const pageTop = page.getBoundingClientRect().top
  const pages: PageLayout[] = []
  const ensure = (i: number) => {
    while (pages.length <= i) pages.push({ main: [], side: [] })
  }
  ensure(0)
  for (const c of s.columns) {
    const col = page.querySelector<HTMLElement>(`.cv-col-${c}`)
    if (!col) continue
    const cs = getComputedStyle(col)
    const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)
    // space above the column on page 1 (header incl. margins)
    const headerH = col.getBoundingClientRect().top - pageTop
    const cap = (i: number) => PAGE_H - pad - (i === 0 ? headerH : 0) - 0.5
    let pi = 0
    let used = 0
    for (const b of s.blocks[c]) {
      const el = col.querySelector<HTMLElement>(`[data-key="${CSS.escape(b.key)}"]`)
      const h = el ? el.getBoundingClientRect().height : 0
      const pt = el ? parseFloat(getComputedStyle(el).paddingTop) : 0
      ensure(pi)
      const isFirst = pages[pi][c].length === 0
      let need = isFirst ? h - pt : h
      if (!isFirst && used + need > cap(pi)) {
        pi++
        ensure(pi)
        used = 0
        need = h - pt
      }
      pages[pi][c].push(b.key)
      used += need
    }
  }
  return pages
}

/** Measures a document off-screen and splits it into A4 pages. */
function usePagination(doc: CVDoc) {
  const s = useCvStructure(doc)
  const measureRef = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState<PageLayout[] | null>(null)
  const sRef = useRef(s)
  sRef.current = s

  const run = useCallback(() => {
    const root = measureRef.current
    if (!root) return
    const next = paginate(root, sRef.current)
    setPages((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
  }, [])

  useLayoutEffect(run, [s, run])

  useEffect(() => {
    let alive = true
    document.fonts.ready.then(() => alive && run())
    const onLoad = () => run()
    document.fonts.addEventListener('loadingdone', onLoad)
    return () => {
      alive = false
      document.fonts.removeEventListener('loadingdone', onLoad)
    }
  }, [run])

  // Re-measure once the photo / signature has decoded.
  useEffect(() => {
    for (const src of [doc.basics.photo, doc.signature.image]) {
      if (!src) continue
      const img = new Image()
      img.onload = () => run()
      img.src = src
    }
  }, [doc.basics.photo, doc.signature.image, run])

  const fallback: PageLayout[] = [{ main: s.blocks.main.map((b) => b.key), side: s.blocks.side.map((b) => b.key) }]
  return { pages: pages ?? fallback, measure: <Measure doc={doc} measureRef={measureRef} /> }
}

/**
 * Preview + hidden print copy. Pages are laid out by measuring each block,
 * so the preview shows exactly what the PDF will contain.
 */
export function CvDocument({
  doc,
  selected,
  onSelect,
  onPageCount,
}: {
  doc: CVDoc
  selected?: string | null
  onSelect?: (id: string) => void
  onPageCount?: (n: number) => void
}) {
  const { pages: shown, measure } = usePagination(doc)

  useEffect(() => {
    onPageCount?.(shown.length)
  }, [shown.length, onPageCount])

  return (
    <>
      {measure}
      <div className="cv-pages">
        {shown.map((p, i) => (
          <div className="cv-page-shell" key={i}>
            <div className="cv-page-label">
              Seite {i + 1} von {shown.length} · A4
            </div>
            <Pages doc={doc} pages={[p]} offset={i} selected={selected} onSelect={onSelect} />
          </div>
        ))}
      </div>
      {createPortal(
        <div className="print-root">
          <Pages doc={doc} pages={shown} />
        </div>,
        document.body,
      )}
    </>
  )
}

function BundleDoc({ doc, onPageCount }: { doc: CVDoc; onPageCount: (id: string, n: number) => void }) {
  const { pages, measure } = usePagination(doc)
  useEffect(() => onPageCount(doc.id, pages.length), [doc.id, pages.length, onPageCount])
  return (
    <div className="print-doc">
      {measure}
      <Pages doc={doc} pages={pages} />
    </div>
  )
}

/**
 * Print copy of several documents one after another. While mounted it is laid
 * out in the background; `html.print-bundle` makes the print use it instead of
 * the active document.
 */
export function PrintBundle({ docs, onPageCount }: { docs: CVDoc[]; onPageCount: (id: string, n: number) => void }) {
  return createPortal(
    <div className="print-root print-bundle-root">
      {docs.map((d) => (
        <BundleDoc key={d.id} doc={d} onPageCount={onPageCount} />
      ))}
    </div>,
    document.body,
  )
}

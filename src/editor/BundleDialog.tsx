import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Printer, X } from 'lucide-react'
import type { CVDoc } from '../types'
import { PrintBundle } from '../cv/CvDocument'
import { usePref } from '../store'
import { fileBase } from './FilesTab'
import { useModalKeys } from './ui'

interface Choice {
  id: string
  on: boolean
}

/** Saved order + selection, completed with documents created since. */
function useChoices(docs: CVDoc[], activeId: string) {
  const [saved, setSaved] = usePref<Choice[]>('bundle', [])
  const choices = useMemo(() => {
    const known = saved.filter((c) => docs.some((d) => d.id === c.id))
    // first use (or every saved variant deleted since): preselect the open
    // document and the variants in the other language(s)
    const first = !known.length
    const lang = docs.find((x) => x.id === activeId)?.lang
    const fresh = docs
      .filter((d) => !known.some((c) => c.id === d.id))
      .map((d) => ({ id: d.id, on: first && (d.id === activeId || d.lang !== lang) }))
    const list = [...known, ...fresh]
    if (first) list.sort((a, b) => (a.id === activeId ? -1 : b.id === activeId ? 1 : 0))
    return list
  }, [saved, docs, activeId])
  return [choices, setSaved] as const
}

export function bundleFileName(docs: CVDoc[]) {
  if (!docs.length) return 'Lebenslauf'
  const langs = docs.map((d) => d.lang.toUpperCase())
  return `${fileBase(docs[0])}_${langs.join('_')}`
}

export function BundleDialog({ docs, activeId, onClose }: { docs: CVDoc[]; activeId: string; onClose: () => void }) {
  const [choices, setChoices] = useChoices(docs, activeId)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const onPageCount = useCallback((id: string, n: number) => setCounts((c) => (c[id] === n ? c : { ...c, [id]: n })), [])

  const byId = (id: string) => docs.find((d) => d.id === id)!
  const selected = choices.filter((c) => c.on).map((c) => byId(c.id))
  const total = selected.reduce((n, d) => n + (counts[d.id] ?? 1), 0)

  const toggle = (id: string) => setChoices(choices.map((c) => (c.id === id ? { ...c, on: !c.on } : c)))
  const move = (i: number, dir: -1 | 1) => {
    const list = choices.slice()
    const j = i + dir
    if (j < 0 || j >= list.length) return
    ;[list[i], list[j]] = [list[j], list[i]]
    setChoices(list)
  }

  const print = () => {
    if (!selected.length) return
    const root = document.documentElement
    const prev = document.title
    document.title = bundleFileName(selected) // Chrome suggests the title as file name
    root.classList.add('print-bundle')
    // afterprint only: in some browsers print() returns before the dialog closes
    const done = () => {
      root.classList.remove('print-bundle')
      document.title = prev
      window.removeEventListener('afterprint', done)
    }
    window.addEventListener('afterprint', done)
    window.print()
  }
  // never leave the bundle layout active after the dialog is gone
  useEffect(() => () => document.documentElement.classList.remove('print-bundle'), [])
  useModalKeys(onClose, print)

  return (
    <div className="modal-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-wide" role="dialog" aria-label="Varianten zu einem PDF kombinieren">
        <div className="modal-head">
          <div>
            <span className="eyebrow">Export</span>
            <h3>Varianten kombinieren</h3>
          </div>
          <button className="icon-btn" onClick={onClose} title="Schließen">
            <X size={18} />
          </button>
        </div>
        <p className="muted small">
          Wähle die Varianten für ein gemeinsames PDF und lege mit den Pfeilen die Reihenfolge fest. Jede Variante beginnt auf
          einer neuen Seite.
        </p>

        <ol className="bundle-list">
          {choices.map((c, i) => {
            const d = byId(c.id)
            return (
              <li key={c.id} className={`bundle-item ${c.on ? 'on' : ''}`}>
                <label className="bundle-main">
                  <input type="checkbox" checked={c.on} onChange={() => toggle(c.id)} />
                  <span className="bundle-pos mono">{c.on ? selected.indexOf(d) + 1 : '–'}</span>
                  <span className="variant-text">
                    <span className="variant-name pii">{d.name}</span>
                    <small>
                      <span className="lang-badge">{d.lang.toUpperCase()}</span>{' '}
                      {c.on && counts[d.id] ? `${counts[d.id]} ${counts[d.id] === 1 ? 'Seite' : 'Seiten'}` : ''}
                    </small>
                  </span>
                </label>
                <button className="icon-btn" title="Nach oben" disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp size={16} />
                </button>
                <button className="icon-btn" title="Nach unten" disabled={i === choices.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDown size={16} />
                </button>
              </li>
            )
          })}
        </ol>

        <p className="field-hint">
          Dateiname: <span className="pii">{bundleFileName(selected)}.pdf</span>
        </p>

        <div className="modal-actions">
          <span className="muted small bundle-total">
            {selected.length} {selected.length === 1 ? 'Variante' : 'Varianten'} · {total} {total === 1 ? 'Seite' : 'Seiten'}
          </span>
          <span className="spacer" />
          <button className="btn ghost" onClick={onClose}>
            Abbrechen
          </button>
          <button className="btn primary" disabled={!selected.length} onClick={print}>
            <Printer size={16} /> PDF erstellen
          </button>
        </div>
      </div>
      <PrintBundle docs={selected} onPageCount={onPageCount} />
    </div>
  )
}

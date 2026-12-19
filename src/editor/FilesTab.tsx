import { useRef, useState } from 'react'
import { Check, Copy, Download, FilePlus2, FileText, Languages, Layers, Printer, Trash2, Upload } from 'lucide-react'
import type { CVDoc } from '../types'
import { blankDoc, normalizeDoc, translateHeadings, uid } from '../defaults'
import { CV_FOLDER, toDataUrl, type DocsApi } from '../store'

export function downloadJson(doc: CVDoc) {
  return toDataUrl(doc.basics.photo).then((photo) => {
    const data = { ...doc, basics: { ...doc.basics, photo } }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${fileBase(doc)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  })
}

export function fileBase(doc: CVDoc) {
  const prefix = doc.lang === 'en' ? 'CV' : 'Lebenslauf'
  const name = doc.basics.name.trim().replace(/\s+/g, '_') || doc.name.replace(/\s+/g, '_')
  return `${prefix}_${name}`.replace(/[^\p{L}\p{N}_.-]/gu, '')
}

export function printPdf(doc: CVDoc) {
  const prev = document.title
  document.title = fileBase(doc) // Chrome uses the title as default PDF file name
  window.print()
  setTimeout(() => (document.title = prev), 500)
}

const fmt = (t: number) => new Date(t).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })

export function FilesTab({ api, onAdd, onBundle }: { api: DocsApi; onAdd: (d: CVDoc) => void; onBundle: () => void }) {
  const { doc } = api
  const fileRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)

  const importFile = async (f: File | undefined) => {
    if (!f) return
    try {
      const parsed = JSON.parse(await f.text()) as CVDoc
      if (!parsed || typeof parsed !== 'object' || !parsed.basics || !Array.isArray(parsed.sections))
        throw new Error('Keine gültige Lebenslauf-Datei.')
      onAdd(normalizeDoc({ ...parsed, id: uid(), name: parsed.name || f.name.replace(/\.json$/, '') }))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  const duplicate = (d: CVDoc, toLang?: 'de' | 'en') => {
    const copy = structuredClone(d)
    onAdd({
      ...(toLang ? translateHeadings(copy, toLang) : copy),
      id: uid(),
      name: toLang ? `${d.name} (${toLang.toUpperCase()})` : `${d.name} (Kopie)`,
      updatedAt: Date.now(),
    })
  }

  return (
    <div className="panel-body">
      <span className="eyebrow">Ablage</span>
      <h2 className="panel-title">Dateien</h2>

      <section className="group">
        <h3 className="group-title">Varianten ({api.docs.length})</h3>
        <p className="muted small">
          Jede Variante liegt als eigene Datei im Ordner <code>{CV_FOLDER}</code> und wird beim nächsten Start wieder geladen.
        </p>
        <ul className="variant-list">
          {api.docs.map((d) => {
            const on = d.id === doc.id
            return (
              <li key={d.id} className={`variant ${on ? 'on' : ''}`}>
                <button className="variant-main" onClick={() => api.activate(d.id)} title={on ? 'Wird gerade bearbeitet' : 'Öffnen'}>
                  <FileText size={16} />
                  <span className="variant-text">
                    <span className="variant-name pii">{d.name}</span>
                    <small>
                      <span className="lang-badge">{d.lang.toUpperCase()}</span> {fmt(d.updatedAt)}
                    </small>
                  </span>
                  {on && <Check size={16} className="variant-check" />}
                </button>
                <button className="icon-btn" title="Duplizieren" onClick={() => duplicate(d)}>
                  <Copy size={15} />
                </button>
                <button className="icon-btn" title="Als JSON herunterladen" onClick={() => downloadJson(d)}>
                  <Download size={15} />
                </button>
                <button
                  className="icon-btn danger"
                  title="Löschen"
                  onClick={() => confirm(`„${d.name}“ endgültig löschen? Die Datei wird aus ${CV_FOLDER} entfernt.`) && api.remove(d.id)}
                >
                  <Trash2 size={15} />
                </button>
              </li>
            )
          })}
        </ul>
        <div className="grid-2">
          <button className="btn" onClick={() => duplicate(doc, doc.lang === 'de' ? 'en' : 'de')}>
            <Languages size={15} /> {doc.lang === 'de' ? 'Englische' : 'Deutsche'} Variante
          </button>
          <button className="btn" onClick={() => onAdd(blankDoc(doc.lang))}>
            <FilePlus2 size={15} /> Neu (leer)
          </button>
        </div>
      </section>

      <section className="group">
        <h3 className="group-title">PDF</h3>
        <p className="muted small">
          Öffnet den Druckdialog. Wähle dort <b>„Als PDF speichern“</b>. Format und Ränder sind schon richtig eingestellt; „Kopf- und Fußzeilen“
          sollte aus sein. Links bleiben klickbar.
        </p>
        <button className="btn primary full" onClick={() => printPdf(doc)}>
          <Printer size={16} /> PDF herunterladen
        </button>
        <button className="btn full" onClick={onBundle} disabled={api.docs.length < 2} title="z. B. Deutsch und Englisch in einem PDF">
          <Layers size={16} /> Kombiniertes PDF drucken …
        </button>
      </section>

      <section className="group">
        <h3 className="group-title">Import & Export</h3>
        <p className="muted small">JSON-Dateien enthalten Inhalt, Foto und Design – z. B. für Backups oder einen anderen Rechner.</p>
        <div className="grid-2">
          <button className="btn" onClick={() => downloadJson(doc)}>
            <Download size={16} /> Exportieren
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> Importieren
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            importFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        {error && <p className="c-error small">{error}</p>}
      </section>
    </div>
  )
}

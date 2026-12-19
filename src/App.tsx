import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  Languages,
  Layers,
  Maximize2,
  Minus,
  Moon,
  Plus,
  Redo2,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
} from 'lucide-react'
import { CV_FOLDER, useDocs, usePref, type DocsApi } from './store'
import { blankDoc, sampleDoc, translateHeadings, uid } from './defaults'
import { CvDocument } from './cv/CvDocument'
import { WriteTab } from './editor/WriteTab'
import { DesignTab } from './editor/DesignTab'
import { CheckTab } from './editor/CheckTab'
import { downloadJson, FilesTab, printPdf } from './editor/FilesTab'
import { Popover } from './editor/ui'
import { BundleDialog } from './editor/BundleDialog'
import type { CVDoc } from './types'

type Tab = 'write' | 'design' | 'check' | 'files'
const TABS: { id: Tab; label: string }[] = [
  { id: 'write', label: 'Schreiben' },
  { id: 'design', label: 'Design' },
  { id: 'check', label: 'Prüfung' },
  { id: 'files', label: 'Dateien' },
]

const PAGE_W_PX = (210 * 96) / 25.4

export default function App() {
  const api = useDocs()
  if (!api.ready) return <div className="loading mono">Lade Lebensläufe …</div>
  return <Editor api={api} />
}

function Editor({ api }: { api: DocsApi }) {
  const { doc, update } = api
  const [tab, setTab] = useState<Tab>('write')
  const [view, setView] = useState<string>('list')
  const [pages, setPages] = useState(1)
  const [zoom, setZoom] = usePref('zoom', 0.85)
  const [theme, setTheme] = usePref<'dark' | 'light'>('theme', 'dark')
  const [privacy, setPrivacy] = usePref('privacy', false)
  const [docMenu, setDocMenu] = useState(false)
  const [pdfMenu, setPdfMenu] = useState(false)
  const [bundle, setBundle] = useState(false)
  const previewRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.classList.toggle('light', theme === 'light')
  }, [theme])

  useEffect(() => {
    document.documentElement.classList.toggle('privacy', privacy)
  }, [privacy])

  // reset editor view when the active document changes
  useEffect(() => setView('list'), [doc.id])
  // if the open section disappears (deleted/undo), go back
  useEffect(() => {
    if (view !== 'list' && view !== 'basics' && view !== 'signature' && !doc.sections.some((s) => s.id === view)) setView('list')
  }, [doc.sections, view])

  const fit = useCallback(() => {
    const el = previewRef.current
    if (!el) return
    const z = Math.min(1.4, Math.max(0.3, (el.clientWidth - 64) / PAGE_W_PX))
    setZoom(Math.round(z * 100) / 100)
  }, [setZoom])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && !e.altKey && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) api.redo()
        else api.undo()
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        api.redo()
      } else if (mod && e.key.toLowerCase() === 'p') {
        e.preventDefault()
        printPdf(doc)
      } else if (e.ctrlKey && e.shiftKey && e.code === 'KeyH') {
        e.preventDefault()
        setPrivacy((p) => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [api, doc, setPrivacy])

  const select = useCallback((id: string) => {
    setTab('write')
    setView(id)
  }, [])

  const selected = tab === 'write' && view !== 'list' ? view : null

  const addDoc = (d: CVDoc) => {
    api.add(d)
    setDocMenu(false)
    setTab('write')
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="tb-left">
          <img className="brand-mark" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%234aa3f5'/%3E%3Cpath d='M9 10h14M9 16h14M9 22h9' stroke='%23fff' stroke-width='2.6' stroke-linecap='round'/%3E%3C/svg%3E" alt="" />
          <div className="doc-title-wrap">
            <button className="doc-title" onClick={() => setDocMenu((v) => !v)}>
              <span className="pii">{doc.name}</span>
              <ChevronDown size={16} />
            </button>
            <div className="doc-status">
              {api.saveError ? (
                <span className="c-error">Nicht gespeichert</span>
              ) : api.saving ? (
                'Speichert …'
              ) : (
                <span title={`Gespeichert im Ordner ${CV_FOLDER}`}>Gespeichert</span>
              )} · {pages}{' '}
              {pages === 1 ? 'Seite' : 'Seiten'} · {doc.lang === 'de' ? 'Deutsch' : 'English'}
            </div>
            <Popover open={docMenu} onClose={() => setDocMenu(false)} className="doc-menu">
              <div className="menu-label">Umbenennen</div>
              <input
                className="input pii"
                value={doc.name}
                onChange={(e) => api.rename(doc.id, e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && setDocMenu(false)}
              />
              <div className="menu-label">Meine Lebensläufe</div>
              <div className="doc-list">
                {api.docs.map((d) => (
                  <div key={d.id} className={`doc-item ${d.id === doc.id ? 'on' : ''}`}>
                    <button
                      className="doc-item-main"
                      onClick={() => {
                        api.activate(d.id)
                        setDocMenu(false)
                      }}
                    >
                      <FileText size={15} />
                      <span>
                        <span className="pii">{d.name}</span>
                        <small>
                          {d.lang.toUpperCase()} · {new Date(d.updatedAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}
                        </small>
                      </span>
                      {d.id === doc.id && <Check size={15} />}
                    </button>
                    <button
                      className="icon-btn danger"
                      title="Löschen"
                      onClick={() => {
                        if (confirm(`„${d.name}“ endgültig löschen?`)) api.remove(d.id)
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="menu-sep" />
              <button className="menu-item" onClick={() => addDoc({ ...structuredClone(doc), id: uid(), name: `${doc.name} (Kopie)`, updatedAt: Date.now() })}>
                <Copy size={15} /> Duplizieren
              </button>
              <button
                className="menu-item"
                onClick={() =>
                  addDoc({
                    ...translateHeadings(structuredClone(doc), doc.lang === 'de' ? 'en' : 'de'),
                    id: uid(),
                    name: `${doc.name} (${doc.lang === 'de' ? 'EN' : 'DE'})`,
                    updatedAt: Date.now(),
                  })
                }
              >
                <Languages size={15} /> Als {doc.lang === 'de' ? 'englische' : 'deutsche'} Variante duplizieren
              </button>
              <button className="menu-item" onClick={() => addDoc(blankDoc('de'))}>
                <FilePlus2 size={15} /> Neuer leerer Lebenslauf
              </button>
              <button className="menu-item" onClick={() => addDoc(blankDoc('en'))}>
                <FilePlus2 size={15} /> New blank resume (English)
              </button>
              <button className="menu-item" onClick={() => addDoc({ ...sampleDoc(), name: 'Beispiel' })}>
                <Sparkles size={15} /> Beispiel laden
              </button>
            </Popover>
          </div>
        </div>

        <nav className="tabs" aria-label="Bereiche">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>

        <div className="tb-right">
          <div className="icon-group">
            <button className="icon-btn" title="Rückgängig (⌘Z)" disabled={!api.canUndo} onClick={api.undo}>
              <Undo2 size={17} />
            </button>
            <button className="icon-btn" title="Wiederholen (⌘⇧Z)" disabled={!api.canRedo} onClick={api.redo}>
              <Redo2 size={17} />
            </button>
          </div>
          <div className="icon-group">
            <button
              className={`icon-btn ${privacy ? 'active' : ''}`}
              title={privacy ? 'Daten wieder anzeigen (⌃⇧H)' : 'Daten unkenntlich machen – Sichtschutz für unterwegs (⌃⇧H)'}
              aria-pressed={privacy}
              onClick={() => setPrivacy(!privacy)}
            >
              {privacy ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
            <button
              className="icon-btn"
              title={theme === 'dark' ? 'Helles Design' : 'Dunkles Design'}
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
          <div className="split-btn">
            <button className="btn primary" onClick={() => printPdf(doc)} title="Druckdialog → „Als PDF speichern“ (⌘P)">
              <Download size={16} /> PDF herunterladen
            </button>
            <button className="btn primary caret" onClick={() => setPdfMenu((v) => !v)} aria-label="Weitere Export-Optionen">
              <ChevronDown size={16} />
            </button>
            <Popover open={pdfMenu} onClose={() => setPdfMenu(false)} align="right" className="pdf-menu">
              <button
                className="menu-item"
                onClick={() => {
                  setPdfMenu(false)
                  printPdf(doc)
                }}
              >
                <Download size={16} />
                <span className="menu-text">
                  PDF drucken
                  <small>Druckdialog → „Als PDF speichern“</small>
                </span>
                <kbd className="menu-kbd">⌘P</kbd>
              </button>
              <button
                className="menu-item"
                onClick={() => {
                  setPdfMenu(false)
                  setBundle(true)
                }}
              >
                <Layers size={16} />
                <span className="menu-text">
                  Kombiniertes PDF drucken …
                  <small>Mehrere Varianten in einer Datei</small>
                </span>
              </button>
              <button
                className="menu-item"
                onClick={() => {
                  setPdfMenu(false)
                  downloadJson(doc)
                }}
              >
                <FileText size={16} />
                <span className="menu-text">
                  JSON-Backup
                  <small>Daten dieser Variante sichern</small>
                </span>
              </button>
            </Popover>
          </div>
        </div>
      </header>

      {bundle && <BundleDialog docs={api.docs} activeId={doc.id} onClose={() => setBundle(false)} />}
      {api.saveError && <div className="banner c-error">{api.saveError}</div>}
      {privacy && (
        <div className="privacy-banner">
          <EyeOff size={14} /> Sichtschutz aktiv – persönliche Daten sind unkenntlich. Der PDF-Export ist davon nicht betroffen.
        </div>
      )}

      <div className="workspace">
        <aside className="panel">
          {tab === 'write' && <WriteTab doc={doc} update={update} view={view} setView={setView} />}
          {tab === 'design' && <DesignTab doc={doc} update={update} />}
          {tab === 'check' && <CheckTab doc={doc} pages={pages} open={(t) => select(t === 'list' ? 'list' : t)} />}
          {tab === 'files' && <FilesTab api={api} onAdd={api.add} onBundle={() => setBundle(true)} />}
        </aside>

        <main className="preview" ref={previewRef} onClick={(e) => e.target === e.currentTarget && tab === 'write' && setView('list')}>
          <div className="preview-zoom" style={{ zoom }}>
            <CvDocument doc={doc} selected={selected} onSelect={select} onPageCount={setPages} />
          </div>
          <div className="zoom-ctl">
            <button className="icon-btn" title="Verkleinern" onClick={() => setZoom(Math.max(0.3, Math.round((zoom - 0.1) * 10) / 10))}>
              <Minus size={16} />
            </button>
            <button className="zoom-val mono" title="Auf 100 % setzen" onClick={() => setZoom(1)}>
              {Math.round(zoom * 100)}%
            </button>
            <button className="icon-btn" title="Vergrößern" onClick={() => setZoom(Math.min(2, Math.round((zoom + 0.1) * 10) / 10))}>
              <Plus size={16} />
            </button>
            <button className="icon-btn" title="An Breite anpassen" onClick={fit}>
              <Maximize2 size={15} />
            </button>
          </div>
        </main>
      </div>
    </div>
  )
}

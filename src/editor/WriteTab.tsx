import { useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  ImagePlus,
  PanelLeft,
  PanelRight,
  Pencil,
  PenLine,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import type { CVDoc, Column, ContactIcon, CustomField, Entry, Period, Section, SectionPreset, SkillItem } from '../types'
import { newEntry, newSection, newSkill, HEADING_SUGGESTIONS, PRESET_INFO, templateColumns, TEMPLATES, uid } from '../defaults'
import { CONTACT_ICONS, SECTION_ICONS } from '../cv/icons'
import { formatRange } from '../cv/format'
import { PhotoDialog } from './PhotoDialog'
import { SignatureEditor } from './Signature'
import { Field, IconButton, moveById, Popover, TextArea, TextInput, useSortable } from './ui'

type Update = (fn: (d: CVDoc) => CVDoc, key?: string) => void

interface Props {
  doc: CVDoc
  update: Update
  view: string // 'list' | 'basics' | sectionId
  setView: (v: string) => void
}

export function WriteTab({ doc, update, view, setView }: Props) {
  if (view === 'basics') return <BasicsEditor doc={doc} update={update} back={() => setView('list')} />
  if (view === 'signature') return <SignatureEditor doc={doc} update={update} back={() => setView('list')} />
  const section = doc.sections.find((s) => s.id === view)
  if (section) return <SectionEditor doc={doc} section={section} update={update} back={() => setView('list')} />
  return <SectionList doc={doc} update={update} open={setView} />
}

/* =============================== overview =============================== */

function SectionList({ doc, update, open }: { doc: CVDoc; update: Update; open: (id: string) => void }) {
  const [adding, setAdding] = useState(false)
  const twoCol = TEMPLATES.find((t) => t.id === doc.design.template)?.twoColumn
  const columns: Column[] = templateColumns(doc.design.template)
  const dnd = useSortable((id, t) =>
    update((d) => {
      const group = twoCol ? (t.group as Column) : null
      let sections = group ? d.sections.map((s) => (s.id === id ? { ...s, column: group } : s)) : d.sections
      let beforeId = t.beforeId
      if (beforeId === null && group) {
        // end of a column = right after the last section of that column
        const rest = sections.filter((s) => s.id !== id)
        const last = rest.map((s) => s.column).lastIndexOf(group)
        beforeId = last >= 0 && last + 1 < rest.length ? rest[last + 1].id : null
      }
      sections = moveById(sections, id, beforeId)
      return { ...d, sections }
    }),
  )
  const setSection = (id: string, patch: Partial<Section>) =>
    update((d) => ({ ...d, sections: d.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)) }))

  const add = (preset: SectionPreset) => {
    const s = newSection(preset, doc.lang)
    if (s.kind === 'entries') s.entries = [newEntry()]
    if (s.kind === 'skills') s.skills = [newSkill()]
    update((d) => ({ ...d, sections: [...d.sections, s] }))
    setAdding(false)
    open(s.id)
  }

  const renderRow = (s: Section) => {
          const Icon = SECTION_ICONS[s.preset]
          const count =
            s.kind === 'entries'
              ? s.entries.length
              : s.kind === 'skills'
                ? s.skills.length
                : s.kind === 'tags'
                  ? s.tags.length
                  : null
          return (
            <li key={s.id} {...dnd.item(s.id, true)}>
              <div className={`card-row ${s.visible ? '' : 'is-hidden'}`} onClick={() => open(s.id)} role="button" tabIndex={0}>
                {dnd.handle(s.id)}
                <span className="row-icon">
                  <Icon size={16} />
                </span>
                <span className="row-main">
                  <span className="row-title">{s.title || PRESET_INFO[s.preset].de}</span>
                  <span className="row-sub">
                    {PRESET_INFO[s.preset].de}
                    {count != null ? ` · ${count} ${count === 1 ? 'Eintrag' : 'Einträge'}` : ''}
                  </span>
                </span>
                {twoCol && (
                  <button
                    type="button"
                    className="col-pill"
                    title="Spalte wechseln"
                    onClick={(e) => {
                      e.stopPropagation()
                      setSection(s.id, { column: s.column === 'side' ? 'main' : 'side' })
                    }}
                  >
                    {s.column === 'side' ? <PanelLeft size={13} /> : <PanelRight size={13} />}
                    {s.column === 'side' ? 'Seite' : 'Haupt'}
                  </button>
                )}
                <IconButton
                  title={s.visible ? 'Ausblenden' : 'Einblenden'}
                  onClick={() => setSection(s.id, { visible: !s.visible })}
                >
                  {s.visible ? <Eye size={16} /> : <EyeOff size={16} />}
                </IconButton>
              </div>
            </li>
          )
  }

  return (
    <div className="panel-body">
      <span className="eyebrow">Inhalt</span>
      <h2 className="panel-title">Abschnitte</h2>
      <p className="muted small">
        Klicke einen Abschnitt an, um ihn zu bearbeiten. Ziehe ihn, um die Reihenfolge zu ändern
        {twoCol ? ' – auch in die andere Spalte.' : '.'}
      </p>

      <button className="card-row basics-row" onClick={() => open('basics')}>
        {doc.basics.photo ? (
          <img className="row-thumb pii-img" src={doc.basics.photo} alt="" />
        ) : (
          <span className="row-icon">
            <ImagePlus size={16} />
          </span>
        )}
        <span className="row-main">
          <span className="row-title">Grunddaten</span>
          <span className="row-sub pii">{[doc.basics.name, doc.basics.title].filter(Boolean).join(' · ') || 'Name, Foto, Kontakt'}</span>
        </span>
        <ChevronRight size={16} className="row-chev" />
      </button>

      {twoCol ? (
        <div className="col-groups" data-sort-root>
          {columns.map((c, ci) => {
            const list = doc.sections.filter((s) => s.column === c)
            return (
              <div key={c} className="col-group">
                <div className="col-group-head">
                  {ci === 0 ? <PanelLeft size={14} /> : <PanelRight size={14} />}
                  {ci === 0 ? 'Linke' : 'Rechte'} Spalte
                  <span>{c === 'side' ? 'schmal' : 'breit'}</span>
                </div>
                <ul className="sortable" {...dnd.zone(c)}>
                  {list.map(renderRow)}
                  {!list.length && <li className="zone-empty">Abschnitt hierher ziehen</li>}
                </ul>
              </div>
            )
          })}
        </div>
      ) : (
        <ul className="sortable" data-sort-root>
          {doc.sections.map(renderRow)}
        </ul>
      )}

      <button className={`card-row basics-row sig-row ${doc.signature.visible ? '' : 'is-hidden'}`} onClick={() => open('signature')}>
        <span className="row-icon">
          <PenLine size={16} />
        </span>
        <span className="row-main">
          <span className="row-title">Unterschrift</span>
          <span className="row-sub">
            {doc.signature.visible
              ? [doc.signature.image ? 'Digital unterschrieben' : 'Leere Linie', doc.signature.place].filter(Boolean).join(' · ')
              : 'Ausgeblendet – Ort, Datum und Unterschrift'}
          </span>
        </span>
        <ChevronRight size={16} className="row-chev" />
      </button>

      <div className="add-wrap">
        <button className="btn dashed full" onClick={() => setAdding((v) => !v)}>
          <Plus size={16} /> Abschnitt hinzufügen
        </button>
        <Popover open={adding} onClose={() => setAdding(false)} className="add-menu">
          {(Object.keys(PRESET_INFO) as SectionPreset[]).map((p) => {
            const Icon = SECTION_ICONS[p]
            return (
              <button key={p} className="menu-item" onClick={() => add(p)}>
                <Icon size={16} />
                <span>
                  <strong>{PRESET_INFO[p][doc.lang]}</strong>
                  <small>{PRESET_INFO[p].hint}</small>
                </span>
              </button>
            )
          })}
        </Popover>
      </div>
    </div>
  )
}

function Crumb({ back }: { back: () => void }) {
  return (
    <button className="crumb" onClick={back}>
      Abschnitte <ChevronRight size={14} />
    </button>
  )
}

/* =============================== basics =============================== */

function BasicsEditor({ doc, update, back }: { doc: CVDoc; update: Update; back: () => void }) {
  const b = doc.basics
  const [photoOpen, setPhotoOpen] = useState(false)
  const set = (patch: Partial<typeof b>, key?: string) =>
    update((d) => ({ ...d, basics: { ...d.basics, ...patch } }), key)
  const setField = (id: string, patch: Partial<CustomField>, key?: string) =>
    set({ fields: b.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) }, key)
  const dnd = useSortable((id, t) => set({ fields: moveById(b.fields, id, t.beforeId) }))

  return (
    <div className="panel-body">
      <Crumb back={back} />
      <h2 className="panel-title">Grunddaten</h2>

      <div className="photo-row">
        {b.photo ? (
          <img className="photo-thumb pii-img" src={b.photo} alt="" onClick={() => setPhotoOpen(true)} />
        ) : (
          <button className="photo-thumb empty" onClick={() => setPhotoOpen(true)} title="Foto hochladen">
            <ImagePlus size={20} />
          </button>
        )}
        <span className="muted small grow">
          {b.photo
            ? b.photoVisible
              ? 'Foto auf der Seite.'
              : 'Foto ausgeblendet.'
            : b.photoVisible
              ? 'Kein Foto – Platzhalter wird angezeigt.'
              : 'Kein Foto.'}
        </span>
        <button className="btn" onClick={() => setPhotoOpen(true)}>
          {b.photo ? (
            <>
              <Pencil size={14} /> Bearbeiten
            </>
          ) : (
            <>
              <ImagePlus size={14} /> Hochladen
            </>
          )}
        </button>
        {b.photo ? (
          <>
            <IconButton title={b.photoVisible ? 'Foto ausblenden' : 'Foto einblenden'} onClick={() => set({ photoVisible: !b.photoVisible })}>
              {b.photoVisible ? <Eye size={17} /> : <EyeOff size={17} />}
            </IconButton>
            <IconButton title="Foto entfernen" danger onClick={() => set({ photo: '' })}>
              <Trash2 size={17} />
            </IconButton>
          </>
        ) : b.photoVisible ? (
          <IconButton title="Platzhalter entfernen" danger onClick={() => set({ photoVisible: false })}>
            <Trash2 size={17} />
          </IconButton>
        ) : (
          <IconButton title="Platzhalter wieder anzeigen" onClick={() => set({ photoVisible: true })}>
            <EyeOff size={17} />
          </IconButton>
        )}
      </div>

      <Field label="Vollständiger Name">
        <TextInput value={b.name} onChange={(v) => set({ name: v }, 'b.name')} placeholder="Max Mustermann" />
      </Field>
      <Field label="Berufsbezeichnung">
        <TextInput value={b.title} onChange={(v) => set({ title: v }, 'b.title')} placeholder="z. B. Software Engineer" />
      </Field>
      <Field label="E-Mail">
        <TextInput value={b.email} onChange={(v) => set({ email: v }, 'b.email')} type="email" placeholder="name@mail.de" />
      </Field>
      <div className="grid-2">
        <Field label="Telefon">
          <TextInput value={b.phone} onChange={(v) => set({ phone: v }, 'b.phone')} placeholder="+49 …" />
        </Field>
        <Field label="Standort">
          <TextInput value={b.location} onChange={(v) => set({ location: v }, 'b.location')} placeholder="Stadt / Adresse" />
        </Field>
      </div>
      <Field label="Webseite" hint="Die Beschriftung wird anstelle der Adresse gedruckt. Leer druckt die Adresse.">
        <div className="grid-2-1">
          <TextInput value={b.website} onChange={(v) => set({ website: v }, 'b.web')} placeholder="https://…" />
          <TextInput value={b.websiteLabel} onChange={(v) => set({ websiteLabel: v }, 'b.webl')} placeholder="Beschriftung" />
        </div>
      </Field>

      <div className="sub-head">
        <span className="field-label">Eigene Felder</span>
        <span className="field-hint">z. B. LinkedIn, GitHub, Geburtsdatum, Führerschein</span>
      </div>
      <ul className="sortable" data-sort-root>
        {b.fields.map((f) => (
          <li key={f.id} {...dnd.item(f.id)}>
            <div className="custom-field">
              {dnd.handle(f.id)}
              <select
                className="input select icon-select"
                value={f.icon}
                onChange={(e) => setField(f.id, { icon: e.target.value as ContactIcon })}
                title="Symbol"
              >
                {(Object.keys(CONTACT_ICONS) as ContactIcon[]).map((k) => (
                  <option key={k} value={k}>
                    {CONTACT_ICONS[k].label}
                  </option>
                ))}
              </select>
              <div className="custom-field-inputs">
                <TextInput value={f.value} onChange={(v) => setField(f.id, { value: v }, `f.v.${f.id}`)} placeholder="Wert, z. B. linkedin.com/in/…" />
                <div className="grid-2">
                  <TextInput value={f.label} onChange={(v) => setField(f.id, { label: v }, `f.l.${f.id}`)} placeholder="Bezeichnung (optional)" />
                  <TextInput value={f.link} onChange={(v) => setField(f.id, { link: v }, `f.k.${f.id}`)} placeholder="Link (optional)" />
                </div>
              </div>
              <IconButton title="Feld entfernen" danger onClick={() => set({ fields: b.fields.filter((x) => x.id !== f.id) })}>
                <Trash2 size={16} />
              </IconButton>
            </div>
          </li>
        ))}
      </ul>
      <button
        className="link-btn"
        onClick={() => set({ fields: [...b.fields, { id: uid(), icon: 'linkedin', label: '', value: '', link: '' }] })}
      >
        <Plus size={16} /> Feld hinzufügen
      </button>

      {photoOpen && (
        <PhotoDialog
          initial={b.photo}
          shape={doc.design.photoShape}
          onClose={() => setPhotoOpen(false)}
          onSave={(url) => {
            set({ photo: url, photoVisible: true })
            setPhotoOpen(false)
          }}
        />
      )}
    </div>
  )
}

/* =============================== sections =============================== */

function SectionEditor({ doc, section, update, back }: { doc: CVDoc; section: Section; update: Update; back: () => void }) {
  const twoCol = TEMPLATES.find((t) => t.id === doc.design.template)?.twoColumn
  const set = (patch: Partial<Section>, key?: string) =>
    update((d) => ({ ...d, sections: d.sections.map((s) => (s.id === section.id ? { ...s, ...patch } : s)) }), key)

  const remove = () => {
    if (!confirm(`Abschnitt „${section.title}“ löschen? (Rückgängig mit ⌘Z möglich)`)) return
    update((d) => ({ ...d, sections: d.sections.filter((s) => s.id !== section.id) }))
    back()
  }

  return (
    <div className="panel-body">
      <Crumb back={back} />
      <div className="title-row">
        <h2 className="panel-title">{section.title || 'Ohne Titel'}</h2>
        <IconButton title={section.visible ? 'Abschnitt ausblenden' : 'Abschnitt einblenden'} onClick={() => set({ visible: !section.visible })}>
          {section.visible ? <Eye size={17} /> : <EyeOff size={17} />}
        </IconButton>
        <IconButton title="Abschnitt löschen" danger onClick={remove}>
          <Trash2 size={17} />
        </IconButton>
      </div>

      <div className={twoCol ? 'grid-2-1' : ''}>
        <Field label="Überschrift" hint={`Standard: „${PRESET_INFO[section.preset].de}“ / „${PRESET_INFO[section.preset].en}“`}>
          <TextInput value={section.title} onChange={(v) => set({ title: v }, `s.t.${section.id}`)} />
          {HEADING_SUGGESTIONS[section.preset] && (
            <span className="suggest">
              {HEADING_SUGGESTIONS[section.preset]![doc.lang].map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`suggest-chip ${t === section.title ? 'on' : ''}`}
                  onClick={(e) => {
                    e.preventDefault()
                    set({ title: t })
                  }}
                >
                  {t}
                </button>
              ))}
            </span>
          )}
        </Field>
        {twoCol && (
          <Field label="Spalte">
            <select
              className="input select"
              value={section.column}
              onChange={(e) => set({ column: e.target.value as Section['column'] })}
            >
              <option value="main">Hauptspalte</option>
              <option value="side">Seitenspalte</option>
            </select>
          </Field>
        )}
      </div>

      {section.kind === 'text' && (
        <Field
          label="Text"
          hint={
            <>
              {section.text.length} Zeichen · Tipp: 300–600 Zeichen. Zeilen mit „- “ werden Aufzählungen, **fett**, *kursiv*.
            </>
          }
        >
          <TextArea value={section.text} rows={6} onChange={(v) => set({ text: v }, `s.x.${section.id}`)} />
        </Field>
      )}
      {section.kind === 'entries' && <EntriesEditor doc={doc} section={section} set={set} />}
      {section.kind === 'skills' && <SkillsEditor section={section} set={set} />}
      {section.kind === 'tags' && <TagsEditor section={section} set={set} />}
    </div>
  )
}

/* ---------- entries ---------- */

const ENTRY_LABELS: Partial<Record<SectionPreset, [string, string, string]>> = {
  experience: ['Unternehmen', 'Position', 'Ort / Adresse'],
  education: ['Schule / Hochschule', 'Abschluss', 'Ort / Adresse'],
  projects: ['Projektname', 'Rolle / Technologien', 'Kontext'],
  certificates: ['Zertifikat', 'Aussteller', 'Ort'],
  references: ['Name', 'Position / Firma', 'Kontakt'],
}

function EntriesEditor({ doc, section, set }: { doc: CVDoc; section: Section; set: (p: Partial<Section>, key?: string) => void }) {
  const [open, setOpen] = useState<string | null>(section.entries.length === 1 ? section.entries[0].id : null)
  const dnd = useSortable((id, t) => set({ entries: moveById(section.entries, id, t.beforeId) }))
  const setEntry = (id: string, patch: Partial<Entry>, key?: string) =>
    set({ entries: section.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) }, key)
  const labels = ENTRY_LABELS[section.preset] ?? ['Titel', 'Untertitel', 'Ort']

  return (
    <div className="entries">
      <span className="field-label">Einträge</span>
      <ul className="sortable" data-sort-root>
        {section.entries.map((e, i) => {
          const isOpen = open === e.id
          const dates = formatRange(e, 'MM/YYYY', doc.lang, doc.labels.present)
          return (
            <li key={e.id} {...dnd.item(e.id)}>
              <div className={`entry-card ${isOpen ? 'open' : ''} ${e.visible ? '' : 'is-hidden'}`}>
                <div className="entry-head" onClick={() => setOpen(isOpen ? null : e.id)}>
                  {dnd.handle(e.id)}
                  <span className="row-main">
                    <span className="row-title pii">{e.title || e.subtitle || 'Neuer Eintrag'}</span>
                    <span className="row-sub pii">{[e.subtitle && e.title ? e.subtitle : '', dates].filter(Boolean).join(' · ') || '—'}</span>
                  </span>
                  <IconButton title={e.visible ? 'Eintrag ausblenden' : 'Eintrag einblenden'} onClick={() => setEntry(e.id, { visible: !e.visible })}>
                    {e.visible ? <Eye size={15} /> : <EyeOff size={15} />}
                  </IconButton>
                  <IconButton
                    title="Duplizieren"
                    onClick={() => {
                      const copy = { ...e, id: uid(), periods: e.periods.map((p) => ({ ...p, id: uid() })) }
                      const list = section.entries.slice()
                      list.splice(i + 1, 0, copy)
                      set({ entries: list })
                      setOpen(copy.id)
                    }}
                  >
                    <Copy size={15} />
                  </IconButton>
                  <IconButton title="Löschen" danger onClick={() => set({ entries: section.entries.filter((x) => x.id !== e.id) })}>
                    <Trash2 size={15} />
                  </IconButton>
                  <ChevronDown size={16} className={`chev ${isOpen ? 'up' : ''}`} />
                </div>
                {isOpen && (
                  <div className="entry-body">
                    <div className="grid-2">
                      <Field label={labels[0]}>
                        <TextInput value={e.title} onChange={(v) => setEntry(e.id, { title: v }, `e.t.${e.id}`)} />
                      </Field>
                      <Field label={labels[1]}>
                        <TextInput value={e.subtitle} onChange={(v) => setEntry(e.id, { subtitle: v }, `e.s.${e.id}`)} />
                      </Field>
                    </div>
                    <Field label={labels[2]}>
                      <TextInput value={e.location} onChange={(v) => setEntry(e.id, { location: v }, `e.l.${e.id}`)} />
                    </Field>
                    <div className="grid-2">
                      <Field label="Von">
                        <DateInput value={e.start} onChange={(v) => setEntry(e.id, { start: v })} />
                      </Field>
                      <Field label="Bis">
                        {e.current ? (
                          <div className="input disabled">{doc.labels.present}</div>
                        ) : (
                          <DateInput value={e.end} onChange={(v) => setEntry(e.id, { end: v })} />
                        )}
                      </Field>
                    </div>
                    <label className="check">
                      <input type="checkbox" checked={e.current} onChange={(ev) => setEntry(e.id, { current: ev.target.checked })} />
                      Aktuell / bis heute („{doc.labels.present}“)
                    </label>
                    {e.periods.map((p, pi) => {
                      const setPeriod = (patch: Partial<Period>) =>
                        setEntry(e.id, { periods: e.periods.map((x) => (x.id === p.id ? { ...x, ...patch } : x)) })
                      return (
                        <div key={p.id} className="period">
                          <span className="field-label">Weiterer Zeitraum {e.periods.length > 1 ? pi + 1 : ''}</span>
                          <div className="period-row">
                            <DateInput value={p.start} onChange={(v) => setPeriod({ start: v })} placeholder="Von" />
                            {p.current ? (
                              <div className="input disabled">{doc.labels.present}</div>
                            ) : (
                              <DateInput value={p.end} onChange={(v) => setPeriod({ end: v })} placeholder="Bis" />
                            )}
                            <IconButton
                              title="Zeitraum entfernen"
                              danger
                              onClick={() => setEntry(e.id, { periods: e.periods.filter((x) => x.id !== p.id) })}
                            >
                              <Trash2 size={15} />
                            </IconButton>
                          </div>
                          <label className="check">
                            <input type="checkbox" checked={p.current} onChange={(ev) => setPeriod({ current: ev.target.checked })} />
                            Bis heute
                          </label>
                        </div>
                      )
                    })}
                    <button
                      type="button"
                      className="link-btn small"
                      title="Für Unterbrechungen, z. B. Praxis- oder Auslandssemester dazwischen"
                      onClick={() => setEntry(e.id, { periods: [...e.periods, { id: uid(), start: '', end: '', current: false }] })}
                    >
                      <Plus size={15} /> Weiteren Zeitraum hinzufügen
                    </button>
                    <Field label="Link (optional)">
                      <TextInput value={e.url} onChange={(v) => setEntry(e.id, { url: v }, `e.u.${e.id}`)} placeholder="https://…" />
                    </Field>
                    <Field label="Beschreibung" hint="Jede Zeile mit „- “ wird ein Aufzählungspunkt. **fett**, *kursiv*, [Text](https://link)">
                      <TextArea value={e.description} onChange={(v) => setEntry(e.id, { description: v }, `e.d.${e.id}`)} rows={4} />
                    </Field>
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <button
        className="link-btn"
        onClick={() => {
          const e = newEntry()
          set({ entries: [...section.entries, e] })
          setOpen(e.id)
        }}
      >
        <Plus size={16} /> Eintrag hinzufügen
      </button>
    </div>
  )
}

/** Accepts "03/2025", "3.2025", "2025-03", "2025" or free text (e.g. "Sommer 2024"). Stores "YYYY-MM". */
function DateInput({ value, onChange, placeholder = 'MM/JJJJ' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const toDisplay = (v: string) => {
    const m = /^(\d{4})-(\d{2})$/.exec(v)
    return m ? `${m[2]}/${m[1]}` : v
  }
  const [text, setText] = useState(toDisplay(value))
  const [focus, setFocus] = useState(false)
  const shown = focus ? text : toDisplay(value)
  const parse = (t: string) => {
    const s = t.trim()
    let m = /^(\d{1,2})\s*[./-]\s*(\d{4})$/.exec(s)
    if (m && +m[1] >= 1 && +m[1] <= 12) return `${m[2]}-${m[1].padStart(2, '0')}`
    m = /^(\d{4})-(\d{1,2})$/.exec(s)
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}`
    return s
  }
  return (
    <input
      className="input pii"
      value={shown}
      placeholder={placeholder}
      onFocus={() => {
        setText(toDisplay(value))
        setFocus(true)
      }}
      onChange={(e) => {
        setText(e.target.value)
        onChange(parse(e.target.value))
      }}
      onBlur={() => setFocus(false)}
    />
  )
}

/* ---------- skills ---------- */

function SkillsEditor({ section, set }: { section: Section; set: (p: Partial<Section>, key?: string) => void }) {
  const dnd = useSortable((id, t) => set({ skills: moveById(section.skills, id, t.beforeId) }))
  const setSkill = (id: string, patch: Partial<SkillItem>, key?: string) =>
    set({ skills: section.skills.map((s) => (s.id === id ? { ...s, ...patch } : s)) }, key)
  const isLang = section.preset === 'languages'
  return (
    <div className="entries">
      <span className="field-label">Einträge</span>
      <p className="field-hint">Level per Klick auf die Punkte. Nochmal auf den gewählten Punkt klicken entfernt das Level.</p>
      <ul className="sortable" data-sort-root>
        {section.skills.map((s) => (
          <li key={s.id} {...dnd.item(s.id)}>
            <div className={`skill-row ${s.visible ? '' : 'is-hidden'}`}>
              {dnd.handle(s.id)}
              <div className="skill-inputs">
                <TextInput value={s.name} onChange={(v) => setSkill(s.id, { name: v }, `k.n.${s.id}`)} placeholder={isLang ? 'Sprache' : 'Fähigkeit'} />
                <TextInput
                  value={s.detail}
                  onChange={(v) => setSkill(s.id, { detail: v }, `k.d.${s.id}`)}
                  placeholder={isLang ? 'Niveau, z. B. C1' : 'Zusatz (optional)'}
                />
              </div>
              <div className="level-pick" title={`Level ${s.level}/5`}>
                {[1, 2, 3, 4, 5].map((l) => (
                  <button
                    key={l}
                    className={l <= s.level ? 'on' : ''}
                    onClick={() => setSkill(s.id, { level: s.level === l ? 0 : l })}
                    aria-label={`Level ${l}`}
                  />
                ))}
              </div>
              <IconButton title={s.visible ? 'Ausblenden' : 'Einblenden'} onClick={() => setSkill(s.id, { visible: !s.visible })}>
                {s.visible ? <Eye size={15} /> : <EyeOff size={15} />}
              </IconButton>
              <IconButton title="Löschen" danger onClick={() => set({ skills: section.skills.filter((x) => x.id !== s.id) })}>
                <Trash2 size={15} />
              </IconButton>
            </div>
          </li>
        ))}
      </ul>
      <button className="link-btn" onClick={() => set({ skills: [...section.skills, newSkill()] })}>
        <Plus size={16} /> Eintrag hinzufügen
      </button>
    </div>
  )
}

/* ---------- tags ---------- */

function TagsEditor({ section, set }: { section: Section; set: (p: Partial<Section>, key?: string) => void }) {
  const [text, setText] = useState('')
  const add = () => {
    const parts = text
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
    if (!parts.length) return
    set({ tags: [...section.tags, ...parts] })
    setText('')
  }
  return (
    <Field label="Schlagworte" hint="Enter oder Komma fügt hinzu.">
      <div className="tag-input">
        {section.tags.map((t, i) => (
          <span key={i} className="tag pii">
            {t}
            <button onClick={() => set({ tags: section.tags.filter((_, j) => j !== i) })} aria-label="Entfernen">
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          className="pii"
          value={text}
          placeholder="z. B. Klettern"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              add()
            } else if (e.key === 'Backspace' && !text && section.tags.length) {
              set({ tags: section.tags.slice(0, -1) })
            }
          }}
          onBlur={add}
        />
      </div>
    </Field>
  )
}

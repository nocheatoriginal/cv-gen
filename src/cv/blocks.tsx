import type { ReactNode } from 'react'
import type { CVDoc, Column, Entry, Section, SkillItem } from '../types'
import { formatRanges, hrefFor, inline, prettyUrl, RichText } from './format'
import { CONTACT_ICONS } from './icons'
import { usesTimeline } from '../defaults'
import type { ContactIcon } from '../types'

/** A unit that pagination may move to the next page. */
export type Block =
  | { key: string; type: 'profile' }
  | { key: string; type: 'signature' }
  | { key: string; type: 'section'; sectionId: string; heading: boolean; items: string[] | null }

export interface Ctx {
  doc: CVDoc
  column: Column
  /** single-column template: side sections are shown inline in main column */
  singleColumn: boolean
}

const LEVEL_WORDS = {
  de: ['', 'Grundkenntnisse', 'Fortgeschritten', 'Gut', 'Sehr gut', 'Experte'],
  en: ['', 'Basic', 'Intermediate', 'Good', 'Very good', 'Expert'],
}

/** Splits visible sections of a column into paginatable blocks. */
export function sectionBlocks(sections: Section[], ctx: Omit<Ctx, 'column'>, column: Column): Block[] {
  const out: Block[] = []
  for (const s of sections) {
    if (!s.visible) continue
    const k = `s-${s.id}`
    if (s.kind === 'entries') {
      const items = s.entries.filter((e) => e.visible)
      if (!items.length) continue
      items.forEach((e, i) =>
        out.push({ key: `${k}-${e.id}`, type: 'section', sectionId: s.id, heading: i === 0, items: [e.id] }),
      )
    } else if (s.kind === 'skills') {
      const items = s.skills.filter((e) => e.visible && e.name.trim())
      if (!items.length) continue
      const asList = column === 'side' && !ctx.singleColumn && ctx.doc.design.skillStyle !== 'chips'
      if (asList)
        items.forEach((e, i) =>
          out.push({ key: `${k}-${e.id}`, type: 'section', sectionId: s.id, heading: i === 0, items: [e.id] }),
        )
      else out.push({ key: k, type: 'section', sectionId: s.id, heading: true, items: null })
    } else if (s.kind === 'tags') {
      if (!s.tags.some((t) => t.trim())) continue
      out.push({ key: k, type: 'section', sectionId: s.id, heading: true, items: null })
    } else {
      if (!s.text.trim()) continue
      out.push({ key: k, type: 'section', sectionId: s.id, heading: true, items: null })
    }
  }
  return out
}

/* ---------- contact ---------- */

interface ContactItem {
  key: string
  icon: ContactIcon
  text: string
  href: string
  label?: string
}

export function contactItems(doc: CVDoc): ContactItem[] {
  const b = doc.basics
  const items: ContactItem[] = []
  if (b.email.trim()) items.push({ key: 'mail', icon: 'mail', text: b.email, href: `mailto:${b.email.trim()}` })
  if (b.phone.trim())
    items.push({ key: 'phone', icon: 'phone', text: b.phone, href: `tel:${b.phone.replace(/[^+\d]/g, '')}` })
  if (b.location.trim()) items.push({ key: 'loc', icon: 'location', text: b.location, href: '' })
  if (b.website.trim())
    items.push({
      key: 'web',
      icon: 'web',
      // ATS only read the visible text: print the address, not a label
      text: doc.design.template === 'ats' ? prettyUrl(b.website) : b.websiteLabel.trim() || b.website.trim(),
      href: hrefFor(b.website),
    })
  for (const f of b.fields) {
    if (!f.value.trim()) continue
    items.push({ key: f.id, icon: f.icon, text: f.value, label: f.label, href: f.link ? hrefFor(f.link) : '' })
  }
  return items
}

export function Contacts({ doc, layout }: { doc: CVDoc; layout: 'list' | 'row' | 'center' }) {
  const items = contactItems(doc)
  if (!items.length) return null
  const showIcons = doc.design.showIcons
  if (doc.design.template === 'ats')
    // one line of plain text; the gaps are real whitespace characters (em
    // spaces), so the fields stay apart in the extracted PDF text as well
    return (
      <p className="cv-contacts cv-contacts-ats">
        {items.map((c, i) => (
          <span key={c.key}>
            {i > 0 && <span className="cv-gap">{'\u2003\u2002'}</span>}
            <span className="cv-ci">
              {c.label ? `${c.label}: ` : ''}
              {c.href ? <a href={c.href}>{c.text}</a> : c.text}
            </span>
          </span>
        ))}
      </p>
    )
  return (
    <ul className={`cv-contacts cv-contacts-${layout}`}>
      {items.map((c) => {
        const Icon = CONTACT_ICONS[c.icon]?.Icon
        const body = (
          <>
            {c.label ? <span className="cv-contact-label">{c.label}: </span> : null}
            {c.text}
          </>
        )
        return (
          <li key={c.key}>
            {showIcons && Icon ? <Icon className="cv-icon" size="1em" strokeWidth={2} /> : null}
            {c.href ? <a href={c.href}>{body}</a> : <span>{body}</span>}
          </li>
        )
      })}
    </ul>
  )
}

export function Photo({ doc, size }: { doc: CVDoc; size?: number }) {
  const b = doc.basics
  if (!b.photoVisible) return null
  // no silhouette on the ATS template: an empty image only adds noise
  if (!b.photo && doc.design.template === 'ats') return null
  const s = size ?? doc.design.photoSize
  const cls = `cv-photo cv-photo-${doc.design.photoShape}`
  const style = { width: `${s}mm`, height: `${s}mm` }
  if (b.photo) return <img className={cls} src={b.photo} alt="" style={style} />
  // no photo yet: neutral silhouette (removable via "Platzhalter entfernen")
  return (
    <span className={`${cls} cv-photo-placeholder`} style={style} aria-hidden>
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice">
        <circle cx="50" cy="38" r="19" />
        <path d="M12 104c0-24 17-38 38-38s38 14 38 38z" />
      </svg>
    </span>
  )
}

/** Name/title/contacts card used at the top of the sidebar column. */
export function ProfileBlock({ doc }: { doc: CVDoc }) {
  const b = doc.basics
  return (
    <div className="cv-profile">
      <Photo doc={doc} />
      {b.name && <h1 className="cv-name">{b.name}</h1>}
      {b.title && <div className="cv-title">{b.title}</div>}
      <Contacts doc={doc} layout="list" />
    </div>
  )
}

/** Full-width page header for the other templates. */
const PHOTO_FIRST = new Set(['modern', 'moderntl', 'compact', 'elegant'])
const CENTERED = new Set(['elegant', 'harvard'])

export function Header({ doc }: { doc: CVDoc }) {
  const b = doc.basics
  const t = doc.design.template
  const first = PHOTO_FIRST.has(t)
  return (
    <header className="cv-header">
      {first ? <Photo doc={doc} /> : null}
      <div className="cv-header-text">
        {b.name && <h1 className="cv-name">{b.name}</h1>}
        {b.title && <div className="cv-title">{b.title}</div>}
        <Contacts doc={doc} layout={CENTERED.has(t) ? 'center' : 'row'} />
      </div>
      {first ? null : <Photo doc={doc} />}
    </header>
  )
}

/** Today's date the way it is written under a CV in each language. */
export function signatureDate(doc: CVDoc): string {
  if (doc.signature.date.trim()) return doc.signature.date.trim()
  const now = new Date()
  return doc.lang === 'de'
    ? now.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

/** "Ort, Datum" on the left, signature over a line on the right. */
export function SignatureBlock({ doc }: { doc: CVDoc }) {
  const s = doc.signature
  const placeDate = [s.place.trim(), signatureDate(doc)].filter(Boolean).join(', ')
  return (
    <div className="cv-signature">
      <div className="cv-sig-place">{placeDate}</div>
      <div className="cv-sig-sign">
        <div className="cv-sig-pad">{s.image ? <img className="cv-sig-img" src={s.image} alt="" /> : null}</div>
        <div className="cv-sig-name">{s.showName ? doc.basics.name : '\u00a0'}</div>
      </div>
    </div>
  )
}

/* ---------- sections ---------- */

function Heading({ section }: { section: Section }) {
  return (
    <h2 className="cv-h2">
      <span>{section.title}</span>
    </h2>
  )
}

function EntryView({ e, ctx }: { e: Entry; ctx: Ctx }) {
  const { doc } = ctx
  const d = doc.design
  const ranges = formatRanges(e, d.dateFormat, doc.lang, doc.labels.present)
  const dates = ranges.join(', ')
  // several spans: each stays on one line, breaks only between spans
  const dateNodes = ranges.map((r, i) => (
    <span key={i} className="cv-date-span">
      {r}
      {i < ranges.length - 1 ? ', ' : ''}
    </span>
  ))
  const link = e.url.trim() ? (
    <a className="cv-entry-url" href={hrefFor(e.url)}>
      {usesTimeline(d.template) ? prettyUrl(e.url) : e.url}
    </a>
  ) : null
  const desc = e.description.trim() ? <RichText text={e.description} /> : null

  if (usesTimeline(d.template) && ctx.column === 'main') {
    return (
      <div className="cv-entry cv-entry-tl">
        <div className="cv-tl-date">
          {ranges.map((r, i) => (
            <div key={i}>{r}</div>
          ))}
        </div>
        <div className="cv-tl-body">
          <div className="cv-entry-row">
            <span className="cv-entry-title">{e.title}</span>
            {e.location && <span className="cv-entry-loc">{e.location}</span>}
          </div>
          {e.subtitle && <div className="cv-entry-sub">{e.subtitle}</div>}
          {link}
          {desc}
        </div>
      </div>
    )
  }

  if (d.template === 'ats') {
    // One compact row: "Organisation, Role, Place" on the left (wraps if
    // needed), dates or the link on the right as a single line. Text
    // extraction keeps every field with its entry, in reading order.
    const parts = [
      e.title && <span key="t" className="cv-entry-title">{e.title}</span>,
      e.subtitle && <span key="s" className="cv-entry-sub">{e.subtitle}</span>,
      e.location && <span key="l" className="cv-entry-loc">{e.location}</span>,
    ].filter(Boolean)
    const aside = dates ? (
      <span className="cv-entry-date">{dates}</span>
    ) : e.url.trim() ? (
      <a className="cv-entry-date cv-entry-url" href={hrefFor(e.url)}>
        {prettyUrl(e.url)}
      </a>
    ) : null
    return (
      <div className="cv-entry cv-entry-ats">
        {(parts.length > 0 || aside) && (
          <div className="cv-entry-row">
            <span className="cv-entry-head">
              {parts.map((p, i) => (
                <span key={i}>
                  {i > 0 && ', '}
                  {p}
                </span>
              ))}
            </span>
            {aside}
          </div>
        )}
        {dates && link}
        {desc}
      </div>
    )
  }

  if (ctx.column === 'side' && !ctx.singleColumn) {
    return (
      <div className="cv-entry cv-entry-stacked">
        {e.title && <div className="cv-entry-title">{e.title}</div>}
        {e.subtitle && <div className="cv-entry-sub">{e.subtitle}</div>}
        {(dates || e.location) && (
          <div className="cv-entry-meta">{[dates, e.location].filter(Boolean).join(' · ')}</div>
        )}
        {link}
        {desc}
      </div>
    )
  }

  return (
    <div className="cv-entry">
      {(e.title || e.subtitle) && (
        <div className="cv-entry-row">
          <span className="cv-entry-title">{e.title}</span>
          {e.subtitle && <span className="cv-entry-sub">{e.subtitle}</span>}
        </div>
      )}
      {(e.location || dates) && (
        <div className="cv-entry-row cv-entry-meta">
          <span>{e.location}</span>
          {dates && <span className="cv-entry-date">{dateNodes}</span>}
        </div>
      )}
      {link}
      {desc}
    </div>
  )
}

function Level({ level, style }: { level: number; style: string }) {
  if (!level) return null
  if (style === 'bars')
    return (
      <div className="cv-bar">
        <div style={{ width: `${(level / 5) * 100}%` }} />
      </div>
    )
  return (
    <div className="cv-dots">
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= level ? 'on' : ''} />
      ))}
    </div>
  )
}

function SkillView({ s, ctx }: { s: SkillItem; ctx: Ctx }) {
  const style = ctx.doc.design.skillStyle
  if (style === 'text') {
    const word = s.detail || LEVEL_WORDS[ctx.doc.lang][s.level] || ''
    return (
      <div className="cv-skill cv-skill-text">
        <span className="cv-skill-name">{s.name}</span>
        {word && <span className="cv-skill-detail">{word}</span>}
      </div>
    )
  }
  return (
    <div className="cv-skill">
      <div className="cv-skill-name">{s.name}</div>
      {s.detail && <div className="cv-skill-detail">{s.detail}</div>}
      <Level level={s.level} style={style} />
    </div>
  )
}

function SectionBody({ section, items, ctx }: { section: Section; items: string[] | null; ctx: Ctx }) {
  const d = ctx.doc.design
  switch (section.kind) {
    case 'text':
      return <RichText text={section.text} className="cv-rich cv-text" />
    case 'tags':
      if (d.template === 'ats')
        return (
          <p className="cv-ats-line">
            {section.tags
              .filter((t) => t.trim())
              .map((t, i) => (
                <span key={i}>
                  {i > 0 && ', '}
                  {inline(t)}
                </span>
              ))}
          </p>
        )
      return (
        <div className="cv-chips">
          {section.tags
            .filter((t) => t.trim())
            .map((t, i) => (
              <span key={i} className="cv-chip">
                {inline(t)}
              </span>
            ))}
        </div>
      )
    case 'entries': {
      const list = section.entries.filter((e) => e.visible && (!items || items.includes(e.id)))
      return (
        <>
          {list.map((e) => (
            <EntryView key={e.id} e={e} ctx={ctx} />
          ))}
        </>
      )
    }
    case 'skills': {
      const list = section.skills.filter((e) => e.visible && e.name.trim() && (!items || items.includes(e.id)))
      if (d.template === 'ats') {
        // keywords as running text: "Java (Expert), TypeScript (Good), …"
        const words = LEVEL_WORDS[ctx.doc.lang]
        return (
          <p className="cv-ats-line">
            {list.map((s, i) => {
              // "Fließend (C1)" → "Fließend, C1": no nested brackets
              const note = (s.detail || words[s.level] || '').replace(/\s*\(([^)]*)\)/g, ', $1')
              return (
                <span key={s.id}>
                  {i > 0 && ', '}
                  <span className="cv-skill-name">{s.name}</span>
                  {note && ` (${note})`}
                </span>
              )
            })}
          </p>
        )
      }
      if (d.skillStyle === 'chips')
        return (
          <div className="cv-chips">
            {list.map((s) => (
              <span key={s.id} className="cv-chip">
                {s.name}
                {s.detail ? <em> · {s.detail}</em> : null}
              </span>
            ))}
          </div>
        )
      if (items) return <SkillView s={list[0]} ctx={ctx} />
      return (
        <div className={`cv-skill-grid ${ctx.column === 'side' && !ctx.singleColumn ? 'one' : ''}`}>
          {list.map((s) => (
            <SkillView key={s.id} s={s} ctx={ctx} />
          ))}
        </div>
      )
    }
  }
}

export function BlockView({
  block,
  ctx,
  first,
  selected,
  onSelect,
}: {
  block: Block
  ctx: Ctx
  first: boolean
  selected?: string | null
  onSelect?: (id: string) => void
}): ReactNode {
  if (block.type === 'signature') {
    return (
      <div
        className={`cv-block cv-block-start cv-block-signature ${first ? 'is-first' : ''} ${selected === 'signature' ? 'is-selected' : ''}`}
        data-key={block.key}
        data-label={ctx.doc.lang === 'de' ? 'Unterschrift' : 'Signature'}
        onClick={onSelect ? () => onSelect('signature') : undefined}
      >
        <SignatureBlock doc={ctx.doc} />
      </div>
    )
  }
  if (block.type === 'profile') {
    return (
      <div
        className={`cv-block cv-block-profile ${selected === 'basics' ? 'is-selected' : ''}`}
        data-key={block.key}
        data-label="Grunddaten"
        onClick={onSelect ? () => onSelect('basics') : undefined}
      >
        <ProfileBlock doc={ctx.doc} />
      </div>
    )
  }
  const section = ctx.doc.sections.find((s) => s.id === block.sectionId)
  if (!section) return null
  const cls = [
    'cv-block',
    block.heading ? 'cv-block-start' : 'cv-block-item',
    `cv-kind-${section.kind}`,
    `cv-preset-${section.preset}`,
    first ? 'is-first' : '',
    selected === section.id ? 'is-selected' : '',
  ].join(' ')
  return (
    <div
      className={cls}
      data-key={block.key}
      data-label={block.heading ? section.title : undefined}
      onClick={onSelect ? () => onSelect(section.id) : undefined}
    >
      {block.heading && <Heading section={section} />}
      <SectionBody section={section} items={block.items} ctx={ctx} />
    </div>
  )
}

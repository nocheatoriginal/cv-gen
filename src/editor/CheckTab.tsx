import type { CSSProperties } from 'react'
import { AlertTriangle, CheckCircle2, CircleDot, Info, XCircle } from 'lucide-react'
import type { CVDoc, Lang, SectionPreset } from '../types'
import { FONTS, templateInfo } from '../defaults'
import { signatureDate } from '../cv/blocks'

/** Bullet and decoration symbols that often turn into garbage when parsed. */
const SYMBOLS = /[►▸▶●■▪◆◇◈➤➔➢✓✔✗★☆→⇒❖]/g
const MONTHS =
  /\b(januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|january|february|march|may|june|july|october|december|jan|feb|mär|mar|apr|jun|jul|aug|sept?|okt|oct|nov|dez|dec)\.? (19|20)\d{2}/gi

/** All text that ends up in the PDF (roughly), for word counts and pattern checks. */
function docText(doc: CVDoc): string {
  const b = doc.basics
  const parts: string[] = [b.name, b.title, b.email, b.phone, b.location, b.website, ...b.fields.map((f) => `${f.label} ${f.value}`)]
  for (const s of doc.sections) {
    if (!s.visible) continue
    parts.push(s.title)
    if (s.kind === 'text') parts.push(s.text)
    if (s.kind === 'tags') parts.push(...s.tags)
    if (s.kind === 'entries')
      for (const e of s.entries) if (e.visible) parts.push(e.title, e.subtitle, e.location, e.description)
    if (s.kind === 'skills') for (const k of s.skills) if (k.visible) parts.push(k.name, k.detail)
  }
  if (doc.signature.visible) parts.push(doc.signature.place, signatureDate(doc))
  return parts.filter(Boolean).join(' ')
}

type DateFamily = 'slash' | 'dot' | 'month'
const FAMILY_LABEL: Record<DateFamily, string> = { slash: '03/2024', dot: '03.2024 bzw. 20.03.2024', month: 'März 2024 bzw. Mar 2024' }
/** Date notations found in free text (descriptions, signature line). */
function dateFamilies(text: string): Set<DateFamily> {
  const f = new Set<DateFamily>()
  if (/\b(0[1-9]|1[0-2])\/(19|20)\d{2}\b/.test(text)) f.add('slash')
  if (/\b(0[1-9]|1[0-2])\.(19|20)\d{2}\b/.test(text)) f.add('dot')
  if (text.match(MONTHS)) f.add('month')
  return f
}

/** Headings that applicant tracking systems map to their fields reliably. */
const ATS_HEADINGS: Partial<Record<SectionPreset, Record<Lang, string[]>>> = {
  summary: { de: ['Profil', 'Kurzprofil', 'Zusammenfassung'], en: ['Summary', 'Profile', 'Professional Summary'] },
  experience: {
    de: ['Berufserfahrung', 'Beruflicher Werdegang', 'Praxiserfahrung'],
    en: ['Work Experience', 'Professional Experience', 'Experience'],
  },
  education: { de: ['Ausbildung', 'Bildungsweg', 'Bildung', 'Studium'], en: ['Education'] },
  projects: { de: ['Projekte'], en: ['Projects'] },
  skills: {
    de: ['Kenntnisse', 'IT-Kenntnisse', 'Fachkenntnisse', 'Kompetenzen', 'Fähigkeiten'],
    en: ['Skills', 'Technical Skills'],
  },
  languages: { de: ['Sprachen', 'Sprachkenntnisse'], en: ['Languages'] },
  certificates: { de: ['Zertifikate', 'Weiterbildungen', 'Weiterbildung'], en: ['Certifications', 'Certificates'] },
}

interface Criterion {
  label: string
  points: number
  max: number
  /** what to do when points are missing */
  hint: string
  target: string
}

const ratio = (ok: number, all: number) => (all ? ok / all : 1)

/**
 * How reliably an applicant tracking system can read the CV, 0–100. Weighted
 * like the common parser pitfalls: layout and real text first, then content.
 */
export function atsScore(doc: CVDoc, pages: number): { score: number; criteria: Criterion[] } {
  const d = doc.design
  const b = doc.basics
  const t = templateInfo(d.template)
  const ats = d.template === 'ats'
  const vis = doc.sections.filter((s) => s.visible)
  const c: Criterion[] = []

  c.push({
    label: 'Einspaltiges Layout',
    points: ats ? 20 : t.twoColumn ? 5 : ['timeline', 'swiss'].includes(d.template) ? 12 : 16,
    max: 20,
    hint: t.twoColumn
      ? 'Spalten werden oft quer gelesen und Inhalte vermischt. Wähle „ATS Harvard“.'
      : 'Einspaltig ist gut. „ATS Harvard“ hält zusätzlich jede Zeile in fester Lesereihenfolge.',
    target: 'list',
  })

  const text = docText(doc)
  const symbols = text.match(SYMBOLS) ?? []
  const icons = ats || !d.showIcons
  const skillText = ats || d.skillStyle === 'text' || d.skillStyle === 'chips'
  c.push({
    label: 'Nur echter Text (keine Icons, Skalen, Sonderzeichen)',
    points: (icons ? 4 : 0) + (skillText ? 3 : 0) + (symbols.length ? 0 : 3),
    max: 10,
    hint: [
      !icons && 'Icons sind für ein ATS unsichtbar, schalte sie aus.',
      !skillText && 'Zeige Kenntnisse als Text statt als Punkte oder Balken.',
      symbols.length > 0 && `${symbols.length}× Sonderzeichen wie „${symbols[0]}“ gefunden. Pfeile, Häkchen und Sterne werden beim Auslesen oft zu Zeichensalat, nutze normale Aufzählungen.`,
    ]
      .filter(Boolean)
      .join(' '),
    target: 'list',
  })

  const fonts = [d.bodyFont, d.headingFont].filter((id) => FONTS.find((x) => x.id === id)?.static).length
  c.push({
    label: 'PDF-Schriften maschinenlesbar',
    points: fonts * 5,
    max: 10,
    hint: 'Variable Schriften landen als Type 3 im PDF. Sicher sind Source Sans 3, EB Garamond und Lato.',
    target: 'list',
  })

  const named = vis.filter((s) => ATS_HEADINGS[s.preset])
  const stdOk = named.filter((s) =>
    ATS_HEADINGS[s.preset]![doc.lang].some((h) => h.toLowerCase() === s.title.trim().toLowerCase()),
  )
  const badHeading = named.find((s) => !stdOk.includes(s))
  c.push({
    label: 'Standard-Überschriften',
    points: Math.round(15 * ratio(stdOk.length, named.length)),
    max: 15,
    hint: badHeading
      ? `„${badHeading.title}“ wird evtl. keinem Bereich zugeordnet. Nutze z. B. „${ATS_HEADINGS[badHeading.preset]![doc.lang][0]}“.`
      : '',
    target: badHeading?.id ?? 'list',
  })

  const contact = (b.name.trim() ? 3 : 0) + (b.email.trim() ? 3 : 0) + (b.phone.trim() ? 2 : 0) + (b.location.trim() ? 2 : 0)
  c.push({
    label: 'Kontaktdaten vollständig',
    points: contact,
    max: 10,
    hint: 'Name, E-Mail, Telefon und Wohnort gehören in den Kopf.',
    target: 'basics',
  })

  const core = vis.filter((s) => s.kind === 'entries' && (s.preset === 'experience' || s.preset === 'education'))
  const entries = core.flatMap((s) => s.entries.filter((e) => e.visible))
  const complete = entries.filter((e) => e.title.trim() && e.subtitle.trim() && e.start.trim())
  const gap = core.find((s) => s.entries.some((e) => e.visible && !complete.includes(e)))
  c.push({
    label: 'Einträge mit Arbeitgeber/Schule, Position/Abschluss und Datum',
    points: Math.round(10 * ratio(complete.length, entries.length)),
    max: 10,
    hint: 'Ein ATS ordnet nur vollständige Einträge zu. Ergänze die fehlenden Felder.',
    target: gap?.id ?? 'list',
  })

  const has = (p: string) => vis.some((s) => s.preset === p)
  const skills = vis
    .filter((s) => s.kind === 'skills' && s.preset !== 'languages')
    .reduce((n, s) => n + s.skills.filter((k) => k.visible && k.name.trim()).length, 0)
  c.push({
    label: 'Kernabschnitte und Schlüsselwörter',
    points: (has('experience') ? 4 : 0) + (has('education') ? 3 : 0) + (skills >= 6 ? 3 : skills >= 3 ? 2 : 0),
    max: 10,
    hint: 'Berufserfahrung, Ausbildung und mindestens sechs Kenntnisse liefern die Suchbegriffe, nach denen gefiltert wird.',
    target: 'list',
  })

  const summary = vis.find((s) => s.preset === 'summary' && s.kind === 'text')
  const len = summary?.text.trim().length ?? 0
  c.push({
    label: 'Kurzprofil',
    points: len >= 150 && len <= 900 ? 5 : len ? 3 : 0,
    max: 5,
    hint: len ? 'Ideal sind 2–4 Sätze (150–900 Zeichen) mit deinen wichtigsten Stichwörtern.' : 'Ein Profil mit 2–4 Sätzen und Stichwörtern wird oft zuerst ausgewertet.',
    target: summary?.id ?? 'list',
  })

  // one notation for all dates: entries use the design's format, free text
  // (descriptions, signature line) may add another one
  const entryFamily: DateFamily | null =
    d.dateFormat === 'MM/YYYY' ? 'slash' : d.dateFormat === 'MM.YYYY' ? 'dot' : d.dateFormat === 'YYYY' ? null : 'month'
  const families = dateFamilies(text)
  if (entryFamily && entries.some((e) => e.start.trim())) families.add(entryFamily)
  const sig = doc.signature.visible ? signatureDate(doc) : ''
  const sigFamilies = sig ? dateFamilies(sig) : new Set<DateFamily>()
  const bySignature = families.size > 1 && entryFamily && [...sigFamilies].some((f) => f !== entryFamily)
  c.push({
    label: 'Einheitliche Zeitangaben',
    points: d.dateFormat === 'YYYY' ? 3 : families.size > 1 ? 2 : 5,
    max: 5,
    hint:
      d.dateFormat === 'YYYY'
        ? 'Nur Jahreszahlen sind ungenau. Monat und Jahr (MM/JJJJ) lassen ein ATS die Berufsjahre berechnen.'
        : bySignature
          ? `Das Unterschriftsdatum „${sig}“ hat ein anderes Format als die Zeiträume (${FAMILY_LABEL[entryFamily]}). Prüftools werten das als gemischte Formate. Trag bei der Unterschrift ein Datum im selben Format ein oder blende die Unterschrift für Online-Bewerbungen aus.`
          : `Gemischte Datumsformate (${[...families].map((f) => FAMILY_LABEL[f]).join(', ')}). Nutze überall ein Format, am sichersten MM/JJJJ.`,
    target: bySignature ? 'signature' : 'list',
  })

  const words = text.split(/\s+/).filter(Boolean).length
  c.push({
    label: 'Umfang',
    points: pages > 3 || words > 1600 ? 0 : words < 150 ? 2 : pages === 3 ? 3 : 5,
    max: 5,
    hint:
      pages > 3 || words > 1600
        ? 'Zu lang. Zwei, höchstens drei Seiten reichen.'
        : words < 150
          ? `Mit ${words} Wörtern sehr knapp. Zwei bis vier Stichpunkte pro Station liefern die Begriffe, nach denen ein ATS sucht.`
          : 'Üblich sind 1–2 Seiten.',
    target: 'list',
  })

  const score = Math.round(c.reduce((n, x) => n + x.points, 0))
  return { score, criteria: c }
}

/** Extra checks for the ATS template: what parsers stumble over. */
function atsFindings(doc: CVDoc): Finding[] {
  const f: Finding[] = []
  const d = doc.design
  if (d.template !== 'ats') {
    if (templateInfo(d.template).twoColumn || (d.skillStyle !== 'text' && d.skillStyle !== 'chips'))
      f.push({
        level: 'info',
        text: 'Für Online-Bewerbungsportale (ATS) ist die einspaltige Vorlage „ATS Harvard“ am sichersten: Spalten, Icons und Punkte-Skalen werden dort oft falsch gelesen.',
        target: 'list',
      })
    return f
  }
  for (const s of doc.sections) {
    if (!s.visible) continue
    const std = ATS_HEADINGS[s.preset]?.[doc.lang]
    if (std && !std.some((h) => h.toLowerCase() === s.title.trim().toLowerCase()))
      f.push({
        level: 'info',
        text: `ATS: „${s.title}“ wird evtl. nicht erkannt. Standard-Überschriften wie „${std.slice(0, 2).join('“ oder „')}“ sind sicherer.`,
        target: s.id,
      })
    if (s.kind === 'entries')
      for (const e of s.entries)
        if (e.visible && e.location.includes(','))
          f.push({
            level: 'info',
            text: `ATS: Der Ort von „${e.title || 'Eintrag'}“ enthält ein Komma. Da Arbeitgeber, Position und Ort durch Kommas getrennt werden, besser nur „PLZ Stadt“ angeben, ein Land in Klammern, z. B. „11700 Penang (Malaysia)“.`,
            target: s.id,
          })
    if (s.kind === 'entries' && ['experience', 'education'].includes(s.preset))
      for (const e of s.entries)
        if (e.visible && (!e.title.trim() || !e.subtitle.trim()))
          f.push({
            level: 'info',
            text: `ATS: „${e.title || e.subtitle || 'Eintrag'}“ braucht ${s.preset === 'experience' ? 'Arbeitgeber und Position' : 'Einrichtung und Abschluss'}, damit beides erkannt wird.`,
            target: s.id,
          })
  }
  const loose = [...new Set([d.bodyFont, d.headingFont])].filter((id) => !FONTS.find((x) => x.id === id)?.static)
  if (loose.length)
    f.push({
      level: 'warn',
      text: `ATS: ${loose.map((id) => FONTS.find((x) => x.id === id)?.label ?? id).join(' und ')} landet im PDF als Type-3-Schrift, die manche Systeme nicht lesen. Sicher sind Source Sans 3, EB Garamond und Lato.`,
      target: 'list',
    })
  if (doc.basics.photo && doc.basics.photoVisible)
    f.push({
      level: 'info',
      text: 'Ein ATS liest das Foto nicht aus. In Deutschland ist es üblich, für internationale Stellen lässt du es besser weg.',
      target: 'basics',
    })
  return f
}

type Level = 'error' | 'warn' | 'info'
interface Finding {
  level: Level
  text: string
  target: string // 'basics' | sectionId
}

function analyse(doc: CVDoc, pages: number): Finding[] {
  const f: Finding[] = []
  const b = doc.basics
  if (!b.name.trim()) f.push({ level: 'error', text: 'Name fehlt.', target: 'basics' })
  if (!b.email.trim()) f.push({ level: 'error', text: 'E-Mail-Adresse fehlt.', target: 'basics' })
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim()))
    f.push({ level: 'warn', text: `E-Mail „${b.email}“ sieht ungültig aus.`, target: 'basics' })
  if (!b.phone.trim()) f.push({ level: 'warn', text: 'Telefonnummer fehlt.', target: 'basics' })
  if (!b.title.trim()) f.push({ level: 'info', text: 'Eine Berufsbezeichnung unter dem Namen hilft beim schnellen Einordnen.', target: 'basics' })
  if (!b.photo && b.photoVisible && doc.design.template !== 'ats')
    f.push({ level: 'warn', text: 'Statt eines Fotos ist der Platzhalter zu sehen. Lade ein Foto hoch oder entferne den Platzhalter.', target: 'basics' })
  else if (doc.lang === 'de' && !b.photo) f.push({ level: 'info', text: 'In Deutschland ist ein Bewerbungsfoto üblich (aber optional).', target: 'basics' })

  if (pages > 2) f.push({ level: 'warn', text: `Der Lebenslauf hat ${pages} Seiten. 1–2 Seiten sind üblich.`, target: 'list' })

  for (const s of doc.sections) {
    if (!s.visible) continue
    if (!s.title.trim()) f.push({ level: 'warn', text: 'Ein Abschnitt hat keine Überschrift.', target: s.id })
    if (s.kind === 'text') {
      const n = s.text.trim().length
      if (!n) f.push({ level: 'info', text: `„${s.title}“ ist leer und wird nicht gedruckt.`, target: s.id })
      else if (n > 900) f.push({ level: 'warn', text: `„${s.title}“ ist mit ${n} Zeichen recht lang. Ziel: 300–600.`, target: s.id })
    }
    if (s.kind === 'entries') {
      const vis = s.entries.filter((e) => e.visible)
      if (!vis.length) f.push({ level: 'info', text: `„${s.title}“ hat keine sichtbaren Einträge.`, target: s.id })
      for (const e of vis) {
        const name = e.title || e.subtitle || 'Ohne Titel'
        if (!e.title.trim() && !e.subtitle.trim()) f.push({ level: 'warn', text: `Leerer Eintrag in „${s.title}“.`, target: s.id })
        if (['experience', 'education', 'volunteering'].includes(s.preset) && !e.start.trim())
          f.push({ level: 'warn', text: `„${name}“: Startdatum fehlt.`, target: s.id })
        const ym = /^\d{4}-\d{2}$/
        const spans = [e, ...e.periods]
        for (const p of spans) {
          if (ym.test(p.start) && ym.test(p.end) && !p.current && p.end < p.start)
            f.push({ level: 'error', text: `„${name}“: Enddatum liegt vor dem Startdatum.`, target: s.id })
          const now = new Date()
          const cur = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
          if (ym.test(p.end) && !p.current && p.end > cur && s.preset === 'experience')
            f.push({ level: 'info', text: `„${name}“: Enddatum liegt in der Zukunft – stimmt das?`, target: s.id })
        }
        for (const p of e.periods)
          if (!p.start.trim() && !p.end.trim() && !p.current)
            f.push({ level: 'info', text: `„${name}“: Ein weiterer Zeitraum ist leer.`, target: s.id })
      }
      // reverse chronological: ongoing entries first, then by end date (start date breaks ties)
      const ym = /^\d{4}-\d{2}$/
      const dated = vis.filter((e) => ym.test(e.start))
      // an entry with several spans counts with its most recent one
      const key = (e: (typeof dated)[number]) =>
        [e, ...e.periods]
          .filter((p) => ym.test(p.start))
          .map((p) => `${p.current ? '9999-99' : ym.test(p.end) ? p.end : p.start}|${p.start}`)
          .sort()
          .at(-1)!
      for (let i = 1; i < dated.length; i++) {
        if (key(dated[i]) > key(dated[i - 1])) {
          f.push({
            level: 'info',
            text: `„${s.title}“: „${dated[i].title || 'Eintrag'}“ ist aktueller als „${dated[i - 1].title || 'Eintrag'}“ und sollte darüber stehen (laufende Einträge zuerst, dann nach Enddatum).`,
            target: s.id,
          })
          break
        }
      }
    }
    if (s.kind === 'skills' && !s.skills.some((k) => k.visible && k.name.trim()))
      f.push({ level: 'info', text: `„${s.title}“ hat keine Einträge.`, target: s.id })
  }

  // language consistency: German headings in an English CV and vice versa
  const de = /(erfahrung|bildung|fähigkeit|kenntnisse|sprachen|projekte|ehrenamt|interessen)/i
  const en = /(experience|education|skills|languages|projects|volunteering|interests)/i
  for (const s of doc.sections) {
    if (!s.visible) continue
    if (doc.lang === 'en' && de.test(s.title))
      f.push({ level: 'warn', text: `Sprache ist Englisch, aber „${s.title}“ klingt deutsch.`, target: s.id })
    if (doc.lang === 'de' && en.test(s.title) && !de.test(s.title))
      f.push({ level: 'info', text: `Sprache ist Deutsch, aber „${s.title}“ ist englisch.`, target: s.id })
  }
  return [...f, ...atsFindings(doc)]
}

const ICON = {
  error: <AlertTriangle size={16} className="c-error" />,
  warn: <AlertTriangle size={16} className="c-warn" />,
  info: <Info size={16} className="c-info" />,
}

function AtsCard({ doc, pages, open }: { doc: CVDoc; pages: number; open: (target: string) => void }) {
  const { score, criteria } = atsScore(doc, pages)
  const grade = score >= 90 ? 'Sehr gut lesbar' : score >= 75 ? 'Gut lesbar' : score >= 55 ? 'Mit Lücken lesbar' : 'Schwer lesbar'
  const tone = score >= 90 ? 'ok' : score >= 75 ? 'good' : score >= 55 ? 'warn' : 'bad'
  return (
    <section className={`ats-card tone-${tone}`}>
      <div className="ats-head">
        <div className="ats-ring" style={{ '--p': score } as CSSProperties} role="img" aria-label={`ATS-Score ${score} Prozent`}>
          <b>{score}</b>
          <small>%</small>
        </div>
        <div>
          <span className="eyebrow">ATS-Score</span>
          <strong className="ats-grade">{grade}</strong>
          <p className="muted small">So zuverlässig können Bewerbungsportale (Applicant Tracking Systems) deinen Lebenslauf auslesen. Bewertet werden Format und Struktur, nicht die Passung zur Stelle.</p>
        </div>
      </div>
      <ul className="ats-criteria">
        {criteria.map((c) => {
          const state = c.points >= c.max ? 'full' : c.points > 0 ? 'part' : 'none'
          return (
            <li key={c.label}>
              <button className={`ats-crit ${state}`} onClick={() => open(c.target)} disabled={state === 'full'}>
                {state === 'full' ? <CheckCircle2 size={15} /> : state === 'part' ? <CircleDot size={15} /> : <XCircle size={15} />}
                <span className="ats-crit-text">
                  <span className="pii">{c.label}</span>
                  {state !== 'full' && c.hint && <small className="pii">{c.hint}</small>}
                </span>
                <span className="ats-pts mono">
                  {c.points}/{c.max}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function CheckTab({ doc, pages, open }: { doc: CVDoc; pages: number; open: (target: string) => void }) {
  const findings = analyse(doc, pages)
  const counts = { error: 0, warn: 0, info: 0 }
  findings.forEach((x) => counts[x.level]++)
  return (
    <div className="panel-body">
      <span className="eyebrow">Qualität</span>
      <h2 className="panel-title">Prüfung</h2>
      <div className="check-summary">
        <span>
          <b>{pages}</b> {pages === 1 ? 'Seite' : 'Seiten'}
        </span>
        <span className="c-error">
          <b>{counts.error}</b> Fehler
        </span>
        <span className="c-warn">
          <b>{counts.warn}</b> Warnungen
        </span>
        <span className="c-info">
          <b>{counts.info}</b> Hinweise
        </span>
      </div>
      <AtsCard doc={doc} pages={pages} open={open} />
      {findings.length > 0 && <h3 className="check-sub">Hinweise</h3>}
      {findings.length === 0 ? (
        <div className="check-ok">
          <CheckCircle2 size={20} /> Alles sieht gut aus.
        </div>
      ) : (
        <ul className="findings">
          {findings.map((x, i) => (
            <li key={i}>
              <button className="finding" onClick={() => open(x.target)}>
                {ICON[x.level]}
                <span className="pii">{x.text}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

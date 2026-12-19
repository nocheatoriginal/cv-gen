import { AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import type { CVDoc, Lang, SectionPreset } from '../types'
import { FONTS, templateInfo } from '../defaults'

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
      text: 'ATS ignorieren das Foto. In Deutschland ist es üblich, für internationale Stellen lass es besser weg.',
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

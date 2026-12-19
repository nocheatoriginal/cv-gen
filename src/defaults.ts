import type {
  CVDoc,
  Design,
  Entry,
  Lang,
  Section,
  SectionKind,
  SectionPreset,
  Signature,
  SkillItem,
  TemplateId,
} from './types'

export const uid = () => Math.random().toString(36).slice(2, 10)

export const PRESET_INFO: Record<
  SectionPreset,
  { kind: SectionKind; column: 'main' | 'side'; de: string; en: string; hint: string }
> = {
  summary: { kind: 'text', column: 'main', de: 'Profil', en: 'Summary', hint: 'Kurzprofil / Über mich' },
  experience: { kind: 'entries', column: 'main', de: 'Berufserfahrung', en: 'Work Experience', hint: 'Jobs, Praktika' },
  education: { kind: 'entries', column: 'main', de: 'Bildungsweg', en: 'Education', hint: 'Studium, Schule' },
  projects: { kind: 'entries', column: 'main', de: 'Projekte', en: 'Projects', hint: 'Software-, Uni-Projekte' },
  skills: { kind: 'skills', column: 'side', de: 'Kenntnisse', en: 'Skills', hint: 'Mit Level-Anzeige' },
  languages: { kind: 'skills', column: 'side', de: 'Sprachkenntnisse', en: 'Languages', hint: 'Mit Niveau' },
  certificates: { kind: 'entries', column: 'main', de: 'Zertifikate', en: 'Certificates', hint: 'Kurse, Zertifikate' },
  volunteering: { kind: 'entries', column: 'main', de: 'Ehrenamt', en: 'Volunteering', hint: 'Engagement' },
  awards: { kind: 'entries', column: 'main', de: 'Auszeichnungen', en: 'Awards', hint: 'Preise, Stipendien' },
  publications: { kind: 'entries', column: 'main', de: 'Publikationen', en: 'Publications', hint: 'Paper, Artikel' },
  interests: { kind: 'tags', column: 'side', de: 'Interessen', en: 'Interests', hint: 'Hobbys als Schlagworte' },
  references: { kind: 'entries', column: 'main', de: 'Referenzen', en: 'References', hint: 'Ansprechpartner' },
  custom: { kind: 'entries', column: 'main', de: 'Eigener Abschnitt', en: 'Custom Section', hint: 'Frei gestaltbar' },
}

/** Common alternatives per heading, offered as one-click suggestions. */
export const HEADING_SUGGESTIONS: Partial<Record<SectionPreset, Record<Lang, string[]>>> = {
  summary: { de: ['Profil', 'Kurzprofil', 'Über mich'], en: ['Summary', 'Profile', 'About Me'] },
  experience: {
    de: ['Berufserfahrung', 'Beruflicher Werdegang', 'Praxiserfahrung'],
    en: ['Work Experience', 'Professional Experience', 'Experience'],
  },
  education: { de: ['Bildungsweg', 'Ausbildung', 'Studium & Schule'], en: ['Education', 'Academic Background'] },
  projects: { de: ['Projekte', 'Ausgewählte Projekte', 'Software-Projekte'], en: ['Projects', 'Selected Projects'] },
  skills: {
    de: ['Kenntnisse', 'IT-Kenntnisse', 'Technische Kenntnisse', 'Kompetenzen', 'Tech-Stack'],
    en: ['Skills', 'Technical Skills', 'Tech Stack', 'Core Competencies'],
  },
  languages: { de: ['Sprachen', 'Sprachkenntnisse'], en: ['Languages'] },
  certificates: { de: ['Zertifikate', 'Weiterbildungen'], en: ['Certificates', 'Certifications'] },
  interests: { de: ['Interessen', 'Hobbys'], en: ['Interests', 'Hobbies'] },
}

export const PRESENT_LABEL: Record<Lang, string> = { de: 'Heute', en: 'Present' }

export interface TemplateInfo {
  id: TemplateId
  name: string
  desc: string
  twoColumn: boolean
  /** name, photo and contacts sit at the top of the (left) side column instead of a page header */
  profileInSide?: boolean
  /** inherits the look of another template (its CSS class is added too) */
  base?: TemplateId
}

/** Templates that render entries of the main column on a timeline. */
export const usesTimeline = (id: TemplateId) => id === 'timeline' || id === 'moderntl'

export const TEMPLATES: TemplateInfo[] = [
  { id: 'sidebar', name: 'Seitenleiste', desc: 'Farbige Spalte mit Foto & Kontakt', twoColumn: true, profileInSide: true },
  { id: 'executive', name: 'Executive', desc: 'Durchgehend dunkle Seitenleiste', twoColumn: true, profileInSide: true },
  { id: 'modern', name: 'Modern', desc: 'Farbiger Kopf, zwei Spalten', twoColumn: true },
  { id: 'classic', name: 'Klassisch', desc: 'Einspaltig, zeitlos', twoColumn: false },
  { id: 'elegant', name: 'Elegant', desc: 'Serifen, zentrierter Kopf', twoColumn: false },
  { id: 'compact', name: 'Kompakt', desc: 'Viel Inhalt auf einer Seite', twoColumn: true },
  { id: 'timeline', name: 'Zeitstrahl', desc: 'Daten links, Inhalt rechts', twoColumn: false },
  { id: 'moderntl', name: 'Zeitstrahl Modern', desc: 'Farbiger Kopf, Zeitstrahl, kompakt', twoColumn: true, base: 'modern' },
  { id: 'swiss', name: 'Raster', desc: 'Überschriften in eigener Spalte', twoColumn: false },
  { id: 'minimal', name: 'Minimal', desc: 'Schlicht, ATS-freundlich', twoColumn: false },
  { id: 'harvard', name: 'Harvard', desc: 'Business-Standard mit Serifen', twoColumn: false },
  { id: 'ats', name: 'ATS Harvard', desc: 'Kompakt, einspaltig, maschinenlesbar', twoColumn: false, base: 'harvard' },
]

export const templateInfo = (id: TemplateId) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0]

/** Column order for a template ([] = single column). */
export function templateColumns(id: TemplateId): ('main' | 'side')[] {
  const t = templateInfo(id)
  return !t.twoColumn ? [] : t.profileInSide ? ['side', 'main'] : ['main', 'side']
}

/** `static`: real font cuts, embedded as TrueType in the PDF (variable fonts become Type 3). */
export const FONTS: { id: string; label: string; family: string; serif?: boolean; static?: boolean }[] = [
  { id: 'open-sans', label: 'Open Sans', family: "'Open Sans Variable', sans-serif" },
  { id: 'noto-sans', label: 'Noto Sans', family: "'Noto Sans Variable', sans-serif" },
  { id: 'inter', label: 'Inter', family: "'Inter Variable', sans-serif" },
  { id: 'roboto', label: 'Roboto', family: "'Roboto Variable', sans-serif" },
  { id: 'lato', label: 'Lato', family: "'Lato', sans-serif", static: true },
  { id: 'source-sans', label: 'Source Sans 3', family: "'Source Sans 3', sans-serif", static: true },
  { id: 'ibm-plex', label: 'IBM Plex Sans', family: "'IBM Plex Sans Variable', sans-serif" },
  { id: 'montserrat', label: 'Montserrat', family: "'Montserrat Variable', sans-serif" },
  { id: 'raleway', label: 'Raleway', family: "'Raleway Variable', sans-serif" },
  { id: 'merriweather', label: 'Merriweather', family: "'Merriweather Variable', serif", serif: true },
  { id: 'lora', label: 'Lora', family: "'Lora Variable', serif", serif: true },
  { id: 'eb-garamond', label: 'EB Garamond', family: "'EB Garamond', serif", serif: true, static: true },
  { id: 'playfair', label: 'Playfair Display', family: "'Playfair Display Variable', serif", serif: true },
]

export const fontFamily = (id: string) => FONTS.find((f) => f.id === id)?.family ?? FONTS[0].family

export const COLOR_PRESETS: { name: string; accent: string; sidebar: string }[] = [
  { name: 'Indigo', accent: '#45457e', sidebar: '#45457e' },
  { name: 'Navy', accent: '#1f3a5f', sidebar: '#1f3a5f' },
  { name: 'Petrol', accent: '#0f5e6b', sidebar: '#12505b' },
  { name: 'Wald', accent: '#2f5d46', sidebar: '#2f4f3e' },
  { name: 'Bordeaux', accent: '#7a2638', sidebar: '#5e1f2d' },
  { name: 'Terracotta', accent: '#b0553a', sidebar: '#7f3d2b' },
  { name: 'Graphit', accent: '#33373d', sidebar: '#2b2f35' },
  { name: 'Schwarz', accent: '#111111', sidebar: '#161616' },
]

export const DEFAULT_DESIGN: Design = {
  template: 'sidebar',
  accent: '#45457e',
  sidebarBg: '#45457e',
  bodyFont: 'open-sans',
  headingFont: 'open-sans',
  fontSize: 9,
  lineHeight: 1.45,
  margin: 14,
  sectionGap: 6,
  entryGap: 3.5,
  sideWidth: 34,
  skillStyle: 'dots',
  headingStyle: 'underline',
  uppercaseHeadings: false,
  dateFormat: 'MM/YYYY',
  photoShape: 'circle',
  photoSize: 42,
  showIcons: true,
  linkUnderline: true,
  highlightSummary: true,
}

/** Recommended design tweaks when switching templates. */
export const TEMPLATE_DEFAULTS: Record<TemplateId, Partial<Design>> = {
  sidebar: { headingStyle: 'underline', uppercaseHeadings: false, sideWidth: 34, photoShape: 'circle', skillStyle: 'dots', showIcons: true, highlightSummary: true },
  executive: { headingStyle: 'underline', uppercaseHeadings: true, sideWidth: 33, photoShape: 'circle', skillStyle: 'bars', showIcons: true, highlightSummary: false },
  modern: { headingStyle: 'bar', uppercaseHeadings: true, sideWidth: 32, photoShape: 'circle', skillStyle: 'dots', showIcons: true, highlightSummary: true },
  classic: { headingStyle: 'underline', uppercaseHeadings: true, photoShape: 'rounded', showIcons: true, highlightSummary: true },
  elegant: { headingStyle: 'plain', uppercaseHeadings: true, photoShape: 'circle', showIcons: true, highlightSummary: true },
  compact: { headingStyle: 'boxed', uppercaseHeadings: true, sideWidth: 30, skillStyle: 'chips', photoShape: 'rounded', showIcons: true, highlightSummary: true },
  timeline: { headingStyle: 'underline', uppercaseHeadings: false, photoShape: 'rounded', showIcons: true, highlightSummary: true },
  moderntl: {
    headingStyle: 'bar',
    uppercaseHeadings: true,
    sideWidth: 30,
    photoShape: 'circle',
    skillStyle: 'text',
    showIcons: true,
    highlightSummary: false,
    photoSize: 30,
    fontSize: 8.8,
    lineHeight: 1.38,
    margin: 10,
    sectionGap: 4.5,
    entryGap: 2.6,
  },
  swiss: { headingStyle: 'plain', uppercaseHeadings: false, photoShape: 'rounded', skillStyle: 'text', showIcons: true, highlightSummary: false },
  minimal: { headingStyle: 'underline', uppercaseHeadings: true, photoShape: 'square', skillStyle: 'text', showIcons: false, highlightSummary: false },
  harvard: {
    headingStyle: 'underline',
    uppercaseHeadings: true,
    photoShape: 'square',
    photoSize: 32,
    skillStyle: 'text',
    showIcons: false,
    highlightSummary: false,
    bodyFont: 'eb-garamond',
    headingFont: 'eb-garamond',
    fontSize: 10.5,
  },
  // Harvard structure, tuned for applicant tracking systems: one column, real
  // text everywhere (no icons, dots or bars), a clean sans for the body text.
  ats: {
    headingStyle: 'underline',
    uppercaseHeadings: true,
    photoShape: 'rounded',
    photoSize: 28,
    skillStyle: 'text',
    showIcons: false,
    highlightSummary: false,
    linkUnderline: false,
    bodyFont: 'source-sans',
    headingFont: 'eb-garamond',
    fontSize: 9.6,
    lineHeight: 1.32,
    margin: 11,
    sectionGap: 3.6,
    entryGap: 2.2,
  },
}

/** Follow the template only while the user hasn't changed them. */
const SOFT_KEYS = ['bodyFont', 'headingFont', 'fontSize', 'lineHeight', 'margin', 'sectionGap', 'entryGap', 'photoSize'] as const

/**
 * Design patch for switching templates. Fonts, sizes and spacing only follow
 * the template when the user kept the previous template's values.
 */
export function switchTemplate(d: Design, to: TemplateId): Partial<Design> {
  const prev = TEMPLATE_DEFAULTS[d.template]
  const next = TEMPLATE_DEFAULTS[to]
  const patch: Partial<Design> = { ...next, template: to }
  for (const k of SOFT_KEYS) {
    const untouched = d[k] === (prev[k] ?? DEFAULT_DESIGN[k])
    if (untouched) (patch as Record<string, unknown>)[k] = next[k] ?? DEFAULT_DESIGN[k]
    else delete patch[k]
  }
  return patch
}

export function newEntry(p: Partial<Entry> = {}): Entry {
  return {
    id: uid(),
    visible: true,
    title: '',
    subtitle: '',
    location: '',
    start: '',
    end: '',
    current: false,
    periods: [],
    url: '',
    description: '',
    ...p,
  }
}

export function newSkill(p: Partial<SkillItem> = {}): SkillItem {
  return { id: uid(), visible: true, name: '', detail: '', level: 3, ...p }
}

export function newSection(preset: SectionPreset, lang: Lang, p: Partial<Section> = {}): Section {
  const info = PRESET_INFO[preset]
  return {
    id: uid(),
    kind: info.kind,
    preset,
    title: info[lang],
    visible: true,
    column: info.column,
    text: '',
    entries: [],
    skills: [],
    tags: [],
    ...p,
  }
}

export const emptySignature = (): Signature => ({ visible: false, image: '', place: '', date: '', showName: true })

export function blankDoc(lang: Lang = 'de'): CVDoc {
  return {
    id: uid(),
    name: lang === 'de' ? 'Neuer Lebenslauf' : 'New Resume',
    updatedAt: Date.now(),
    lang,
    labels: { present: PRESENT_LABEL[lang] },
    basics: {
      name: '',
      title: '',
      email: '',
      phone: '',
      location: '',
      website: '',
      websiteLabel: '',
      photo: '',
      photoVisible: true,
      fields: [],
    },
    sections: [
      newSection('summary', lang),
      newSection('experience', lang, { entries: [newEntry()] }),
      newSection('education', lang, { entries: [newEntry()] }),
      newSection('skills', lang, { skills: [newSkill()] }),
      newSection('languages', lang, { skills: [newSkill({ level: 5 })] }),
    ],
    signature: emptySignature(),
    design: { ...DEFAULT_DESIGN },
  }
}

/** Neutral example (contains no real personal data). */
export function sampleDoc(): CVDoc {
  const lang: Lang = 'de'
  return {
    id: uid(),
    name: 'Beispiel',
    updatedAt: Date.now(),
    lang,
    labels: { present: 'Heute' },
    basics: {
      name: 'Max Mustermann',
      title: 'Software Engineer',
      email: 'max.mustermann@example.com',
      phone: '+49 151 23456789',
      location: 'Musterstraße 1, 12345 Musterstadt',
      website: 'https://example.com',
      websiteLabel: '',
      photo: '',
      photoVisible: true,
      fields: [],
    },
    sections: [
      newSection('summary', lang, {
        text:
          'Software Engineer mit Fokus auf Web- und Anwendungsentwicklung. Erfahrung mit agilen Methoden, automatisierten Tests und der Arbeit in interdisziplinären Teams.',
      }),
      newSection('experience', lang, {
        entries: [
          newEntry({
            title: 'Beispiel GmbH',
            subtitle: 'Werkstudent Softwareentwicklung',
            location: 'Musterstadt',
            start: '2024-03',
            current: true,
            description: '- Entwicklung von Web-Anwendungen mit **React** und TypeScript\n- Aufbau automatisierter Tests in der CI-Pipeline',
          }),
          newEntry({
            title: 'Muster AG',
            subtitle: 'Praktikant',
            location: 'Beispielstadt',
            start: '2023-03',
            end: '2023-08',
            description: '- Mitarbeit an einer internen Plattform im Scrum-Team',
          }),
        ],
      }),
      newSection('education', lang, {
        entries: [
          newEntry({
            title: 'Hochschule Musterstadt',
            subtitle: 'Bachelor of Science (B.Sc.)',
            location: 'Musterstadt',
            start: '2021-10',
            current: true,
            description: '- Studiengang: Informatik',
          }),
          newEntry({
            title: 'Muster-Gymnasium',
            subtitle: 'Abitur',
            location: 'Musterstadt',
            start: '2013-08',
            end: '2021-06',
          }),
        ],
      }),
      newSection('projects', lang, {
        entries: [
          newEntry({
            title: 'GitHub',
            url: 'https://github.com/',
            description: '- Minesweeper-Klon\n- 2048',
          }),
        ],
      }),
      newSection('skills', lang, {
        skills: [
          newSkill({ name: 'Java', level: 5 }),
          newSkill({ name: 'TypeScript', level: 4 }),
          newSkill({ name: 'React', level: 4 }),
          newSkill({ name: 'Docker', level: 3 }),
          newSkill({ name: 'Git', level: 4 }),
        ],
      }),
      newSection('languages', lang, {
        skills: [
          newSkill({ name: 'Deutsch', detail: 'Muttersprache', level: 5 }),
          newSkill({ name: 'Englisch', detail: 'Fließend (C1)', level: 4 }),
        ],
      }),
    ],
    signature: { ...emptySignature(), visible: true, place: 'Musterstadt' },
    design: { ...DEFAULT_DESIGN },
  }
}

/** Sets all headings of preset sections to the default for a language. Custom titles of 'custom' sections stay. */
export function translateHeadings(doc: CVDoc, lang: Lang): CVDoc {
  return {
    ...doc,
    lang,
    labels: { ...doc.labels, present: PRESENT_LABEL[lang] },
    sections: doc.sections.map((s) =>
      s.preset === 'custom' ? s : { ...s, title: PRESET_INFO[s.preset][lang] },
    ),
  }
}

/** Fills in missing fields of older/imported documents. */
export function normalizeDoc(d: CVDoc): CVDoc {
  const base = blankDoc(d.lang ?? 'de')
  return {
    ...base,
    ...d,
    labels: { ...base.labels, ...d.labels },
    basics: { ...base.basics, ...d.basics, fields: d.basics?.fields ?? [] },
    design: { ...DEFAULT_DESIGN, ...d.design },
    signature: { ...emptySignature(), ...d.signature },
    sections: (d.sections ?? []).map((s) => ({
      ...newSection(s.preset ?? 'custom', d.lang ?? 'de'),
      ...s,
      entries: (s.entries ?? []).map((e) => newEntry(e)),
      skills: (s.skills ?? []).map((k) => newSkill(k)),
      tags: s.tags ?? [],
    })),
  }
}

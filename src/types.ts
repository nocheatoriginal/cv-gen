export type Lang = 'de' | 'en'

export type SectionKind = 'text' | 'entries' | 'skills' | 'tags'

/** Preset key: used to translate the default heading and choose an icon. */
export type SectionPreset =
  | 'summary'
  | 'experience'
  | 'education'
  | 'projects'
  | 'skills'
  | 'languages'
  | 'certificates'
  | 'volunteering'
  | 'awards'
  | 'publications'
  | 'interests'
  | 'references'
  | 'custom'

export type Column = 'main' | 'side'

/** An extra time span of an entry, e.g. when a job was interrupted. */
export interface Period {
  id: string
  start: string
  end: string
  current: boolean
}

export interface Entry {
  id: string
  visible: boolean
  title: string // e.g. company / school
  subtitle: string // e.g. role / degree
  location: string
  start: string // "YYYY-MM", "YYYY" or free text
  end: string
  current: boolean
  /** further spans besides start/end (shown together, newest first) */
  periods: Period[]
  url: string
  description: string // lines; "- " / "• " prefix → bullet
}

export interface SkillItem {
  id: string
  visible: boolean
  name: string
  detail: string
  level: number // 0 = no level, 1..5
}

export interface Section {
  id: string
  kind: SectionKind
  preset: SectionPreset
  title: string
  visible: boolean
  column: Column
  text: string // for kind = text
  entries: Entry[] // for kind = entries
  skills: SkillItem[] // for kind = skills
  tags: string[] // for kind = tags
}

export type ContactIcon =
  | 'mail'
  | 'phone'
  | 'location'
  | 'web'
  | 'linkedin'
  | 'github'
  | 'birthday'
  | 'nationality'
  | 'license'
  | 'link'
  | 'none'

export interface CustomField {
  id: string
  icon: ContactIcon
  label: string // optional prefix label like "Geburtsdatum"
  value: string
  link: string
}

export interface Basics {
  name: string
  title: string
  email: string
  phone: string
  location: string
  website: string
  websiteLabel: string
  photo: string // data URL ('' = none)
  photoVisible: boolean
  fields: CustomField[]
}

export type TemplateId =
  | 'sidebar'
  | 'executive'
  | 'modern'
  | 'classic'
  | 'elegant'
  | 'compact'
  | 'timeline'
  | 'moderntl'
  | 'minimal'
  | 'swiss'
  | 'harvard'
  | 'ats'
export type SkillStyle = 'dots' | 'bars' | 'text' | 'chips'
export type HeadingStyle = 'underline' | 'bar' | 'plain' | 'boxed'
export type DateFormat = 'MM/YYYY' | 'MM.YYYY' | 'MMM YYYY' | 'MMMM YYYY' | 'YYYY'
export type PhotoShape = 'circle' | 'rounded' | 'square'

export interface Design {
  template: TemplateId
  accent: string
  sidebarBg: string
  bodyFont: string
  headingFont: string
  fontSize: number // pt
  lineHeight: number
  margin: number // mm, page padding
  sectionGap: number // mm
  entryGap: number // mm
  sideWidth: number // percent of page for side column
  skillStyle: SkillStyle
  headingStyle: HeadingStyle
  uppercaseHeadings: boolean
  dateFormat: DateFormat
  photoShape: PhotoShape
  photoSize: number // mm
  showIcons: boolean
  linkUnderline: boolean
  highlightSummary: boolean
}

export interface Labels {
  present: string
}

/** "Ort, Datum" + signature at the end of the CV (common in Germany). */
export interface Signature {
  visible: boolean
  image: string // transparent PNG data URL ('' = empty line for signing by hand)
  place: string
  date: string // '' = today's date, filled in automatically
  showName: boolean
}

export interface CVDoc {
  id: string
  name: string
  updatedAt: number
  lang: Lang
  labels: Labels
  basics: Basics
  sections: Section[]
  signature: Signature
  design: Design
}

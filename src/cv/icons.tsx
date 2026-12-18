import {
  Award,
  BookOpen,
  Briefcase,
  Cake,
  Car,
  Flag,
  FolderGit2,
  Globe,
  GraduationCap,
  HandHeart,
  Heart,
  Languages,
  Link,
  Mail,
  MapPin,
  NotebookPen,
  Phone,
  Sparkles,
  User,
  Users,
  Wrench,
} from 'lucide-react'
import type { ContactIcon, SectionPreset } from '../types'
import type { ComponentType, SVGProps } from 'react'

type IconC = ComponentType<SVGProps<SVGSVGElement> & { size?: number | string; strokeWidth?: number }>

const GitHub: IconC = (p) => (
  <svg viewBox="0 0 24 24" width={p.size} height={p.size} fill="currentColor" className={p.className}>
    <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.5 11.5 0 0 0 12 .5Z" />
  </svg>
)
const LinkedIn: IconC = (p) => (
  <svg viewBox="0 0 24 24" width={p.size} height={p.size} fill="currentColor" className={p.className}>
    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
  </svg>
)

export const CONTACT_ICONS: Record<ContactIcon, { label: string; Icon: IconC | null }> = {
  mail: { label: 'E-Mail', Icon: Mail },
  phone: { label: 'Telefon', Icon: Phone },
  location: { label: 'Ort', Icon: MapPin },
  web: { label: 'Webseite', Icon: Globe },
  linkedin: { label: 'LinkedIn', Icon: LinkedIn },
  github: { label: 'GitHub', Icon: GitHub },
  birthday: { label: 'Geburtstag', Icon: Cake },
  nationality: { label: 'Nationalität', Icon: Flag },
  license: { label: 'Führerschein', Icon: Car },
  link: { label: 'Link', Icon: Link },
  none: { label: 'Kein Icon', Icon: null },
}

export const SECTION_ICONS: Record<SectionPreset, IconC> = {
  summary: User,
  experience: Briefcase,
  education: GraduationCap,
  projects: FolderGit2,
  skills: Wrench,
  languages: Languages,
  certificates: Award,
  volunteering: HandHeart,
  awards: Sparkles,
  publications: BookOpen,
  interests: Heart,
  references: Users,
  custom: NotebookPen,
}

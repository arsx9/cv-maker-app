export type ResumeSectionId =
  | 'summary'
  | 'workExperience'
  | 'selectedProjects'
  | 'achievements'
  | 'skills'
  | 'tools'
  | 'education'

export type ResumeLink = {
  id: string
  label: string
  url: string
}

export type ResumeEntry = {
  id: string
  /** Role for jobs; the name for projects and achievements. */
  title: string
  /** Employer, for jobs. Kept apart from the role so templates can format both. */
  company?: string
  subtitle?: string
  date: string
  /** Rich text: paragraphs and "- " bullet lines (see richTextMarkup.ts). */
  description: string
}

/** Entry as stored before descriptions existed: a plain list of bullets. */
export type ResumeEntryInput = Omit<ResumeEntry, 'description'> & {
  description?: string
  bullets?: string[]
}

export type ResumeSkillGroup = {
  id: string
  label: string
  items: string[]
}

export type ResumeTemplateKey = 'classic' | 'ats'

export type DocumentFontKey =
  | 'charter'
  | 'inter'
  | 'georgia'
  | 'garamond'
  | 'lato'
  | 'arial'

export type DocumentPageSizeKey = 'a4' | 'letter'

export type DocumentMargins = {
  top: number
  right: number
  bottom: number
  left: number
}

export type DocumentTypography = {
  nameSize: number
  nameBold: boolean
  headerTextSize: number
  headerTextBold: boolean
  sectionTitleSize: number
  sectionTitleBold: boolean
  subheadingSize: number
  subheadingBold: boolean
  bodySize: number
  bodyBold: boolean
  tagSize: number
  tagBold: boolean
}

export type DocumentStyleSettings = {
  accentColor: string
  fontFamily: DocumentFontKey
  pageSize: DocumentPageSizeKey
  gutter: number
  margins: DocumentMargins
  typography: DocumentTypography
}

export type ResumeSectionTitles = Record<ResumeSectionId, string>

export type ResumeEducation = {
  degree: string
  institution: string
  date: string
}

export type ResumePersonalInfo = {
  fullName: string
  headline: string
  location: string
  phone: string
  email: string
  links: ResumeLink[]
}

export type ResumeData = {
  personal: ResumePersonalInfo
  styleSettings: DocumentStyleSettings
  summary: string
  sectionOrder: ResumeSectionId[]
  sectionTitles: ResumeSectionTitles
  hiddenSections: ResumeSectionId[]
  workExperience: ResumeEntry[]
  selectedProjects: ResumeEntry[]
  achievements: ResumeEntry[]
  skillGroups: ResumeSkillGroup[]
  tools: string[]
  education: ResumeEducation
}

/** Master record of everything about a person; CVs pick from it. */
export type ProfileData = {
  personal: ResumePersonalInfo
  summary: string
  workExperience: ResumeEntry[]
  selectedProjects: ResumeEntry[]
  achievements: ResumeEntry[]
  skillGroups: ResumeSkillGroup[]
  tools: string[]
  education: ResumeEducation
}

export type ProfileRecord = {
  id: string
  name: string
  data: ProfileData
  createdAt: string
  updatedAt: string
}

export type ProfileListItem = Pick<ProfileRecord, 'id' | 'name' | 'updatedAt'> & {
  fullName: string
  headline: string
  experienceCount: number
  projectCount: number
  resumeCount: number
}

/** Profile list sections a CV can pick items from, in CV order. */
export type ResumeSelectableSection =
  | 'workExperience'
  | 'selectedProjects'
  | 'achievements'
  | 'skillGroups'
  | 'links'

export type ResumeSelection = Record<ResumeSelectableSection, string[]>

/** What a profile-linked CV stores: its picks, order, layout and overrides. */
export type ResumeComposition = {
  selection: ResumeSelection
  /** null means "use the profile's value". */
  headline: string | null
  summary: string | null
  styleSettings: DocumentStyleSettings
  sectionOrder: ResumeSectionId[]
  sectionTitles: ResumeSectionTitles
  hiddenSections: ResumeSectionId[]
}

export type ResumeRecord = {
  id: string
  title: string
  templateKey: string
  tags: string[]
  /** For profile-linked CVs this is resolved from the profile on every read. */
  data: ResumeData
  profileId: string | null
  composition: ResumeComposition | null
  createdAt: string
  updatedAt: string
}

export type ResumeListItem = Pick<
  ResumeRecord,
  'id' | 'title' | 'templateKey' | 'tags' | 'updatedAt' | 'profileId'
> & {
  profileName: string | null
}

/** The parts of a cover letter's appearance the user chooses. */
export type CoverLetterLook = {
  accentColor: string
  fontFamily: DocumentFontKey
  /** The CV whose colour and font were copied; null once edited by hand. */
  sourceResumeId: string | null
}

export type CoverLetterData = {
  senderName: string
  /** Job title / headline shown under the name. */
  senderTitle: string
  senderLocation: string
  senderPhone: string
  senderEmail: string
  senderLinks: ResumeLink[]
  /** Colour and font; everything else in styleSettings is fixed. */
  look: CoverLetterLook
  styleSettings: DocumentStyleSettings
  recipientName: string
  recipientTitle: string
  recipientCompany: string
  recipientAddress: string
  date: string
  subject: string
  greeting: string
  paragraphs: string[]
  closing: string
  signature: string
}

export type CoverLetterRecord = {
  id: string
  title: string
  tags: string[]
  linkedResumeId: string | null
  data: CoverLetterData
  createdAt: string
  updatedAt: string
}

export type CoverLetterListItem = Pick<
  CoverLetterRecord,
  'id' | 'title' | 'tags' | 'linkedResumeId' | 'updatedAt'
>

export const resumeSectionOptions: Array<{
  id: ResumeSectionId
  label: string
}> = [
  { id: 'summary', label: 'Professional Summary' },
  { id: 'workExperience', label: 'Work Experience' },
  { id: 'selectedProjects', label: 'Selected Projects' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'skills', label: 'Skills' },
  { id: 'tools', label: 'Tools' },
  { id: 'education', label: 'Education' },
]

export const defaultResumeSectionTitles: ResumeSectionTitles = Object.fromEntries(
  resumeSectionOptions.map(({ id, label }) => [id, label]),
) as ResumeSectionTitles

export const defaultDocumentTypography: DocumentTypography = {
  nameSize: 16,
  nameBold: true,
  headerTextSize: 10,
  headerTextBold: false,
  sectionTitleSize: 12,
  sectionTitleBold: true,
  subheadingSize: 10,
  subheadingBold: true,
  bodySize: 10,
  bodyBold: false,
  tagSize: 8.5,
  tagBold: false,
}

export const documentTypographyFieldOptions = [
  { key: 'name', label: 'Name' },
  { key: 'headerText', label: 'Header text (headline & contact)' },
  { key: 'sectionTitle', label: 'Section headings' },
  { key: 'subheading', label: 'Subheadings (entry titles)' },
  { key: 'body', label: 'Body text (summary & descriptions)' },
  { key: 'tag', label: 'Tags (skills & tools)' },
] as const satisfies ReadonlyArray<{
  key: 'name' | 'headerText' | 'sectionTitle' | 'subheading' | 'body' | 'tag'
  label: string
}>

function typographyFontWeight(bold: boolean) {
  return bold ? '700' : '400'
}

export function documentTypographyCssVars(
  typography: DocumentTypography,
): Record<string, string> {
  return {
    '--name-font-size': `${typography.nameSize}pt`,
    '--name-font-weight': typographyFontWeight(typography.nameBold),
    '--header-text-font-size': `${typography.headerTextSize}pt`,
    '--header-text-font-weight': typographyFontWeight(typography.headerTextBold),
    '--section-title-font-size': `${typography.sectionTitleSize}pt`,
    '--section-title-font-weight': typographyFontWeight(typography.sectionTitleBold),
    '--subheading-font-size': `${typography.subheadingSize}pt`,
    '--subheading-font-weight': typographyFontWeight(typography.subheadingBold),
    '--body-font-size': `${typography.bodySize}pt`,
    '--body-font-weight': typographyFontWeight(typography.bodyBold),
    '--tag-font-size': `${typography.tagSize}pt`,
    '--tag-font-weight': typographyFontWeight(typography.tagBold),
  }
}

export const documentFontOptions: Array<{
  id: DocumentFontKey
  label: string
}> = [
  { id: 'charter', label: 'Charter Serif' },
  { id: 'inter', label: 'Inter Sans' },
  { id: 'georgia', label: 'Georgia Serif' },
  { id: 'garamond', label: 'Garamond Serif' },
  { id: 'lato', label: 'Lato Sans' },
  { id: 'arial', label: 'Arial / Helvetica (ATS safe)' },
]

export const documentPageSizeOptions: Array<{
  id: DocumentPageSizeKey
  label: string
}> = [
  { id: 'a4', label: 'A4' },
  { id: 'letter', label: 'US Letter' },
]

export const documentFontStacks: Record<DocumentFontKey, string> = {
  charter:
    '"Charter", "Charter BT", "Bitstream Charter", "Sitka Text", "Cambria", "Georgia", serif',
  inter:
    'Inter, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  georgia: 'Georgia, "Times New Roman", serif',
  garamond: '"EB Garamond", Garamond, "Times New Roman", serif',
  lato: 'Lato, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  arial: 'Arial, "Liberation Sans", Helvetica, sans-serif',
}

export const documentFontStylesheets: Partial<Record<DocumentFontKey, string>> = {
  lato: 'https://fonts.googleapis.com/css2?family=Lato:ital,wght@0,400;0,700;1,400&display=swap',
}

export function getDocumentFontStylesheet(
  fontFamily: DocumentFontKey,
): string | undefined {
  return documentFontStylesheets[fontFamily]
}

export const documentPageDimensions: Record<
  DocumentPageSizeKey,
  { width: number; height: number; printName: string }
> = {
  a4: {
    width: 8.27,
    height: 11.69,
    printName: 'A4',
  },
  letter: {
    width: 8.5,
    height: 11,
    printName: 'Letter',
  },
}

/** "Role, Company" for jobs, or just the title for other entries. */
export function formatEntryHeading(entry: Pick<ResumeEntry, 'title' | 'company'>) {
  return [entry.title.trim(), entry.company?.trim()].filter(Boolean).join(', ')
}

/**
 * Jobs saved before the company field existed often hold "Role, Company" in
 * the title. Suggest the split when such a job is opened for editing.
 */
export function splitLegacyRoleCompany(entry: ResumeEntry): ResumeEntry {
  if (entry.company?.trim()) {
    return entry
  }

  const title = entry.title.trim()
  if (title.endsWith(',')) {
    // "Software Engineer," with the employer kept in the subtitle.
    return { ...entry, title: title.slice(0, -1).trim() }
  }

  const comma = title.lastIndexOf(', ')
  if (comma > 0) {
    return { ...entry, title: title.slice(0, comma).trim(), company: title.slice(comma + 2).trim() }
  }

  return entry
}

/** A resume template as the user sees it: built-in key, editable name. */
export type TemplateInfo = {
  key: string
  name: string
  description: string
  defaultName: string
  defaultDescription: string
  isCustomised: boolean
}

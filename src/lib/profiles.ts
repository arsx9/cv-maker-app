import {
  defaultResumeStyleSettings,
  normalizeEntries,
  normalizeSectionTitles,
  normalizeSkillGroups,
  normalizeStyleSettings,
  type PartialStyleSettings,
} from './defaults'
import type {
  ProfileData,
  ResumeComposition,
  ResumeData,
  ResumeEducation,
  ResumeEntry,
  ResumeEntryInput,
  ResumePersonalInfo,
  ResumeSectionId,
  ResumeSectionTitles,
  ResumeSelectableSection,
  ResumeSelection,
  ResumeSkillGroup,
} from './documents'
import { resumeSectionOptions } from './documents'

export const resumeSelectableSections: ResumeSelectableSection[] = [
  'workExperience',
  'selectedProjects',
  'achievements',
  'skillGroups',
  'links',
]

const allSectionIds = resumeSectionOptions.map((option) => option.id)

export function createEmptyProfileData(): ProfileData {
  return {
    personal: {
      fullName: '',
      headline: '',
      location: '',
      phone: '',
      email: '',
      links: [],
    },
    summary: '',
    workExperience: [],
    selectedProjects: [],
    achievements: [],
    skillGroups: [],
    tools: [],
    education: { degree: '', institution: '', date: '' },
  }
}

type ProfileDataInput = Partial<
  Omit<ProfileData, 'personal' | 'education' | 'workExperience' | 'selectedProjects' | 'achievements'>
> & {
  workExperience?: ResumeEntryInput[]
  selectedProjects?: ResumeEntryInput[]
  achievements?: ResumeEntryInput[]
  personal?: Partial<ResumePersonalInfo>
  education?: Partial<ResumeEducation>
}

export function normalizeProfileData(input: ProfileDataInput | undefined): ProfileData {
  const empty = createEmptyProfileData()

  return {
    personal: { ...empty.personal, ...input?.personal, links: input?.personal?.links ?? [] },
    summary: input?.summary ?? '',
    workExperience: normalizeEntries(input?.workExperience),
    selectedProjects: normalizeEntries(input?.selectedProjects),
    achievements: normalizeEntries(input?.achievements),
    skillGroups: normalizeSkillGroups(input?.skillGroups ?? [], undefined),
    tools: (input?.tools ?? []).map((tool) => tool.trim()).filter(Boolean),
    education: { ...empty.education, ...input?.education },
  }
}

/** Items of a profile section, keyed by id, in profile order. */
export function getProfileSectionItems(
  profile: ProfileData,
  section: ResumeSelectableSection,
): Array<{ id: string }> {
  switch (section) {
    case 'workExperience':
      return profile.workExperience
    case 'selectedProjects':
      return profile.selectedProjects
    case 'achievements':
      return profile.achievements
    case 'skillGroups':
      return profile.skillGroups
    case 'links':
      return profile.personal.links
  }
}

function selectEverything(profile: ProfileData): ResumeSelection {
  return Object.fromEntries(
    resumeSelectableSections.map((section) => [
      section,
      getProfileSectionItems(profile, section).map((item) => item.id),
    ]),
  ) as ResumeSelection
}

/** A new CV for a profile starts with everything included, in profile order. */
export function createCompositionFromProfile(
  profile: ProfileData,
  layout?: Partial<
    Pick<ResumeComposition, 'styleSettings' | 'sectionOrder' | 'sectionTitles' | 'hiddenSections'>
  >,
): ResumeComposition {
  return {
    selection: selectEverything(profile),
    headline: null,
    summary: null,
    styleSettings: structuredClone(layout?.styleSettings ?? defaultResumeStyleSettings),
    sectionOrder: layout?.sectionOrder ?? [...allSectionIds],
    sectionTitles: normalizeSectionTitles(layout?.sectionTitles),
    hiddenSections:
      layout?.hiddenSections ??
      allSectionIds.filter((sectionId) => !profileHasContentFor(profile, sectionId)),
  }
}

function profileHasContentFor(profile: ProfileData, sectionId: ResumeSectionId) {
  switch (sectionId) {
    case 'summary':
      return Boolean(profile.summary.trim())
    case 'workExperience':
      return profile.workExperience.length > 0
    case 'selectedProjects':
      return profile.selectedProjects.length > 0
    case 'achievements':
      return profile.achievements.length > 0
    case 'skills':
      return profile.skillGroups.length > 0
    case 'tools':
      return profile.tools.length > 0
    case 'education':
      return Boolean(profile.education.degree || profile.education.institution)
  }
}

type CompositionInput = {
  selection?: Partial<ResumeSelection>
  headline?: string | null
  summary?: string | null
  styleSettings?: PartialStyleSettings
  sectionOrder?: ResumeSectionId[]
  sectionTitles?: Partial<ResumeSectionTitles>
  hiddenSections?: ResumeSectionId[]
}

export function normalizeComposition(input: CompositionInput): ResumeComposition {
  const sectionOrder = (input.sectionOrder ?? []).filter((id) => allSectionIds.includes(id))
  // Sections added to the app later still show up in older CVs.
  for (const sectionId of allSectionIds) {
    if (!sectionOrder.includes(sectionId)) {
      sectionOrder.push(sectionId)
    }
  }

  return {
    selection: Object.fromEntries(
      resumeSelectableSections.map((section) => [
        section,
        [...new Set(input.selection?.[section] ?? [])],
      ]),
    ) as ResumeSelection,
    headline: input.headline ?? null,
    summary: input.summary ?? null,
    styleSettings: normalizeStyleSettings(input.styleSettings, defaultResumeStyleSettings),
    sectionOrder,
    sectionTitles: normalizeSectionTitles(input.sectionTitles),
    hiddenSections: (input.hiddenSections ?? []).filter((id) => allSectionIds.includes(id)),
  }
}

function pickInOrder<T extends { id: string }>(items: T[], ids: string[]): T[] {
  const byId = new Map(items.map((item) => [item.id, item]))
  return ids.flatMap((id) => {
    const item = byId.get(id)
    return item ? [item] : []
  })
}

/** Builds the document a template renders from a profile and a CV's picks. */
export function resolveResumeData(
  profile: ProfileData,
  composition: ResumeComposition,
): ResumeData {
  const { selection } = composition

  return {
    personal: {
      ...profile.personal,
      headline: composition.headline ?? profile.personal.headline,
      links: pickInOrder(profile.personal.links, selection.links),
    },
    summary: composition.summary ?? profile.summary,
    styleSettings: composition.styleSettings,
    sectionOrder: composition.sectionOrder,
    sectionTitles: composition.sectionTitles,
    hiddenSections: composition.hiddenSections,
    workExperience: pickInOrder<ResumeEntry>(profile.workExperience, selection.workExperience),
    selectedProjects: pickInOrder<ResumeEntry>(
      profile.selectedProjects,
      selection.selectedProjects,
    ),
    achievements: pickInOrder<ResumeEntry>(profile.achievements, selection.achievements),
    skillGroups: pickInOrder<ResumeSkillGroup>(profile.skillGroups, selection.skillGroups),
    tools: profile.tools,
    education: profile.education,
  }
}

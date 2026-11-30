import { formatEntryHeading } from '../../lib/documents'
import type { ProfileData, ResumeEntry } from '../../lib/documents'
import { stripRichText } from '../../lib/richTextMarkup'
import type { ProfileSectionKey } from './profileUi'

/** Profile sections whose content can be copied from another profile. */
export type ImportableSection = Exclude<ProfileSectionKey, 'cvs'>

export type ImportItem = {
  id: string
  label: string
  meta?: string
  /** Already present in the current profile; nothing to import. */
  exists: boolean
}

export const importSectionNames: Record<ImportableSection, string> = {
  about: 'summary',
  experience: 'work experience',
  projects: 'projects',
  achievements: 'achievements',
  skills: 'skills',
  tools: 'tools',
  education: 'education',
  links: 'links',
}

const key = (value: string) => value.trim().toLowerCase()

const entryLists = {
  experience: 'workExperience',
  projects: 'selectedProjects',
  achievements: 'achievements',
} as const

function entryMeta(entry: ResumeEntry) {
  const firstLine = stripRichText(entry.description).split('\n').find(Boolean) ?? ''
  return [entry.date, firstLine.slice(0, 80)].filter(Boolean).join(' · ')
}

/** What the source profile offers for a section, marking what already exists. */
export function getImportItems(
  section: ImportableSection,
  source: ProfileData,
  target: ProfileData,
): ImportItem[] {
  switch (section) {
    case 'about':
      return source.summary.trim()
        ? [
            {
              id: 'summary',
              label: 'Summary (replaces the current one)',
              meta: stripRichText(source.summary).slice(0, 140),
              exists: key(source.summary) === key(target.summary),
            },
          ]
        : []
    case 'education': {
      const { degree, institution, date } = source.education
      if (!degree && !institution) {
        return []
      }
      return [
        {
          id: 'education',
          label: [degree, institution].filter(Boolean).join(', '),
          meta: [date, 'replaces the current education'].filter(Boolean).join(' · '),
          exists:
            key(degree) === key(target.education.degree) &&
            key(institution) === key(target.education.institution),
        },
      ]
    }
    case 'experience':
    case 'projects':
    case 'achievements': {
      const list = entryLists[section]
      const existing = new Set(target[list].map((entry) => key(formatEntryHeading(entry))))
      return source[list].map((entry) => ({
        id: entry.id,
        label: formatEntryHeading(entry) || 'Untitled',
        meta: entryMeta(entry),
        exists: existing.has(key(formatEntryHeading(entry))),
      }))
    }
    case 'skills': {
      const targetGroups = new Map(target.skillGroups.map((group) => [key(group.label), group]))
      return source.skillGroups.map((group) => {
        const match = targetGroups.get(key(group.label))
        const have = new Set(match?.items.map(key) ?? [])
        const newItems = group.items.filter((item) => !have.has(key(item)))
        return {
          id: group.id,
          label: group.label || 'Untitled category',
          meta: match
            ? newItems.length > 0
              ? `Adds ${newItems.length} to your "${match.label}": ${newItems.join(', ')}`
              : 'All skills already in your profile'
            : group.items.join(', '),
          exists: Boolean(match) && newItems.length === 0,
        }
      })
    }
    case 'tools': {
      const have = new Set(target.tools.map(key))
      return source.tools.map((tool) => ({ id: tool, label: tool, exists: have.has(key(tool)) }))
    }
    case 'links': {
      const have = new Set(target.personal.links.map((link) => key(link.url || link.label)))
      return source.personal.links.map((link) => ({
        id: link.id,
        label: link.label || link.url,
        meta: link.url,
        exists: have.has(key(link.url || link.label)),
      }))
    }
  }
}

const newId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`

/** The change to the current profile that imports the chosen items. */
export function buildImportPatch(
  section: ImportableSection,
  source: ProfileData,
  target: ProfileData,
  selectedIds: Set<string>,
): Partial<ProfileData> {
  switch (section) {
    case 'about':
      return selectedIds.has('summary') ? { summary: source.summary } : {}
    case 'education':
      return selectedIds.has('education') ? { education: { ...source.education } } : {}
    case 'experience':
    case 'projects':
    case 'achievements': {
      const list = entryLists[section]
      const prefix = section === 'experience' ? 'work' : section === 'projects' ? 'project' : 'achievement'
      const copies = source[list]
        .filter((entry) => selectedIds.has(entry.id))
        .map((entry) => ({ ...entry, id: newId(prefix) }))
      return { [list]: [...target[list], ...copies] }
    }
    case 'skills': {
      const groups = target.skillGroups.map((group) => ({ ...group, items: [...group.items] }))
      for (const sourceGroup of source.skillGroups) {
        if (!selectedIds.has(sourceGroup.id)) {
          continue
        }
        const match = groups.find((group) => key(group.label) === key(sourceGroup.label))
        if (match) {
          // Same category name: merge the skills instead of duplicating it.
          const have = new Set(match.items.map(key))
          match.items.push(...sourceGroup.items.filter((item) => !have.has(key(item))))
        } else {
          groups.push({ ...sourceGroup, id: newId('skills'), items: [...sourceGroup.items] })
        }
      }
      return { skillGroups: groups }
    }
    case 'tools': {
      const have = new Set(target.tools.map(key))
      return {
        tools: [...target.tools, ...source.tools.filter((tool) => selectedIds.has(tool) && !have.has(key(tool)))],
      }
    }
    case 'links': {
      const copies = source.personal.links
        .filter((link) => selectedIds.has(link.id))
        .map((link) => ({ ...link, id: newId('link') }))
      return { personal: { ...target.personal, links: [...target.personal.links, ...copies] } }
    }
  }
}

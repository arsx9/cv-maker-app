import type { ProfileData } from '../../lib/documents'

export function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')
}

export type ProfileSectionKey =
  | 'about'
  | 'experience'
  | 'projects'
  | 'achievements'
  | 'skills'
  | 'tools'
  | 'education'
  | 'links'
  | 'cvs'

export type CompletenessCheck = {
  label: string
  done: boolean
  section: ProfileSectionKey
}

export function getProfileCompleteness(data: ProfileData): {
  percent: number
  checks: CompletenessCheck[]
} {
  const checks: CompletenessCheck[] = [
    { label: 'Name & headline', done: Boolean(data.personal.fullName && data.personal.headline), section: 'about' },
    { label: 'Contact email', done: Boolean(data.personal.email), section: 'about' },
    { label: 'Summary', done: Boolean(data.summary.trim()), section: 'about' },
    { label: 'Work experience', done: data.workExperience.length > 0, section: 'experience' },
    { label: 'Skills', done: data.skillGroups.some((group) => group.items.length > 0), section: 'skills' },
    { label: 'Education', done: Boolean(data.education.degree || data.education.institution), section: 'education' },
    { label: 'A link (LinkedIn, GitHub…)', done: data.personal.links.length > 0, section: 'links' },
  ]

  return {
    percent: Math.round((checks.filter((check) => check.done).length / checks.length) * 100),
    checks,
  }
}

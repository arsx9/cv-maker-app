import { useEffect, useState, type CSSProperties } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../lib/api'
import type {
  ProfileData,
  ProfileListItem,
  ProfileRecord,
  ResumeListItem,
} from '../../lib/documents'
import { ImportFromProfileDialog } from './ImportFromProfileDialog'
import { importSectionNames, type ImportableSection } from './profileImport'
import { TrashIcon } from '../shared/icons'
import { saveStateLabel, useAutosave } from '../shared/useAutosave'
import {
  EducationSection,
  EntrySection,
  LinksSection,
  SectionIntro,
  SkillsSection,
  SummarySection,
  ToolsSection,
} from './profileSections'
import { PageHeader } from '../shared/PageHeader'
import {
  getInitials,
  getProfileCompleteness,
  type ProfileSectionKey,
} from './profileUi'
import { useTemplateInfo } from '../../lib/templateInfo'
import { confirmDialog, toast } from '../shared/feedback'

function BasicsForm({
  profile,
  onCancel,
  onSave,
}: {
  profile: ProfileRecord
  onCancel: () => void
  onSave: (profile: ProfileRecord) => void
}) {
  const [draft, setDraft] = useState(profile)
  const personal = draft.data.personal

  function setPersonal(field: 'fullName' | 'headline' | 'location' | 'phone' | 'email', value: string) {
    setDraft({ ...draft, data: { ...draft.data, personal: { ...personal, [field]: value } } })
  }

  const fields: Array<{ key: 'fullName' | 'headline' | 'location' | 'phone' | 'email'; label: string; full?: boolean }> = [
    { key: 'fullName', label: 'Full name' },
    { key: 'headline', label: 'Headline', full: true },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'location', label: 'Location', full: true },
  ]

  return (
    <div className="profile-basics-form">
      <div className="form-grid two-col">
        <label className="field-block">
          <span>Profile name (only for your library)</span>
          <input
            className="form-control"
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
          />
        </label>
        {fields.map((field) => (
          <label className={`field-block${field.full ? ' field-block-full' : ''}`} key={field.key}>
            <span>{field.label}</span>
            <input
              className="form-control"
              value={personal[field.key]}
              onChange={(event) => setPersonal(field.key, event.target.value)}
            />
          </label>
        ))}
      </div>
      <div className="profile-form-actions">
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onCancel}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => onSave({ ...draft, name: draft.name.trim() || personal.fullName || 'Profile' })}
        >
          Done
        </button>
      </div>
    </div>
  )
}

export function ProfileEditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [profile, setProfile] = useState<ProfileRecord | null>(null)
  const [resumes, setResumes] = useState<ResumeListItem[]>([])
  const [section, setSection] = useState<ProfileSectionKey>('about')
  const [isEditingBasics, setIsEditingBasics] = useState(false)
  const [newCvTemplate, setNewCvTemplate] = useState('ats')
  const { templates, getTemplateName } = useTemplateInfo()
  const [isCreatingCv, setIsCreatingCv] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [otherProfiles, setOtherProfiles] = useState<ProfileListItem[]>([])
  const [importSection, setImportSection] = useState<ImportableSection | null>(null)
  const { saveState, queue } = useAutosave<ProfileRecord>(
    (next) => api.updateProfile(next.id, { name: next.name, data: next.data }),
    setError,
  )

  useEffect(() => {
    if (!id) {
      return
    }

    const profileId = id
    let ignore = false

    async function load() {
      try {
        const [nextProfile, allResumes, allProfiles] = await Promise.all([
          api.getProfile(profileId),
          api.getResumes(),
          api.getProfiles(),
        ])

        if (!ignore) {
          setProfile(nextProfile)
          setResumes(allResumes.filter((resume) => resume.profileId === profileId))
          setOtherProfiles(allProfiles.filter((item) => item.id !== profileId))
        }
      } catch (loadError) {
        if (!ignore) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load profile.')
        }
      } finally {
        if (!ignore) {
          setIsLoading(false)
        }
      }
    }

    void load()

    return () => {
      ignore = true
    }
  }, [id])

  if (isLoading) {
    return <div className="empty-card">Loading profile…</div>
  }

  if (!profile) {
    return <div className="alert alert-danger">{error ?? 'Profile not found.'}</div>
  }

  const current = profile
  const { data } = current
  const { personal } = data
  const completeness = getProfileCompleteness(data)

  function commit(next: ProfileRecord) {
    setProfile(next)
    setError(null)
    queue(next)
  }

  function updateData(patch: Partial<ProfileData>) {
    commit({ ...current, data: { ...current.data, ...patch } })
  }

  async function handleCreateCv() {
    try {
      setIsCreatingCv(true)
      const resume = await api.createResume({ profileId: current.id, templateKey: newCvTemplate })
      navigate(`/resumes/${resume.id}/edit`)
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Failed to create CV.')
      setIsCreatingCv(false)
    }
  }

  async function handleDelete() {
    const confirmed = await confirmDialog({
      title: `Delete "${current.name}"?`,
      message:
        resumes.length > 0
          ? `The profile is removed permanently. Its ${resumes.length} CV${resumes.length === 1 ? '' : 's'} keep their current content as standalone CVs.`
          : "The profile is removed permanently. This can't be undone.",
      confirmLabel: 'Delete profile',
      tone: 'danger',
    })
    if (!confirmed) {
      return
    }

    try {
      await api.deleteProfile(current.id)
      toast.success(`Profile "${current.name}" deleted.`)
      navigate('/profiles')
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Failed to delete profile.')
    }
  }

  const navItems: Array<{ key: ProfileSectionKey; label: string; count?: number; done: boolean }> = [
    { key: 'about', label: 'Summary', done: Boolean(data.summary.trim()) },
    { key: 'experience', label: 'Experience', count: data.workExperience.length, done: data.workExperience.length > 0 },
    { key: 'projects', label: 'Projects', count: data.selectedProjects.length, done: data.selectedProjects.length > 0 },
    { key: 'skills', label: 'Skills', count: data.skillGroups.length, done: data.skillGroups.length > 0 },
    { key: 'education', label: 'Education', done: Boolean(data.education.degree || data.education.institution) },
    { key: 'links', label: 'Links', count: personal.links.length, done: personal.links.length > 0 },
    { key: 'achievements', label: 'Achievements', count: data.achievements.length, done: data.achievements.length > 0 },
    { key: 'tools', label: 'Tools', count: data.tools.length, done: data.tools.length > 0 },
  ]

  const contactParts = [personal.location, personal.email, personal.phone].filter(Boolean)
  const nextStep = completeness.checks.find((check) => !check.done)

  return (
    <section className="page-panel profile-page">
      <PageHeader
        backTo="/profiles"
        backLabel="Back to profiles"
        eyebrow={<Link to="/profiles">Profiles</Link>}
        title={current.name}
        actions={
          <>
            <span className={`save-pill save-pill-${saveState}`} role="status">
              {saveStateLabel(saveState)}
            </span>
            <button
              type="button"
              className="profile-icon-btn profile-icon-btn-danger"
              title="Delete profile"
              aria-label="Delete profile"
              onClick={() => void handleDelete()}
            >
              <TrashIcon />
            </button>
          </>
        }
      />

      {error ? <div className="alert alert-danger">{error}</div> : null}

      <header className="profile-hero">
        {isEditingBasics ? (
          <BasicsForm
            profile={current}
            onCancel={() => setIsEditingBasics(false)}
            onSave={(next) => {
              commit(next)
              setIsEditingBasics(false)
            }}
          />
        ) : (
          <>
            <span className="profile-avatar profile-avatar-xl" aria-hidden="true">
              {getInitials(personal.fullName || current.name)}
            </span>
            <div className="profile-hero-main">
              <h2>{personal.fullName || current.name}</h2>
              <p className="profile-hero-headline">
                {personal.headline || <span className="profile-muted">Add a headline</span>}
              </p>
              <p className="profile-hero-contact">
                {contactParts.length > 0 ? contactParts.join('  ·  ') : 'No contact details yet'}
              </p>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => setIsEditingBasics(true)}
              >
                Edit details
              </button>
            </div>
            <div className="profile-hero-progress">
              <div className="profile-progress-ring" style={{ '--progress': completeness.percent } as CSSProperties}>
                <span>{completeness.percent}%</span>
              </div>
              <div>
                <strong>Profile strength</strong>
                <p>
                  {nextStep ? (
                    <>
                      Next:{' '}
                      <button type="button" className="profile-link-btn" onClick={() => setSection(nextStep.section)}>
                        {nextStep.label}
                      </button>
                    </>
                  ) : (
                    'Looking complete. Build a CV!'
                  )}
                </p>
              </div>
            </div>
          </>
        )}
      </header>

      <div className="profile-body">
        <nav className="profile-nav" aria-label="Profile sections">
          {navItems.map((item) => (
            <button
              type="button"
              key={item.key}
              className={`profile-nav-item${section === item.key ? ' profile-nav-item-active' : ''}`}
              onClick={() => setSection(item.key)}
            >
              <span className={`profile-nav-dot${item.done ? ' profile-nav-dot-done' : ''}`} aria-hidden="true" />
              <span className="profile-nav-label">{item.label}</span>
              {item.count !== undefined ? <span className="profile-nav-count">{item.count}</span> : null}
            </button>
          ))}
          <div className="profile-nav-divider" />
          <button
            type="button"
            className={`profile-nav-item profile-nav-item-cv${section === 'cvs' ? ' profile-nav-item-active' : ''}`}
            onClick={() => setSection('cvs')}
          >
            <span className="profile-nav-label">CVs from this profile</span>
            <span className="profile-nav-count">{resumes.length}</span>
          </button>
        </nav>

        <div className="profile-content" key={section}>
          {section !== 'cvs' ? (
            <div className="profile-import-row">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                disabled={otherProfiles.length === 0}
                title={
                  otherProfiles.length === 0
                    ? 'Create another profile first'
                    : `Copy ${importSectionNames[section]} from another profile`
                }
                onClick={() => setImportSection(section)}
              >
                ⇣ Import from another profile
              </button>
            </div>
          ) : null}
          {section === 'about' ? (
            <SummarySection summary={data.summary} onChange={(summary) => updateData({ summary })} />
          ) : null}
          {section === 'experience' ? (
            <EntrySection
              kind="experience"
              entries={data.workExperience}
              onChange={(workExperience) => updateData({ workExperience })}
            />
          ) : null}
          {section === 'projects' ? (
            <EntrySection
              kind="projects"
              entries={data.selectedProjects}
              onChange={(selectedProjects) => updateData({ selectedProjects })}
            />
          ) : null}
          {section === 'achievements' ? (
            <EntrySection
              kind="achievements"
              entries={data.achievements}
              onChange={(achievements) => updateData({ achievements })}
            />
          ) : null}
          {section === 'skills' ? (
            <SkillsSection groups={data.skillGroups} onChange={(skillGroups) => updateData({ skillGroups })} />
          ) : null}
          {section === 'tools' ? (
            <ToolsSection tools={data.tools} onChange={(tools) => updateData({ tools })} />
          ) : null}
          {section === 'education' ? (
            <EducationSection education={data.education} onChange={(education) => updateData({ education })} />
          ) : null}
          {section === 'links' ? (
            <LinksSection
              links={personal.links}
              onChange={(links) => updateData({ personal: { ...personal, links } })}
            />
          ) : null}
          {section === 'cvs' ? (
            <>
              <SectionIntro
                title="CVs from this profile"
                description="A new CV starts with everything here. In the CV you untick what to leave out and reorder the rest."
              />
              <div className="profile-item-card profile-item-card-plain profile-create-cv">
                <select
                  className="form-select"
                  value={newCvTemplate}
                  aria-label="Template for the new CV"
                  onChange={(event) => setNewCvTemplate(event.target.value)}
                >
                  {templates.map((template) => (
                    <option key={template.key} value={template.key}>
                      {template.name} template
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={isCreatingCv || saveState === 'saving'}
                  onClick={() => void handleCreateCv()}
                >
                  {isCreatingCv ? 'Creating…' : '+ Create CV'}
                </button>
              </div>
              {resumes.length > 0 ? (
                <div className="profile-item-list">
                  {resumes.map((resume) => (
                    <Link to={`/resumes/${resume.id}/edit`} className="profile-item-card profile-cv-link" key={resume.id}>
                      <div className="profile-item-view">
                        <div className="profile-entry-head">
                          <strong>{resume.title}</strong>
                          <span className="profile-entry-date">
                            Updated {new Date(resume.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="profile-entry-subtitle">
                          {getTemplateName(resume.templateKey)} template
                        </p>
                      </div>
                      <span className="profile-card-arrow" aria-hidden="true">
                        →
                      </span>
                    </Link>
                  ))}
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      {importSection ? (
        <ImportFromProfileDialog
          section={importSection}
          target={data}
          profiles={otherProfiles}
          onClose={() => setImportSection(null)}
          onImport={(patch, count) => {
            updateData(patch)
            toast.success(
              `Imported ${count} ${count === 1 ? 'item' : 'items'} into ${importSectionNames[importSection]}.`,
            )
            setImportSection(null)
          }}
        />
      ) : null}
    </section>
  )
}

import { useEffect, useState, type ReactNode } from 'react'
import { arrayMove } from '@dnd-kit/sortable'
import { Link, useNavigate } from 'react-router-dom'
import { api, getResumePdfUrl } from '../../lib/api'
import type {
  ProfileData,
  ProfileRecord,
  ResumeComposition,
  ResumeRecord,
  ResumeSelectableSection,
} from '../../lib/documents'
import { formatEntryHeading } from '../../lib/documents'
import { resolveResumeData } from '../../lib/profiles'
import { RichTextBlock } from '../../lib/richText'
import { describeDescription } from '../../lib/richTextMarkup'
import { getResumeTemplate } from '../../templates/registry'
import { CvEditorShell, CvPanel } from '../shared/CvEditorShell'
import { DocumentStyleEditor } from '../shared/DocumentStyleEditor'
import { RichTextEditor } from '../shared/RichTextEditor'
import { SectionLayoutEditor, TemplatePicker } from '../shared/resumeEditors'
import { TagInputEditor } from '../shared/TagInputEditor'
import { useAutosave } from '../shared/useAutosave'
import { useTemplateInfo } from '../../lib/templateInfo'
import { confirmDialog, toast } from '../shared/feedback'

type ComposerDraft = Pick<ResumeRecord, 'id' | 'title' | 'tags' | 'templateKey'> & {
  composition: ResumeComposition
}

type PickerItem = { id: string; title: string; meta?: string }

const TYPING_DELAY = 700

function getPickerItems(profile: ProfileData, section: ResumeSelectableSection): PickerItem[] {
  switch (section) {
    case 'workExperience':
    case 'selectedProjects':
    case 'achievements':
      return profile[section].map((entry) => ({
        id: entry.id,
        title: formatEntryHeading(entry) || 'Untitled',
        meta: [entry.date, describeDescription(entry.description)]
          .filter(Boolean)
          .join(' · '),
      }))
    case 'skillGroups':
      return profile.skillGroups.map((group) => ({
        id: group.id,
        title: group.label || 'Untitled category',
        meta: group.items.slice(0, 4).join(', ') + (group.items.length > 4 ? '…' : ''),
      }))
    case 'links':
      return profile.personal.links.map((link) => ({
        id: link.id,
        title: link.label || link.url || 'Untitled link',
        meta: link.url,
      }))
  }
}

/**
 * Included items first, in the CV's order, each with a checkbox and up/down;
 * then everything in the profile this CV leaves out, ready to tick back in.
 */
function ItemPicker({
  items,
  selectedIds,
  emptyMessage,
  onChange,
}: {
  items: PickerItem[]
  selectedIds: string[]
  emptyMessage: string
  onChange: (selectedIds: string[]) => void
}) {
  const byId = new Map(items.map((item) => [item.id, item]))
  const included = selectedIds.flatMap((id) => {
    const item = byId.get(id)
    return item ? [item] : []
  })
  const includedIds = included.map((item) => item.id)
  const excluded = items.filter((item) => !includedIds.includes(item.id))

  if (items.length === 0) {
    return <p className="editor-copy">{emptyMessage}</p>
  }

  return (
    <div className="item-picker">
      {included.map((item, index) => (
        <div className="picker-row" key={item.id}>
          <label className="picker-check">
            <input
              type="checkbox"
              checked
              onChange={() => onChange(includedIds.filter((id) => id !== item.id))}
            />
            <span>
              <strong>{item.title}</strong>
              {item.meta ? <small>{item.meta}</small> : null}
            </span>
          </label>
          <div className="profile-card-actions picker-actions">
            <button
              type="button"
              className="profile-icon-btn"
              title="Move up"
              aria-label={`Move ${item.title} up`}
              disabled={index === 0}
              onClick={() => onChange(arrayMove(includedIds, index, index - 1))}
            >
              ↑
            </button>
            <button
              type="button"
              className="profile-icon-btn"
              title="Move down"
              aria-label={`Move ${item.title} down`}
              disabled={index === included.length - 1}
              onClick={() => onChange(arrayMove(includedIds, index, index + 1))}
            >
              ↓
            </button>
          </div>
        </div>
      ))}

      {excluded.length > 0 ? (
        <>
          <p className="picker-divider">Not on this CV</p>
          {excluded.map((item) => (
            <div className="picker-row picker-row-excluded" key={item.id}>
              <label className="picker-check">
                <input
                  type="checkbox"
                  checked={false}
                  onChange={() => onChange([...includedIds, item.id])}
                />
                <span>
                  <strong>{item.title}</strong>
                  {item.meta ? <small>{item.meta}</small> : null}
                </span>
              </label>
            </div>
          ))}
        </>
      ) : null}
    </div>
  )
}

const pickerSections: Array<{
  section: ResumeSelectableSection
  title: string
  emptyMessage: string
}> = [
  { section: 'workExperience', title: 'Experience', emptyMessage: 'No jobs in the profile yet.' },
  { section: 'selectedProjects', title: 'Projects', emptyMessage: 'No projects in the profile yet.' },
  { section: 'skillGroups', title: 'Skill categories', emptyMessage: 'No skills in the profile yet.' },
  { section: 'links', title: 'Header links', emptyMessage: 'No links in the profile yet.' },
  { section: 'achievements', title: 'Achievements', emptyMessage: 'No achievements in the profile yet.' },
]

const tabs = [
  { key: 'content', label: 'Content' },
  { key: 'text', label: 'Headline & summary' },
  { key: 'layout', label: 'Sections' },
  { key: 'design', label: 'Design' },
]

export function ResumeComposer({ resume }: { resume: ResumeRecord }) {
  const navigate = useNavigate()
  const [profile, setProfile] = useState<ProfileRecord | null>(null)
  const [draft, setDraft] = useState<ComposerDraft>(() => ({
    id: resume.id,
    title: resume.title,
    tags: resume.tags,
    templateKey: resume.templateKey,
    // Only rendered for linked CVs, which always carry a composition.
    composition: resume.composition!,
  }))
  const [tab, setTab] = useState('content')
  const { getTemplateName } = useTemplateInfo()
  const [isLoading, setIsLoading] = useState(true)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { saveState, queue } = useAutosave<ComposerDraft>(
    (next) =>
      api.updateResume(next.id, {
        title: next.title.trim() || 'Untitled CV',
        tags: next.tags,
        templateKey: next.templateKey,
        composition: next.composition,
      }),
    setError,
  )

  const profileId = resume.profileId

  useEffect(() => {
    if (!profileId) {
      return
    }

    const id = profileId
    let ignore = false

    async function load() {
      try {
        const nextProfile = await api.getProfile(id)
        if (!ignore) {
          setProfile(nextProfile)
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
  }, [profileId])

  function update(patch: Partial<ComposerDraft>, delay = 0) {
    const next = { ...draft, ...patch }
    setDraft(next)
    setError(null)
    queue(next, delay)
  }

  function updateComposition(patch: Partial<ResumeComposition>, delay = 0) {
    update({ composition: { ...draft.composition, ...patch } }, delay)
  }

  function changeTemplate(templateKey: string) {
    const template = getResumeTemplate(templateKey)
    update({
      templateKey: template.key,
      composition: {
        ...draft.composition,
        styleSettings: {
          ...structuredClone(template.recommendedStyle),
          pageSize: draft.composition.styleSettings.pageSize,
        },
      },
    })
  }

  async function handleDuplicate() {
    try {
      setIsBusy(true)
      const duplicate = await api.duplicateResume(draft.id)
      navigate(`/resumes/${duplicate.id}/edit`)
    } catch (duplicateError) {
      setError(duplicateError instanceof Error ? duplicateError.message : 'Failed to duplicate CV.')
      setIsBusy(false)
    }
  }

  async function handleDelete() {
    const confirmed = await confirmDialog({
      title: 'Delete this CV?',
      message: `"${draft.title}" will be removed permanently. The profile it was built from is not affected.`,
      confirmLabel: 'Delete CV',
      tone: 'danger',
    })
    if (!confirmed) {
      return
    }

    try {
      setIsBusy(true)
      await api.deleteResume(draft.id)
      toast.success('CV deleted.')
      navigate('/resumes')
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Failed to delete CV.')
      setIsBusy(false)
    }
  }

  if (isLoading) {
    return <div className="empty-card">Loading CV…</div>
  }

  if (!profile) {
    return <div className="alert alert-danger">{error ?? 'Profile not found.'}</div>
  }

  const { composition } = draft
  const template = getResumeTemplate(draft.templateKey)
  const templateName = getTemplateName(template.key)
  const TemplatePreview = template.Preview
  const resolved = resolveResumeData(profile.data, composition)

  return (
    <CvEditorShell
      backTo="/resumes"
      backLabel="All CVs"
      eyebrow={
        <>
          Built from profile <Link to={`/profiles/${profile.id}/edit`}>{profile.name}</Link>
        </>
      }
      title={draft.title}
      onTitleChange={(title) => update({ title }, TYPING_DELAY)}
      meta={`${templateName} template · ${resolved.workExperience.length} jobs and ${resolved.selectedProjects.length} projects included`}
      saveState={saveState}
      pdfUrl={getResumePdfUrl(draft.id)}
      isBusy={isBusy}
      onDuplicate={() => void handleDuplicate()}
      onDelete={() => void handleDelete()}
      error={error}
      tabs={tabs}
      activeTab={tab}
      onTabChange={setTab}
      previewTitle={`${templateName} template`}
      preview={<TemplatePreview resume={resolved} includeStyles />}
    >
      {tab === 'content' ? (
        <>
          <p className="cv-tab-intro">
            Tick what this CV shows and use the arrows to set the order. To change the wording,{' '}
            <Link to={`/profiles/${profile.id}/edit`}>edit the profile</Link>.
          </p>
          {pickerSections.map(({ section, title, emptyMessage }) => {
            const items = getPickerItems(profile.data, section)
            const included = composition.selection[section].filter((id) =>
              items.some((item) => item.id === id),
            ).length

            return (
              <CvPanel
                key={section}
                title={title}
                aside={
                  items.length > 0 ? (
                    <span className="profile-nav-count">
                      {included} of {items.length}
                    </span>
                  ) : null
                }
              >
                <ItemPicker
                  items={items}
                  selectedIds={composition.selection[section]}
                  emptyMessage={emptyMessage}
                  onChange={(ids) =>
                    updateComposition({ selection: { ...composition.selection, [section]: ids } })
                  }
                />
              </CvPanel>
            )
          })}
        </>
      ) : null}

      {tab === 'text' ? (
        <>
          <OverridePanel
            title="Headline"
            description="Shown under your name."
            profileValue={profile.data.personal.headline}
            value={composition.headline}
            onChange={(headline, delay) => updateComposition({ headline }, delay)}
            renderEditor={(value, onChange) => (
              <input
                className="form-control"
                value={value}
                onChange={(event) => onChange(event.target.value)}
              />
            )}
            renderView={(value) => <p className="cv-override-view">{value || 'No headline in the profile.'}</p>}
          />
          <OverridePanel
            title="Summary"
            description="Tailor it to the role, or keep the profile's summary."
            profileValue={profile.data.summary}
            value={composition.summary}
            onChange={(summary, delay) => updateComposition({ summary }, delay)}
            renderEditor={(value, onChange) => (
              <RichTextEditor mode="block" minHeight={160} value={value} onChange={onChange} />
            )}
            renderView={(value) =>
              value ? (
                <RichTextBlock className="cv-override-view profile-summary-text" text={value} />
              ) : (
                <p className="cv-override-view">No summary in the profile.</p>
              )
            }
          />
          <CvPanel title="Library tags" description="Only for finding this CV in your list; not printed.">
            <TagInputEditor
              label="Tags"
              placeholder="e.g. Laravel roles, Remote"
              tags={draft.tags}
              onChange={(tags) => update({ tags })}
            />
          </CvPanel>
        </>
      ) : null}

      {tab === 'layout' ? (
        <CvPanel title="Sections & order">
          <SectionLayoutEditor
            showHeadingFields
            value={composition}
            onChange={(layout) => updateComposition(layout, TYPING_DELAY)}
          />
        </CvPanel>
      ) : null}

      {tab === 'design' ? (
        <>
          <TemplatePicker value={template.key} onChange={changeTemplate} />
          <DocumentStyleEditor
            title="Styling"
            value={composition.styleSettings}
            onChange={(styleSettings) => updateComposition({ styleSettings }, TYPING_DELAY)}
          />
        </>
      ) : null}
    </CvEditorShell>
  )
}

/** A per-CV value that falls back to the profile's value until customised. */
function OverridePanel({
  title,
  description,
  profileValue,
  value,
  onChange,
  renderEditor,
  renderView,
}: {
  title: string
  description: string
  profileValue: string
  value: string | null
  onChange: (value: string | null, delay: number) => void
  renderEditor: (value: string, onChange: (value: string) => void) => ReactNode
  renderView: (value: string) => ReactNode
}) {
  const isCustom = value !== null

  return (
    <CvPanel
      title={title}
      description={description}
      aside={
        <div className="cv-segmented" role="radiogroup" aria-label={`${title} source`}>
          <button
            type="button"
            role="radio"
            aria-checked={!isCustom}
            className={!isCustom ? 'is-active' : ''}
            onClick={() => onChange(null, 0)}
          >
            From profile
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={isCustom}
            className={isCustom ? 'is-active' : ''}
            onClick={() => {
              if (!isCustom) {
                onChange(profileValue, 0)
              }
            }}
          >
            Custom
          </button>
        </div>
      }
    >
      {isCustom
        ? renderEditor(value, (next) => onChange(next, TYPING_DELAY))
        : renderView(profileValue)}
    </CvPanel>
  )
}

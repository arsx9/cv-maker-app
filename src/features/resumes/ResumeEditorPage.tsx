import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, getResumePdfUrl } from '../../lib/api'
import { normalizeResumeData } from '../../lib/defaults'
import type { ResumeData, ResumeRecord, ResumeSectionId } from '../../lib/documents'
import { getResumeTemplate } from '../../templates/registry'
import { CollapsibleEditorSection } from '../shared/CollapsibleEditorSection'
import { CvEditorShell, CvPanel } from '../shared/CvEditorShell'
import { DocumentStyleEditor } from '../shared/DocumentStyleEditor'
import { RichTextEditor } from '../shared/RichTextEditor'
import {
  EntrySectionEditor,
  type EntrySectionKey,
  LinksEditor,
  SectionHeadingField,
  SectionLayoutEditor,
  SkillGroupsEditor,
  TemplatePicker,
} from '../shared/resumeEditors'
import { TagInputEditor } from '../shared/TagInputEditor'
import { useAutosave } from '../shared/useAutosave'
import { ResumeComposer } from './ResumeComposer'
import { useTemplateInfo } from '../../lib/templateInfo'
import { confirmDialog, toast } from '../shared/feedback'

const TYPING_DELAY = 800

const tabs = [
  { key: 'details', label: 'Details' },
  { key: 'content', label: 'Content' },
  { key: 'layout', label: 'Sections' },
  { key: 'design', label: 'Design' },
]

type PersonalField = 'fullName' | 'headline' | 'location' | 'phone' | 'email'

const personalFields: Array<{ key: PersonalField; label: string; full?: boolean }> = [
  { key: 'fullName', label: 'Full name' },
  { key: 'email', label: 'Email' },
  { key: 'headline', label: 'Headline', full: true },
  { key: 'phone', label: 'Phone' },
  { key: 'location', label: 'Location' },
]

export function ResumeEditorPage() {
  const { id } = useParams()
  const [resume, setResume] = useState<ResumeRecord | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) {
      return
    }

    const resumeId = id
    let ignore = false

    async function loadResume() {
      try {
        setIsLoading(true)
        const nextResume = await api.getResume(resumeId)
        if (!ignore) {
          setResume({ ...nextResume, tags: nextResume.tags ?? [] })
          setError(null)
        }
      } catch (loadError) {
        if (!ignore) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load CV.')
        }
      } finally {
        if (!ignore) {
          setIsLoading(false)
        }
      }
    }

    void loadResume()

    return () => {
      ignore = true
    }
  }, [id])

  if (isLoading) {
    return <div className="empty-card">Loading CV…</div>
  }

  if (!resume) {
    return <div className="alert alert-danger">{error ?? 'CV not found.'}</div>
  }

  if (resume.profileId && resume.composition) {
    return <ResumeComposer key={resume.id} resume={resume} />
  }

  return <StandaloneResumeEditor key={resume.id} resume={resume} />
}

/** Editor for a CV that holds its own content (not built from a profile). */
function StandaloneResumeEditor({ resume }: { resume: ResumeRecord }) {
  const navigate = useNavigate()
  const [draft, setDraft] = useState<ResumeRecord>(resume)
  const [tab, setTab] = useState('content')
  const [isBusy, setIsBusy] = useState(false)
  const { getTemplateName } = useTemplateInfo()
  const [error, setError] = useState<string | null>(null)
  const { saveState, queue } = useAutosave<ResumeRecord>(
    (next) =>
      api.updateResume(next.id, {
        title: next.title.trim() || 'Untitled CV',
        templateKey: next.templateKey,
        tags: next.tags,
        data: next.data,
      }),
    setError,
  )

  const data = normalizeResumeData(draft.data)
  const template = getResumeTemplate(draft.templateKey)
  const templateName = getTemplateName(template.key)
  const TemplatePreview = template.Preview

  function commit(next: ResumeRecord, delay = 0) {
    setDraft(next)
    setError(null)
    queue(next, delay)
  }

  function updateData(patch: Partial<ResumeData>, delay = 0) {
    commit({ ...draft, data: { ...data, ...patch } }, delay)
  }

  function updatePersonal(field: PersonalField, value: string) {
    updateData({ personal: { ...data.personal, [field]: value } }, TYPING_DELAY)
  }

  function updateSectionTitle(sectionId: ResumeSectionId, title: string) {
    updateData({ sectionTitles: { ...data.sectionTitles, [sectionId]: title } }, TYPING_DELAY)
  }

  function changeTemplate(templateKey: string) {
    const nextTemplate = getResumeTemplate(templateKey)
    commit({
      ...draft,
      templateKey: nextTemplate.key,
      data: {
        ...data,
        styleSettings: {
          ...structuredClone(nextTemplate.recommendedStyle),
          pageSize: data.styleSettings.pageSize,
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
      message: `"${draft.title}" will be removed permanently. This can't be undone.`,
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

  function entryEditor(section: EntrySectionKey, prefix: string, itemLabel: string, prepend: boolean) {
    return (
      <EntrySectionEditor
        panelTitle={data.sectionTitles[section]}
        sectionHeading={data.sectionTitles[section]}
        onSectionHeadingChange={(title) => updateSectionTitle(section, title)}
        entries={data[section]}
        prefix={prefix}
        itemLabel={itemLabel}
        prependNewEntries={prepend}
        showCompany={section === 'workExperience'}
        onChange={(entries) => updateData({ [section]: entries }, TYPING_DELAY)}
      />
    )
  }

  return (
    <CvEditorShell
      backTo="/resumes"
      backLabel="All CVs"
      eyebrow="Standalone CV"
      title={draft.title}
      onTitleChange={(title) => commit({ ...draft, title }, TYPING_DELAY)}
      meta={`${templateName} template · ${data.workExperience.length} jobs and ${data.selectedProjects.length} projects`}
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
      preview={<TemplatePreview resume={data} includeStyles />}
    >
      {tab === 'details' ? (
        <>
          <CvPanel title="Personal details">
            <div className="form-grid two-col">
              {personalFields.map((field) => (
                <label className={`field-block${field.full ? ' field-block-full' : ''}`} key={field.key}>
                  <span>{field.label}</span>
                  <input
                    className="form-control"
                    value={data.personal[field.key]}
                    onChange={(event) => updatePersonal(field.key, event.target.value)}
                  />
                </label>
              ))}
            </div>
          </CvPanel>
          <CvPanel title="Links" description="Printed in the header. The label is the visible text.">
            <LinksEditor
              links={data.personal.links}
              onChange={(links) => updateData({ personal: { ...data.personal, links } }, TYPING_DELAY)}
            />
          </CvPanel>
          <CvPanel title="Library tags" description="Only for finding this CV in your list; not printed.">
            <TagInputEditor
              label="Tags"
              placeholder="e.g. Primary CV, WordPress"
              tags={draft.tags}
              onChange={(tags) => commit({ ...draft, tags })}
            />
          </CvPanel>
        </>
      ) : null}

      {tab === 'content' ? (
        <>
          <CollapsibleEditorSection title={data.sectionTitles.summary}>
            <SectionHeadingField
              value={data.sectionTitles.summary}
              onChange={(title) => updateSectionTitle('summary', title)}
            />
            <RichTextEditor
              mode="block"
              label="Summary"
              minHeight={150}
              value={data.summary}
              onChange={(summary) => updateData({ summary }, TYPING_DELAY)}
            />
          </CollapsibleEditorSection>

          {entryEditor('workExperience', 'work', 'Experience', true)}
          {entryEditor('selectedProjects', 'project', 'Project', true)}
          {entryEditor('achievements', 'achievement', 'Achievement', false)}

          <CollapsibleEditorSection title={data.sectionTitles.skills}>
            <SectionHeadingField
              value={data.sectionTitles.skills}
              onChange={(title) => updateSectionTitle('skills', title)}
            />
            <SkillGroupsEditor
              groups={data.skillGroups}
              onChange={(skillGroups) => updateData({ skillGroups }, TYPING_DELAY)}
            />
          </CollapsibleEditorSection>

          <CollapsibleEditorSection title={data.sectionTitles.tools}>
            <SectionHeadingField
              value={data.sectionTitles.tools}
              onChange={(title) => updateSectionTitle('tools', title)}
            />
            <TagInputEditor label="Tools" tags={data.tools} onChange={(tools) => updateData({ tools })} />
          </CollapsibleEditorSection>

          <CollapsibleEditorSection title={data.sectionTitles.education}>
            <SectionHeadingField
              value={data.sectionTitles.education}
              onChange={(title) => updateSectionTitle('education', title)}
            />
            <div className="form-grid two-col">
              {(['degree', 'date', 'institution'] as const).map((field) => (
                <label
                  className={`field-block${field === 'institution' ? ' field-block-full' : ''}`}
                  key={field}
                >
                  <span>{field === 'date' ? 'Dates' : field[0]!.toUpperCase() + field.slice(1)}</span>
                  <input
                    className="form-control"
                    value={data.education[field]}
                    onChange={(event) =>
                      updateData(
                        { education: { ...data.education, [field]: event.target.value } },
                        TYPING_DELAY,
                      )
                    }
                  />
                </label>
              ))}
            </div>
          </CollapsibleEditorSection>
        </>
      ) : null}

      {tab === 'layout' ? (
        <CvPanel title="Sections & order">
          <SectionLayoutEditor
            value={data}
            onChange={(layout) =>
              updateData({ sectionOrder: layout.sectionOrder, hiddenSections: layout.hiddenSections })
            }
          />
        </CvPanel>
      ) : null}

      {tab === 'design' ? (
        <>
          <TemplatePicker value={template.key} onChange={changeTemplate} />
          <DocumentStyleEditor
            title="Styling"
            value={data.styleSettings}
            onChange={(styleSettings) => updateData({ styleSettings }, TYPING_DELAY)}
          />
        </>
      ) : null}
    </CvEditorShell>
  )
}

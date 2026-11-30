import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import type { TemplateInfo } from '../../lib/documents'
import { setTemplateInfo, useTemplateInfo } from '../../lib/templateInfo'
import { EditIcon } from '../shared/icons'
import { PageHeader } from '../shared/PageHeader'
import { TemplatePreviewFrame } from './TemplatePreviewFrame'

function ExampleDialog({ template, onClose }: { template: TemplateInfo; onClose: () => void }) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="ui-dialog-backdrop" onMouseDown={onClose}>
      <div
        className="ui-dialog template-example-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={`${template.name} example`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="template-example-header">
          <div>
            <h2>{template.name}</h2>
            <p>Example with sample content. Your CVs use your own details.</p>
          </div>
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="template-example-scroll">
          <TemplatePreviewFrame templateKey={template.key} />
        </div>
      </div>
    </div>
  )
}

function TemplateCard({
  template,
  usageCount,
  onViewExample,
}: {
  template: TemplateInfo
  usageCount: number
  onViewExample: () => void
}) {
  const [draft, setDraft] = useState<{ name: string; description: string } | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    if (!draft) {
      return
    }

    if (!draft.name.trim()) {
      setError('Give the template a name.')
      return
    }

    try {
      setIsSaving(true)
      setTemplateInfo(await api.updateTemplate(template.key, draft))
      setDraft(null)
      setError(null)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save the name.')
    } finally {
      setIsSaving(false)
    }
  }

  async function reset() {
    try {
      setIsSaving(true)
      setTemplateInfo(await api.resetTemplate(template.key))
      setDraft(null)
      setError(null)
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : 'Could not reset the name.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <article className="template-card">
      <button
        type="button"
        className="template-card-thumb"
        onClick={onViewExample}
        aria-label={`View ${template.name} example`}
      >
        <TemplatePreviewFrame templateKey={template.key} firstPageOnly />
        <span className="template-card-thumb-hint">View example</span>
      </button>

      <div className="template-card-body">
        {draft ? (
          <div className="stack-gap">
            {error ? <div className="alert alert-danger">{error}</div> : null}
            <label className="field-block">
              <span>Template name</span>
              <input
                className="form-control"
                autoFocus
                maxLength={60}
                value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    void save()
                  }
                }}
              />
            </label>
            <label className="field-block">
              <span>Description</span>
              <textarea
                className="form-control"
                rows={3}
                maxLength={240}
                value={draft.description}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
              />
            </label>
            <p className="editor-copy">Built-in name: {template.defaultName}</p>
            <div className="profile-form-actions">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => {
                  setDraft(null)
                  setError(null)
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={isSaving}
                onClick={() => void save()}
              >
                {isSaving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="template-card-title">
              <h3>{template.name}</h3>
              <button
                type="button"
                className="profile-icon-btn"
                title="Rename template"
                aria-label={`Rename ${template.name}`}
                onClick={() => setDraft({ name: template.name, description: template.description })}
              >
                <EditIcon />
              </button>
            </div>
            <p className="template-card-description">{template.description}</p>
            <div className="template-card-meta">
              <span className="profile-nav-count">
                {usageCount} CV{usageCount === 1 ? '' : 's'}
              </span>
              {template.isCustomised ? (
                <>
                  <span className="template-card-default">Built-in: {template.defaultName}</span>
                  <button
                    type="button"
                    className="profile-link-btn"
                    disabled={isSaving}
                    onClick={() => void reset()}
                  >
                    Reset name
                  </button>
                </>
              ) : null}
            </div>
            {error ? <div className="alert alert-danger">{error}</div> : null}
            <button type="button" className="btn btn-outline-primary btn-sm template-card-view" onClick={onViewExample}>
              View example
            </button>
          </>
        )}
      </div>
    </article>
  )
}

export function TemplateListPage() {
  const { templates } = useTemplateInfo()
  const [usage, setUsage] = useState<Record<string, number>>({})
  const [exampleKey, setExampleKey] = useState<string | null>(null)

  useEffect(() => {
    let ignore = false

    api.getResumes().then(
      (resumes) => {
        if (!ignore) {
          const counts: Record<string, number> = {}
          for (const resume of resumes) {
            counts[resume.templateKey] = (counts[resume.templateKey] ?? 0) + 1
          }
          setUsage(counts)
        }
      },
      () => undefined,
    )

    return () => {
      ignore = true
    }
  }, [])

  const exampleTemplate = templates.find((template) => template.key === exampleKey)

  return (
    <section className="page-panel">
      <PageHeader
        eyebrow="Templates"
        title="Templates"
        description="Name your templates and see how each one looks."
      />

      <div className="template-grid">
        {templates.map((template) => (
          <TemplateCard
            key={template.key}
            template={template}
            usageCount={usage[template.key] ?? 0}
            onViewExample={() => setExampleKey(template.key)}
          />
        ))}
      </div>

      {exampleTemplate ? (
        <ExampleDialog template={exampleTemplate} onClose={() => setExampleKey(null)} />
      ) : null}
    </section>
  )
}

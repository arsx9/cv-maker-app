import { useState, type ReactNode } from 'react'
import { arrayMove } from '@dnd-kit/sortable'
import { formatEntryHeading, splitLegacyRoleCompany } from '../../lib/documents'
import type {
  ResumeEducation,
  ResumeEntry,
  ResumeLink,
  ResumeSkillGroup,
} from '../../lib/documents'
import { RichTextBlock } from '../../lib/richText'
import { EditIcon, TrashIcon } from '../shared/icons'
import { RichTextEditor } from '../shared/RichTextEditor'
import { TagInputEditor } from '../shared/TagInputEditor'
import { confirmDialog } from '../shared/feedback'

/* -------------------------------------------------------------------------- */
/* Building blocks                                                            */
/* -------------------------------------------------------------------------- */

export function SectionIntro({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="profile-section-intro">
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      {action}
    </div>
  )
}

function EmptySection({ message, action }: { message: string; action: ReactNode }) {
  return (
    <div className="profile-section-empty">
      <p>{message}</p>
      {action}
    </div>
  )
}

function FormActions({
  onCancel,
  onDone,
  doneLabel = 'Done',
}: {
  onCancel: () => void
  onDone: () => void
  doneLabel?: string
}) {
  return (
    <div className="profile-form-actions">
      <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onCancel}>
        Cancel
      </button>
      <button type="button" className="btn btn-primary btn-sm" onClick={onDone}>
        {doneLabel}
      </button>
    </div>
  )
}

function CardActions({
  index,
  count,
  onMove,
  onEdit,
  onDelete,
}: {
  index: number
  count: number
  onMove: (from: number, to: number) => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="profile-card-actions">
      <button
        type="button"
        className="profile-icon-btn"
        title="Move up"
        aria-label="Move up"
        disabled={index === 0}
        onClick={() => onMove(index, index - 1)}
      >
        ↑
      </button>
      <button
        type="button"
        className="profile-icon-btn"
        title="Move down"
        aria-label="Move down"
        disabled={index === count - 1}
        onClick={() => onMove(index, index + 1)}
      >
        ↓
      </button>
      <button type="button" className="profile-icon-btn" title="Edit" aria-label="Edit" onClick={onEdit}>
        <EditIcon />
      </button>
      <button
        type="button"
        className="profile-icon-btn profile-icon-btn-danger"
        title="Delete"
        aria-label="Delete"
        onClick={onDelete}
      >
        <TrashIcon />
      </button>
    </div>
  )
}

/**
 * A list of items shown as readable cards. One item is edited at a time in
 * place; "Done" hands the finished item back, which the page saves at once.
 */
function ItemCardList<T extends { id: string }>({
  items,
  onChange,
  createEmpty,
  isBlank,
  addLabel,
  emptyMessage,
  description,
  title,
  addToTop = false,
  confirmDeleteLabel,
  prepareForEdit = (item) => item,
  renderView,
  renderForm,
}: {
  items: T[]
  onChange: (items: T[]) => void
  createEmpty: () => T
  isBlank: (item: T) => boolean
  addLabel: string
  emptyMessage: string
  title: string
  description: string
  addToTop?: boolean
  confirmDeleteLabel: (item: T) => string
  /** Adjusts an item as it opens for editing (e.g. suggest a field split). */
  prepareForEdit?: (item: T) => T
  renderView: (item: T) => ReactNode
  renderForm: (draft: T, setDraft: (next: T) => void) => ReactNode
}) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<T | null>(null)
  const [isNew, setIsNew] = useState(false)

  function startEdit(item: T) {
    setEditingId(item.id)
    setDraft(prepareForEdit(item))
    setIsNew(false)
  }

  function startAdd() {
    const item = createEmpty()
    setEditingId(item.id)
    setDraft(item)
    setIsNew(true)
  }

  function cancel() {
    setEditingId(null)
    setDraft(null)
    setIsNew(false)
  }

  function done() {
    if (!draft) {
      return
    }

    if (isBlank(draft)) {
      if (!isNew) {
        onChange(items.filter((item) => item.id !== draft.id))
      }
      cancel()
      return
    }

    if (isNew) {
      onChange(addToTop ? [draft, ...items] : [...items, draft])
    } else {
      onChange(items.map((item) => (item.id === draft.id ? draft : item)))
    }
    cancel()
  }

  async function remove(item: T) {
    const confirmed = await confirmDialog({
      title: `Delete ${confirmDeleteLabel(item)}?`,
      message: 'It is removed from this profile and from any CV built from it.',
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (confirmed) {
      onChange(items.filter((current) => current.id !== item.id))
    }
  }

  const addButton = (
    <button type="button" className="btn btn-primary btn-sm" onClick={startAdd} disabled={Boolean(editingId)}>
      + {addLabel}
    </button>
  )

  const newForm =
    isNew && draft ? (
      <div className="profile-item-card profile-item-card-editing">
        {renderForm(draft, (next) => setDraft(next))}
        <FormActions onCancel={cancel} onDone={done} doneLabel="Add" />
      </div>
    ) : null

  return (
    <>
      <SectionIntro title={title} description={description} action={items.length > 0 ? addButton : null} />

      {items.length === 0 && !isNew ? (
        <EmptySection message={emptyMessage} action={addButton} />
      ) : (
        <div className="profile-item-list">
          {addToTop ? newForm : null}
          {items.map((item, index) =>
            editingId === item.id && draft && !isNew ? (
              <div className="profile-item-card profile-item-card-editing" key={item.id}>
                {renderForm(draft, (next) => setDraft(next))}
                <FormActions onCancel={cancel} onDone={done} />
              </div>
            ) : (
              <div className="profile-item-card" key={item.id}>
                <div className="profile-item-view">{renderView(item)}</div>
                <CardActions
                  index={index}
                  count={items.length}
                  onMove={(from, to) => onChange(arrayMove(items, from, to))}
                  onEdit={() => startEdit(item)}
                  onDelete={() => void remove(item)}
                />
              </div>
            ),
          )}
          {addToTop ? null : newForm}
        </div>
      )}
    </>
  )
}

/* -------------------------------------------------------------------------- */
/* Experience / projects / achievements                                       */
/* -------------------------------------------------------------------------- */

function EntryView({ entry }: { entry: ResumeEntry }) {
  return (
    <>
      <div className="profile-entry-head">
        <strong>
          {entry.title}
          {entry.company ? <span className="profile-entry-company"> · {entry.company}</span> : null}
        </strong>
        {entry.date ? <span className="profile-entry-date">{entry.date}</span> : null}
      </div>
      {entry.subtitle ? <p className="profile-entry-subtitle">{entry.subtitle}</p> : null}
      {entry.description.trim() ? (
        <RichTextBlock className="profile-entry-body" text={entry.description} />
      ) : null}
    </>
  )
}

type EntryLabels = {
  title: string
  titlePlaceholder: string
  company?: string
  companyPlaceholder?: string
  subtitle: string
  subtitlePlaceholder: string
  date: string
  datePlaceholder: string
}

function EntryForm({
  draft,
  setDraft,
  labels,
}: {
  draft: ResumeEntry
  setDraft: (next: ResumeEntry) => void
  labels: EntryLabels
}) {
  return (
    <div className="form-grid two-col">
      <label className={`field-block${labels.company ? '' : ' field-block-full'}`}>
        <span>{labels.title}</span>
        <input
          className="form-control"
          autoFocus
          value={draft.title}
          placeholder={labels.titlePlaceholder}
          onChange={(event) => setDraft({ ...draft, title: event.target.value })}
        />
      </label>
      {labels.company ? (
        <label className="field-block">
          <span>{labels.company}</span>
          <input
            className="form-control"
            value={draft.company ?? ''}
            placeholder={labels.companyPlaceholder}
            onChange={(event) => setDraft({ ...draft, company: event.target.value })}
          />
        </label>
      ) : null}
      <label className="field-block">
        <span>{labels.subtitle}</span>
        <input
          className="form-control"
          value={draft.subtitle ?? ''}
          placeholder={labels.subtitlePlaceholder}
          onChange={(event) => setDraft({ ...draft, subtitle: event.target.value })}
        />
      </label>
      <label className="field-block">
        <span>{labels.date}</span>
        <input
          className="form-control"
          value={draft.date}
          placeholder={labels.datePlaceholder}
          onChange={(event) => setDraft({ ...draft, date: event.target.value })}
        />
      </label>
      <div className="field-block-full">
        <RichTextEditor
          mode="block"
          label="Description"
          hint="Write paragraphs, or press • List for bullet points. Enter twice on an empty bullet returns to a paragraph."
          placeholder="Describe the role, then list your key achievements…"
          minHeight={140}
          value={draft.description}
          onChange={(description) => setDraft({ ...draft, description })}
        />
      </div>
    </div>
  )
}

const entryCopy = {
  experience: {
    title: 'Work experience',
    description: 'Every job you have had. Newest first; use the arrows to reorder.',
    add: 'Add job',
    empty: 'No jobs yet. Add your current or most recent role first.',
    prefix: 'work',
    labels: {
      title: 'Role',
      titlePlaceholder: 'Senior Software Engineer',
      company: 'Company',
      companyPlaceholder: 'PowerMatch',
      subtitle: 'Context / tech stack',
      subtitlePlaceholder: 'Recruitment platform · Laravel, Vue 3',
      date: 'Dates',
      datePlaceholder: 'Aug 2026 – Present',
    },
  },
  projects: {
    title: 'Projects',
    description: 'Products and side projects worth showing. Pick the relevant ones per CV.',
    add: 'Add project',
    empty: 'No projects yet. Add things you built that you are proud of.',
    prefix: 'project',
    labels: {
      title: 'Project name',
      titlePlaceholder: 'Staffora – Multi-company HRM SaaS',
      subtitle: 'Your role / tech stack',
      subtitlePlaceholder: 'Full-stack developer · Laravel, Inertia.js',
      date: 'Dates or website',
      datePlaceholder: 'mystaffora.com',
    },
  },
  achievements: {
    title: 'Achievements',
    description: 'Awards, certifications, talks and other wins.',
    add: 'Add achievement',
    empty: 'No achievements yet.',
    prefix: 'achievement',
    labels: {
      title: 'Achievement',
      titlePlaceholder: 'AWS Certified Developer',
      subtitle: 'Issuer / details',
      subtitlePlaceholder: 'Amazon Web Services',
      date: 'Date',
      datePlaceholder: '2025',
    },
  },
} satisfies Record<string, { labels: EntryLabels } & Record<string, unknown>>

export function EntrySection({
  kind,
  entries,
  onChange,
}: {
  kind: keyof typeof entryCopy
  entries: ResumeEntry[]
  onChange: (entries: ResumeEntry[]) => void
}) {
  const copy = entryCopy[kind]

  return (
    <ItemCardList<ResumeEntry>
      items={entries}
      onChange={(next) =>
        onChange(next.map((entry) => ({ ...entry, description: entry.description.trim() })))
      }
      createEmpty={() => ({
        id: `${copy.prefix}-${crypto.randomUUID()}`,
        title: '',
        ...(kind === 'experience' ? { company: '' } : {}),
        subtitle: '',
        date: '',
        description: '',
      })}
      isBlank={(entry) =>
        !entry.title.trim() && !entry.company?.trim() && !entry.description.trim()
      }
      addLabel={copy.add}
      title={copy.title}
      description={copy.description}
      emptyMessage={copy.empty}
      addToTop={kind !== 'achievements'}
      confirmDeleteLabel={(entry) => `"${formatEntryHeading(entry) || 'this item'}"`}
      prepareForEdit={kind === 'experience' ? splitLegacyRoleCompany : undefined}
      renderView={(entry) => <EntryView entry={entry} />}
      renderForm={(draft, setDraft) => (
        <EntryForm draft={draft} setDraft={setDraft} labels={copy.labels} />
      )}
    />
  )
}

/* -------------------------------------------------------------------------- */
/* Skills                                                                     */
/* -------------------------------------------------------------------------- */

export function SkillsSection({
  groups,
  onChange,
}: {
  groups: ResumeSkillGroup[]
  onChange: (groups: ResumeSkillGroup[]) => void
}) {
  return (
    <ItemCardList<ResumeSkillGroup>
      items={groups}
      onChange={onChange}
      createEmpty={() => ({ id: `skills-${crypto.randomUUID()}`, label: '', items: [] })}
      isBlank={(group) => !group.label.trim() && group.items.length === 0}
      addLabel="Add category"
      title="Skills"
      description="Group skills into categories like Backend, Frontend or Databases."
      emptyMessage="No skills yet. Start with a category such as “Backend”."
      confirmDeleteLabel={(group) => `the "${group.label || 'untitled'}" category`}
      renderView={(group) => (
        <>
          <div className="profile-entry-head">
            <strong>{group.label || 'Untitled category'}</strong>
            <span className="profile-entry-date">{group.items.length} skills</span>
          </div>
          <div className="profile-chip-row">
            {group.items.map((skill) => (
              <span className="profile-chip" key={skill}>
                {skill}
              </span>
            ))}
          </div>
        </>
      )}
      renderForm={(draft, setDraft) => (
        <div className="stack-gap">
          <label className="field-block">
            <span>Category name</span>
            <input
              className="form-control"
              autoFocus
              value={draft.label}
              placeholder="Backend"
              onChange={(event) => setDraft({ ...draft, label: event.target.value })}
            />
          </label>
          <TagInputEditor
            label="Skills"
            placeholder="Type or paste: PHP, Laravel, REST APIs"
            tags={draft.items}
            onChange={(items) => setDraft({ ...draft, items })}
          />
        </div>
      )}
    />
  )
}

/* -------------------------------------------------------------------------- */
/* Links                                                                      */
/* -------------------------------------------------------------------------- */

export function LinksSection({
  links,
  onChange,
}: {
  links: ResumeLink[]
  onChange: (links: ResumeLink[]) => void
}) {
  return (
    <ItemCardList<ResumeLink>
      items={links}
      onChange={onChange}
      createEmpty={() => ({ id: `link-${crypto.randomUUID()}`, label: '', url: '' })}
      isBlank={(link) => !link.label.trim() && !link.url.trim()}
      addLabel="Add link"
      title="Links"
      description="LinkedIn, GitHub, portfolio. The label is the text printed on the CV."
      emptyMessage="No links yet."
      confirmDeleteLabel={(link) => `"${link.label || link.url}"`}
      renderView={(link) => (
        <div className="profile-entry-head">
          <strong>{link.label || link.url}</strong>
          {link.url ? (
            <a className="profile-entry-date" href={link.url} target="_blank" rel="noreferrer">
              {link.url}
            </a>
          ) : null}
        </div>
      )}
      renderForm={(draft, setDraft) => (
        <div className="form-grid two-col">
          <label className="field-block">
            <span>Label shown on CV</span>
            <input
              className="form-control"
              autoFocus
              value={draft.label}
              placeholder="linkedin.com/in/you"
              onChange={(event) => setDraft({ ...draft, label: event.target.value })}
            />
          </label>
          <label className="field-block">
            <span>URL</span>
            <input
              className="form-control"
              value={draft.url}
              placeholder="https://linkedin.com/in/you"
              onChange={(event) => setDraft({ ...draft, url: event.target.value })}
            />
          </label>
        </div>
      )}
    />
  )
}

/* -------------------------------------------------------------------------- */
/* Single-value sections: summary, education, tools                          */
/* -------------------------------------------------------------------------- */

/** Shows a value; "Edit" swaps in a form; "Done" saves. */
function EditableBlock<T>({
  value,
  onSave,
  isEmpty,
  emptyMessage,
  renderView,
  renderForm,
}: {
  value: T
  onSave: (value: T) => void
  isEmpty: boolean
  emptyMessage: string
  renderView: () => ReactNode
  renderForm: (draft: T, setDraft: (next: T) => void) => ReactNode
}) {
  const [draft, setDraft] = useState<T | null>(null)

  if (draft !== null) {
    return (
      <div className="profile-item-card profile-item-card-editing">
        {renderForm(draft, setDraft)}
        <FormActions
          onCancel={() => setDraft(null)}
          onDone={() => {
            onSave(draft)
            setDraft(null)
          }}
        />
      </div>
    )
  }

  if (isEmpty) {
    return (
      <EmptySection
        message={emptyMessage}
        action={
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setDraft(value)}>
            + Add
          </button>
        }
      />
    )
  }

  return (
    <div className="profile-item-card">
      <div className="profile-item-view">{renderView()}</div>
      <div className="profile-card-actions">
        <button
          type="button"
          className="profile-icon-btn"
          title="Edit"
          aria-label="Edit"
          onClick={() => setDraft(value)}
        >
          <EditIcon />
        </button>
      </div>
    </div>
  )
}

export function SummarySection({
  summary,
  onChange,
}: {
  summary: string
  onChange: (summary: string) => void
}) {
  return (
    <>
      <SectionIntro
        title="Summary"
        description="Your default professional summary. Each CV can use it or write its own."
      />
      <EditableBlock<string>
        value={summary}
        isEmpty={!summary.trim()}
        emptyMessage="No summary yet. Three or four sentences on who you are and what you do best."
        onSave={(next) => onChange(next.trim())}
        renderView={() => <RichTextBlock className="profile-summary-text" text={summary} />}
        renderForm={(draft, setDraft) => (
          <RichTextEditor
            mode="block"
            autoFocus
            minHeight={160}
            placeholder="Senior Software Engineer with 5+ years of experience…"
            value={draft}
            onChange={setDraft}
          />
        )}
      />
    </>
  )
}

export function EducationSection({
  education,
  onChange,
}: {
  education: ResumeEducation
  onChange: (education: ResumeEducation) => void
}) {
  return (
    <>
      <SectionIntro title="Education" description="Your highest or most relevant qualification." />
      <EditableBlock<ResumeEducation>
        value={education}
        isEmpty={!education.degree && !education.institution}
        emptyMessage="No education added yet."
        onSave={onChange}
        renderView={() => (
          <>
            <div className="profile-entry-head">
              <strong>{education.degree}</strong>
              {education.date ? <span className="profile-entry-date">{education.date}</span> : null}
            </div>
            <p className="profile-entry-subtitle">{education.institution}</p>
          </>
        )}
        renderForm={(draft, setDraft) => (
          <div className="form-grid two-col">
            <label className="field-block">
              <span>Degree</span>
              <input
                className="form-control"
                autoFocus
                value={draft.degree}
                placeholder="B.Sc. Computer Science"
                onChange={(event) => setDraft({ ...draft, degree: event.target.value })}
              />
            </label>
            <label className="field-block">
              <span>Dates</span>
              <input
                className="form-control"
                value={draft.date}
                placeholder="2016 – 2020"
                onChange={(event) => setDraft({ ...draft, date: event.target.value })}
              />
            </label>
            <label className="field-block field-block-full">
              <span>Institution</span>
              <input
                className="form-control"
                value={draft.institution}
                placeholder="University of Engineering and Technology, Lahore"
                onChange={(event) => setDraft({ ...draft, institution: event.target.value })}
              />
            </label>
          </div>
        )}
      />
    </>
  )
}

export function ToolsSection({
  tools,
  onChange,
}: {
  tools: string[]
  onChange: (tools: string[]) => void
}) {
  return (
    <>
      <SectionIntro
        title="Tools"
        description="Software and tools you use. Saved as you add or remove them."
      />
      <div className="profile-item-card profile-item-card-plain">
        <TagInputEditor
          label="Tools"
          placeholder="Type or paste: Git, Docker, Jira"
          tags={tools}
          onChange={onChange}
        />
      </div>
    </>
  )
}

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type {
  ResumeEntry,
  ResumeLink,
  ResumeSectionId,
  ResumeSectionTitles,
  ResumeSkillGroup,
} from '../../lib/documents'
import {
  formatEntryHeading,
  resumeSectionOptions,
  splitLegacyRoleCompany,
} from '../../lib/documents'
import { CollapsibleEditorSection } from './CollapsibleEditorSection'
import { RichTextEditor } from './RichTextEditor'
import { TagInputEditor } from './TagInputEditor'
import { useTemplateInfo } from '../../lib/templateInfo'

/** Up / down buttons for reordering an item in a list. */
export function MoveButtons({
  index,
  count,
  label,
  onMove,
}: {
  index: number
  count: number
  label: string
  onMove: (from: number, to: number) => void
}) {
  return (
    <>
      <button
        type="button"
        className="btn btn-sm btn-outline-secondary btn-move"
        aria-label={`Move ${label} up`}
        title="Move up"
        disabled={index === 0}
        onClick={() => onMove(index, index - 1)}
      >
        ↑
      </button>
      <button
        type="button"
        className="btn btn-sm btn-outline-secondary btn-move"
        aria-label={`Move ${label} down`}
        title="Move down"
        disabled={index === count - 1}
        onClick={() => onMove(index, index + 1)}
      >
        ↓
      </button>
    </>
  )
}

export type EntrySectionKey = 'workExperience' | 'selectedProjects' | 'achievements'

type SortableSectionItemProps = {
  sectionId: ResumeSectionId
  label: string
  isVisible: boolean
  onToggle: (sectionId: ResumeSectionId) => void
}

type EntrySectionEditorProps = {
  panelTitle: string
  /** Label used for each item card, e.g. "Experience #2". */
  itemLabel?: string
  /** Shown only where the CV's printed heading is edited alongside content. */
  sectionHeading?: string
  onSectionHeadingChange?: (value: string) => void
  entries: ResumeEntry[]
  onChange: (entries: ResumeEntry[]) => void
  prefix: string
  prependNewEntries?: boolean
  /** Jobs: separate Role and Company inputs. */
  showCompany?: boolean
}

export function SectionHeadingField({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="field-block">
      <span>Section Heading</span>
      <input
        className="form-control"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Heading shown on CV"
      />
    </label>
  )
}

function createEmptyEntry(prefix: string): ResumeEntry {
  return {
    id: `${prefix}-${crypto.randomUUID()}`,
    title: '',
    subtitle: '',
    date: '',
    description: '',
  }
}

export function SortableSectionItem({
  sectionId,
  label,
  isVisible,
  onToggle,
}: SortableSectionItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: sectionId })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div className="sortable-row" ref={setNodeRef} style={style}>
      <button
        type="button"
        className="drag-handle"
        aria-label={`Drag ${label}`}
        {...attributes}
        {...listeners}
      >
        ::
      </button>
      <span>{label}</span>
      <label className="toggle-field">
        <input
          type="checkbox"
          checked={isVisible}
          onChange={() => onToggle(sectionId)}
        />
        Show
      </label>
    </div>
  )
}

export function EntrySectionEditor({
  panelTitle,
  itemLabel,
  sectionHeading,
  onSectionHeadingChange,
  entries,
  onChange,
  prefix,
  prependNewEntries = false,
  showCompany = false,
}: EntrySectionEditorProps) {
  function updateEntry(index: number, nextEntry: ResumeEntry) {
    onChange(entries.map((entry, entryIndex) => (entryIndex === index ? nextEntry : entry)))
  }


  function addEntry() {
    const nextEntry = createEmptyEntry(prefix)
    onChange(prependNewEntries ? [nextEntry, ...entries] : [...entries, nextEntry])
  }

  function moveEntry(from: number, to: number) {
    if (to < 0 || to >= entries.length) {
      return
    }

    onChange(arrayMove(entries, from, to))
  }

  function removeEntry(index: number) {
    onChange(entries.filter((_, entryIndex) => entryIndex !== index))
  }



  return (
    <CollapsibleEditorSection title={panelTitle}>
      {sectionHeading !== undefined && onSectionHeadingChange ? (
        <SectionHeadingField
          value={sectionHeading}
          onChange={onSectionHeadingChange}
        />
      ) : null}
      <button
        type="button"
        className="btn btn-outline-primary entry-section-add-btn"
        onClick={addEntry}
      >
        Add Item
      </button>

      <div className="stack-gap">
        {entries.map((entry, index) => (
          <div className="nested-card" key={entry.id}>
            <div className="editor-card-header">
              <h4 className="nested-card-title">
                {formatEntryHeading(entry) || `${itemLabel ?? sectionHeading ?? 'Item'} #${index + 1}`}
              </h4>
              <div className="item-actions">
                <MoveButtons
                  index={index}
                  count={entries.length}
                  label={entry.title || `item ${index + 1}`}
                  onMove={moveEntry}
                />
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  onClick={() => removeEntry(index)}
                >
                  Remove
                </button>
              </div>
            </div>

            <div className="form-grid two-col">
              <label className="field-block">
                <span>{showCompany ? 'Role' : 'Title'}</span>
                <input
                  className="form-control"
                  value={entry.title}
                  onChange={(event) =>
                    updateEntry(index, { ...entry, title: event.target.value })
                  }
                />
              </label>
              {showCompany ? (
                <label className="field-block">
                  <span>Company</span>
                  <input
                    className="form-control"
                    value={entry.company ?? ''}
                    onChange={(event) =>
                      updateEntry(index, { ...entry, company: event.target.value })
                    }
                  />
                </label>
              ) : null}
              {showCompany && splitLegacyRoleCompany(entry) !== entry ? (
                <div className="field-block-full">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => updateEntry(index, splitLegacyRoleCompany(entry))}
                  >
                    Split “{entry.title}” into role &amp; company
                  </button>
                </div>
              ) : null}
              <label className="field-block">
                <span>{showCompany ? 'Context / tech stack' : 'Subtitle'}</span>
                <input
                  className="form-control"
                  value={entry.subtitle || ''}
                  onChange={(event) =>
                    updateEntry(index, { ...entry, subtitle: event.target.value })
                  }
                />
              </label>
              <label className="field-block">
                <span>Date / Right label</span>
                <input
                  className="form-control"
                  value={entry.date}
                  onChange={(event) =>
                    updateEntry(index, { ...entry, date: event.target.value })
                  }
                />
              </label>
            </div>

            <RichTextEditor
              mode="block"
              label="Description"
              hint="Paragraphs and • List bullet points can be mixed."
              placeholder="Describe the role, then list your key achievements…"
              minHeight={120}
              value={entry.description}
              onChange={(description) => updateEntry(index, { ...entry, description })}
            />
          </div>
        ))}
      </div>
    </CollapsibleEditorSection>
  )
}

export function TemplatePicker({
  value,
  onChange,
}: {
  value: string
  onChange: (templateKey: string) => void
}) {
  const { templates } = useTemplateInfo()

  return (
    <CollapsibleEditorSection title="Template">
      <p className="editor-copy">
        Switching template keeps your content and applies that template's
        recommended styling (page size is kept). Fine-tune it under CV Styling.
      </p>
      <div className="template-picker" role="radiogroup" aria-label="Resume template">
        {templates.map((template) => {
          const isActive = template.key === value

          return (
            <button
              type="button"
              role="radio"
              aria-checked={isActive}
              key={template.key}
              className={`template-option${isActive ? ' template-option-active' : ''}`}
              onClick={() => {
                if (!isActive) {
                  onChange(template.key)
                }
              }}
            >
              <span className="template-option-label">{template.name}</span>
              <span className="template-option-description">
                {template.description}
              </span>
            </button>
          )
        })}
      </div>
    </CollapsibleEditorSection>
  )
}

export function SkillGroupsEditor({
  groups,
  onChange,
}: {
  groups: ResumeSkillGroup[]
  onChange: (groups: ResumeSkillGroup[]) => void
}) {
  function updateGroup(index: number, nextGroup: ResumeSkillGroup) {
    onChange(groups.map((group, groupIndex) => (groupIndex === index ? nextGroup : group)))
  }

  return (
    <div className="stack-gap">
      {groups.map((group, index) => (
        <div className="nested-card" key={group.id}>
          <div className="editor-card-header">
            <label className="field-block skill-group-label-field">
              <span>Category</span>
              <input
                className="form-control"
                value={group.label}
                placeholder="e.g. Backend"
                onChange={(event) =>
                  updateGroup(index, { ...group, label: event.target.value })
                }
              />
            </label>
            <div className="skill-group-actions">
              <MoveButtons
                index={index}
                count={groups.length}
                label={group.label || 'category'}
                onMove={(from, to) => onChange(arrayMove(groups, from, to))}
              />
              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                onClick={() => onChange(groups.filter((_, groupIndex) => groupIndex !== index))}
              >
                Remove
              </button>
            </div>
          </div>
          <TagInputEditor
            label="Skills"
            tags={group.items}
            onChange={(items) => updateGroup(index, { ...group, items })}
          />
        </div>
      ))}

      <button
        type="button"
        className="btn btn-outline-primary entry-section-add-btn"
        onClick={() =>
          onChange([
            ...groups,
            { id: `skills-${crypto.randomUUID()}`, label: '', items: [] },
          ])
        }
      >
        Add Category
      </button>
    </div>
  )
}


export function LinksEditor({
  links,
  onChange,
}: {
  links: ResumeLink[]
  onChange: (links: ResumeLink[]) => void
}) {
  function updateLink(index: number, nextLink: ResumeLink) {
    onChange(links.map((link, linkIndex) => (linkIndex === index ? nextLink : link)))
  }

  return (
    <div className="stack-gap">
      {links.map((link, index) => (
        <div className="nested-card" key={link.id}>
          <div className="editor-card-header">
            <h4 className="nested-card-title">{link.label || `Link #${index + 1}`}</h4>
            <div className="item-actions">
              <MoveButtons
                index={index}
                count={links.length}
                label={link.label || 'link'}
                onMove={(from, to) => onChange(arrayMove(links, from, to))}
              />
              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                onClick={() => onChange(links.filter((_, linkIndex) => linkIndex !== index))}
              >
                Remove
              </button>
            </div>
          </div>
          <div className="form-grid two-col">
            <label className="field-block">
              <span>Link Label</span>
              <input
                className="form-control"
                value={link.label}
                placeholder="linkedin.com/in/you"
                onChange={(event) => updateLink(index, { ...link, label: event.target.value })}
              />
            </label>
            <label className="field-block">
              <span>Link URL</span>
              <input
                className="form-control"
                value={link.url}
                placeholder="https://linkedin.com/in/you"
                onChange={(event) => updateLink(index, { ...link, url: event.target.value })}
              />
            </label>
          </div>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-outline-primary entry-section-add-btn"
        onClick={() =>
          onChange([...links, { id: `link-${crypto.randomUUID()}`, label: '', url: '' }])
        }
      >
        Add Link
      </button>
      <p className="editor-copy">
        The label is the text printed on the CV (e.g. &quot;linkedin.com/in/you&quot;); the URL
        is where it links.
      </p>
    </div>
  )
}

export type SectionLayout = {
  sectionOrder: ResumeSectionId[]
  hiddenSections: ResumeSectionId[]
  sectionTitles: ResumeSectionTitles
}

/** Drag to reorder CV sections, toggle them on/off and rename their headings. */
export function SectionLayoutEditor({
  value,
  onChange,
  showHeadingFields = false,
}: {
  value: SectionLayout
  onChange: (value: SectionLayout) => void
  showHeadingFields?: boolean
}) {
  const sensors = useSensors(useSensor(PointerSensor))

  function handleDragEnd(event: DragEndEvent) {
    if (!event.over || event.active.id === event.over.id) {
      return
    }

    const from = value.sectionOrder.indexOf(event.active.id as ResumeSectionId)
    const to = value.sectionOrder.indexOf(event.over.id as ResumeSectionId)
    onChange({ ...value, sectionOrder: arrayMove(value.sectionOrder, from, to) })
  }

  function toggle(sectionId: ResumeSectionId) {
    const isHidden = value.hiddenSections.includes(sectionId)
    onChange({
      ...value,
      hiddenSections: isHidden
        ? value.hiddenSections.filter((id) => id !== sectionId)
        : [...value.hiddenSections, sectionId],
    })
  }

  return (
    <>
      <p className="editor-copy">
        Drag to change the order sections appear on the CV, and untick a section to leave it
        out.
      </p>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={value.sectionOrder} strategy={verticalListSortingStrategy}>
          <div className="stack-gap">
            {value.sectionOrder.map((sectionId) => (
              <SortableSectionItem
                key={sectionId}
                sectionId={sectionId}
                label={value.sectionTitles[sectionId]}
                isVisible={!value.hiddenSections.includes(sectionId)}
                onToggle={toggle}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      {showHeadingFields ? (
        <div className="form-grid two-col section-heading-grid">
          {resumeSectionOptions.map((option) => (
            <label className="field-block" key={option.id}>
              <span>{option.label} heading</span>
              <input
                className="form-control"
                value={value.sectionTitles[option.id]}
                onChange={(event) =>
                  onChange({
                    ...value,
                    sectionTitles: { ...value.sectionTitles, [option.id]: event.target.value },
                  })
                }
              />
            </label>
          ))}
        </div>
      ) : null}
    </>
  )
}

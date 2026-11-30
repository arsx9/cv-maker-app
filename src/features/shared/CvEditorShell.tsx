import type { ReactNode, Ref } from 'react'
import { Link } from 'react-router-dom'
import { CopyIcon, DownloadIcon, FileTextIcon, TrashIcon } from './icons'
import { saveStateLabel, type SaveState } from './useAutosave'
import { PageHeader } from './PageHeader'

export type CvEditorTab = {
  key: string
  label: string
  count?: string | number
}

/**
 * Page frame shared by the CV and cover-letter editors, in the profile page's style:
 * top bar, a header card with the editable title, tabs on the left with the
 * active tab's content, and the live preview on the right.
 */
export function CvEditorShell({
  backTo,
  backLabel,
  eyebrow,
  title,
  onTitleChange,
  meta,
  saveState,
  pdfUrl,
  isBusy,
  onDuplicate,
  onDelete,
  error,
  tabs,
  activeTab,
  onTabChange,
  children,
  previewTitle,
  preview,
  documentNoun = 'CV',
  icon = <FileTextIcon />,
  extraActions,
  previewBadge,
  previewRef,
}: {
  /** "CV" or "letter": used in labels such as "Delete letter". */
  documentNoun?: string
  icon?: ReactNode
  /** Buttons shown before Download PDF. */
  extraActions?: ReactNode
  /** Replaces the preview header's note, e.g. a "fits on one page" badge. */
  previewBadge?: ReactNode
  previewRef?: Ref<HTMLDivElement>
  backTo: string
  backLabel: string
  eyebrow: ReactNode
  title: string
  onTitleChange: (title: string) => void
  meta: ReactNode
  saveState: SaveState
  pdfUrl: string
  isBusy: boolean
  /** Omit to hide the duplicate button. */
  onDuplicate?: () => void
  onDelete: () => void
  error: string | null
  tabs: CvEditorTab[]
  activeTab: string
  onTabChange: (key: string) => void
  children: ReactNode
  previewTitle: string
  preview: ReactNode
}) {
  const canDownload = saveState === 'saved'

  return (
    <section className="cv-editor">
      <PageHeader
        backTo={backTo}
        backLabel={`Back to ${backLabel.toLowerCase()}`}
        eyebrow={<Link to={backTo}>{backLabel}</Link>}
        title={title || `Untitled ${documentNoun}`}
        actions={
          <span className={`save-pill save-pill-${saveState}`} role="status">
            {saveStateLabel(saveState)}
          </span>
        }
      />

      {error ? <div className="alert alert-danger">{error}</div> : null}

      <header className="cv-hero">
        <span className="cv-hero-icon" aria-hidden="true">
          {icon}
        </span>
        <div className="cv-hero-main">
          <p className="cv-hero-eyebrow">{eyebrow}</p>
          <input
            className="cv-hero-title"
            value={title}
            aria-label={`${documentNoun} title`}
            onChange={(event) => onTitleChange(event.target.value)}
          />
          <p className="cv-hero-meta">{meta}</p>
        </div>
        <div className="cv-hero-actions">
          {extraActions}
          <a
            className={`btn btn-primary${canDownload ? '' : ' disabled'}`}
            href={canDownload ? pdfUrl : undefined}
            target="_blank"
            rel="noreferrer"
            aria-disabled={!canDownload}
            title={canDownload ? 'Download PDF' : 'Saving… the PDF is ready in a moment'}
          >
            <DownloadIcon /> Download PDF
          </a>
          {onDuplicate ? (
            <button
              type="button"
              className="profile-icon-btn"
              title={`Duplicate ${documentNoun}`}
              aria-label={`Duplicate ${documentNoun}`}
              disabled={isBusy}
              onClick={onDuplicate}
            >
              <CopyIcon />
            </button>
          ) : null}
          <button
            type="button"
            className="profile-icon-btn profile-icon-btn-danger"
            title={`Delete ${documentNoun}`}
            aria-label={`Delete ${documentNoun}`}
            disabled={isBusy}
            onClick={onDelete}
          >
            <TrashIcon />
          </button>
        </div>
      </header>

      <div className="cv-editor-body">
        <div className="cv-editor-left">
          <nav className="cv-tabs" aria-label={`${documentNoun} editor sections`}>
            {tabs.map((tab) => (
              <button
                type="button"
                key={tab.key}
                className={`cv-tab${tab.key === activeTab ? ' cv-tab-active' : ''}`}
                onClick={() => onTabChange(tab.key)}
              >
                {tab.label}
                {tab.count !== undefined ? <span className="profile-nav-count">{tab.count}</span> : null}
              </button>
            ))}
          </nav>
          <div className="cv-editor-content" key={activeTab}>
            {children}
          </div>
        </div>

        <div className="preview-pane">
          <div className="preview-card">
            <div className="preview-card-header">
              <div>
                <p className="eyebrow">Live preview</p>
                <h3>{previewTitle}</h3>
              </div>
              {previewBadge ?? <p className="preview-copy">The PDF uses this exact layout.</p>}
            </div>
            <div className="preview-scroll" ref={previewRef}>
              {preview}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/** A titled white card inside a CV editor tab. */
export function CvPanel({
  title,
  description,
  aside,
  children,
}: {
  title: string
  description?: string
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="cv-panel">
      <div className="cv-panel-header">
        <div>
          <h3>{title}</h3>
          {description ? <p>{description}</p> : null}
        </div>
        {aside}
      </div>
      <div className="cv-panel-body">{children}</div>
    </section>
  )
}

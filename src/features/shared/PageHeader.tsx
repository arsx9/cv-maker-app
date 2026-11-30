import { useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowLeftIcon } from './icons'
import { PageHeaderSlotContext } from './pageHeaderContext'

/**
 * A page's title, breadcrumb and main actions, shown in the app header bar
 * rather than at the top of the page body.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  backTo,
  backLabel = 'Back',
}: {
  /** Shows a back button in front of the title, linking here. */
  backTo?: string
  backLabel?: string
  eyebrow?: ReactNode
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
}) {
  const slot = useContext(PageHeaderSlotContext)

  if (!slot) {
    return null
  }

  return createPortal(
    <>
      <div className="app-header-lead">
        {backTo ? (
          <Link to={backTo} className="app-header-back" aria-label={backLabel} title={backLabel}>
            <ArrowLeftIcon />
          </Link>
        ) : null}
        <div className="app-header-titles">
          {eyebrow ? <p className="app-header-eyebrow">{eyebrow}</p> : null}
          <h1 className="app-header-title">{title}</h1>
          {description ? <p className="app-header-description">{description}</p> : null}
        </div>
      </div>
      {actions ? <div className="app-header-actions">{actions}</div> : null}
    </>,
    slot,
  )
}

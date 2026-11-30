import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  dismissToast,
  settleDialog,
  useFeedbackState,
  type DialogRequest,
  type Toast,
} from './feedback'

function DialogIcon({ tone }: { tone: 'danger' | 'default' }) {
  return (
    <span className={`fb-dialog-icon fb-dialog-icon-${tone}`} aria-hidden="true">
      {tone === 'danger' ? (
        <svg viewBox="0 0 16 16" fill="currentColor">
          <path d="M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767L8.982 1.566zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5zm.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2z" />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" fill="currentColor">
          <path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16zm.93-9.412-1 4.705c-.07.34.029.533.304.533.194 0 .487-.07.686-.246l-.088.416c-.287.346-.92.598-1.465.598-.703 0-1.002-.422-.808-1.319l.738-3.468c.064-.293.006-.399-.287-.47l-.451-.081.082-.381 2.29-.287zM8 5.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2z" />
        </svg>
      )}
    </span>
  )
}

function ConfirmDialog({ dialog }: { dialog: Extract<DialogRequest, { kind: 'confirm' }> }) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    // Destructive actions start on Cancel so Enter never deletes by accident.
    ;(dialog.tone === 'danger' ? cancelRef : confirmRef).current?.focus()
  }, [dialog.tone])

  return (
    <div
      className="fb-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={`fb-title-${dialog.id}`}
      aria-describedby={dialog.message ? `fb-message-${dialog.id}` : undefined}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <DialogIcon tone={dialog.tone} />
      <h2 id={`fb-title-${dialog.id}`} className="fb-dialog-title">
        {dialog.title}
      </h2>
      {dialog.message ? (
        <p id={`fb-message-${dialog.id}`} className="fb-dialog-message">
          {dialog.message}
        </p>
      ) : null}
      <div className="fb-dialog-actions">
        <button
          ref={cancelRef}
          type="button"
          className="btn btn-outline-secondary"
          onClick={() => settleDialog(dialog.id, false)}
        >
          {dialog.cancelLabel}
        </button>
        <button
          ref={confirmRef}
          type="button"
          className={`btn ${dialog.tone === 'danger' ? 'btn-danger fb-btn-danger' : 'btn-primary'}`}
          onClick={() => settleDialog(dialog.id, true)}
        >
          {dialog.confirmLabel}
        </button>
      </div>
    </div>
  )
}

function PromptDialog({ dialog }: { dialog: Extract<DialogRequest, { kind: 'prompt' }> }) {
  const [value, setValue] = useState(dialog.defaultValue)
  const [error, setError] = useState<string | null>(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    const problem = dialog.validate?.(value) ?? null
    if (problem) {
      setError(problem)
      return
    }
    settleDialog(dialog.id, value)
  }

  return (
    <form
      className="fb-dialog fb-dialog-prompt"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`fb-title-${dialog.id}`}
      onMouseDown={(event) => event.stopPropagation()}
      onSubmit={submit}
    >
      <h2 id={`fb-title-${dialog.id}`} className="fb-dialog-title">
        {dialog.title}
      </h2>
      {dialog.message ? <p className="fb-dialog-message">{dialog.message}</p> : null}
      <label className="field-block fb-dialog-field">
        <span>{dialog.label}</span>
        <input
          className={`form-control${error ? ' is-invalid' : ''}`}
          autoFocus
          value={value}
          placeholder={dialog.placeholder}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            setValue(event.target.value)
            setError(null)
          }}
        />
        {error ? <small className="fb-dialog-error">{error}</small> : null}
      </label>
      <div className="fb-dialog-actions">
        <button type="button" className="btn btn-outline-secondary" onClick={() => settleDialog(dialog.id, null)}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          {dialog.confirmLabel}
        </button>
      </div>
    </form>
  )
}

function ToastItem({ toast }: { toast: Toast }) {
  return (
    <div className={`fb-toast fb-toast-${toast.tone}`} role={toast.tone === 'error' ? 'alert' : 'status'}>
      <span className="fb-toast-dot" aria-hidden="true" />
      <span className="fb-toast-message">{toast.message}</span>
      <button
        type="button"
        className="fb-toast-close"
        aria-label="Dismiss notification"
        onClick={() => dismissToast(toast.id)}
      >
        ×
      </button>
    </div>
  )
}

/** Renders the front dialog and the toast stack. Mount once. */
export function FeedbackHost() {
  const { dialogs, toasts } = useFeedbackState()
  const dialog = dialogs[0]

  useEffect(() => {
    if (!dialog) {
      return
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        settleDialog(dialog!.id, dialog!.kind === 'confirm' ? false : null)
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dialog])

  return (
    <>
      {dialog ? (
        <div
          className="fb-backdrop"
          onMouseDown={() => settleDialog(dialog.id, dialog.kind === 'confirm' ? false : null)}
        >
          {dialog.kind === 'confirm' ? (
            <ConfirmDialog key={dialog.id} dialog={dialog} />
          ) : (
            <PromptDialog key={dialog.id} dialog={dialog} />
          )}
        </div>
      ) : null}

      <div className="fb-toasts" aria-live="polite">
        {toasts.map((item) => (
          <ToastItem key={item.id} toast={item} />
        ))}
      </div>
    </>
  )
}

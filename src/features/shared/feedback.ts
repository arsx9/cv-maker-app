import { useSyncExternalStore } from 'react'

/**
 * App-wide popups: styled confirm/prompt dialogs and toast notifications,
 * replacing the browser's confirm() and prompt(). Call the functions from
 * anywhere; <FeedbackHost /> (mounted once in the layout) renders them.
 */

export type DialogTone = 'danger' | 'default'

type ConfirmRequest = {
  kind: 'confirm'
  id: number
  title: string
  message?: string
  confirmLabel: string
  cancelLabel: string
  tone: DialogTone
  resolve: (value: boolean) => void
}

type PromptRequest = {
  kind: 'prompt'
  id: number
  title: string
  message?: string
  label: string
  defaultValue: string
  placeholder?: string
  confirmLabel: string
  /** Returns an error message, or null when the value is acceptable. */
  validate?: (value: string) => string | null
  resolve: (value: string | null) => void
}

export type DialogRequest = ConfirmRequest | PromptRequest

export type ToastTone = 'success' | 'error' | 'info'

export type Toast = {
  id: number
  message: string
  tone: ToastTone
}

type FeedbackState = {
  dialogs: DialogRequest[]
  toasts: Toast[]
}

let state: FeedbackState = { dialogs: [], toasts: [] }
let nextId = 1
const listeners = new Set<() => void>()

function setState(next: FeedbackState) {
  state = next
  listeners.forEach((listener) => listener())
}

export function useFeedbackState() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => state,
  )
}

/** Shows a confirm dialog; resolves true when the user confirms. */
export function confirmDialog(options: {
  title: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: DialogTone
}): Promise<boolean> {
  return new Promise((resolve) => {
    setState({
      ...state,
      dialogs: [
        ...state.dialogs,
        {
          kind: 'confirm',
          id: nextId++,
          title: options.title,
          message: options.message,
          confirmLabel: options.confirmLabel ?? 'Confirm',
          cancelLabel: options.cancelLabel ?? 'Cancel',
          tone: options.tone ?? 'default',
          resolve,
        },
      ],
    })
  })
}

/** Asks for a value; resolves null when cancelled. */
export function promptDialog(options: {
  title: string
  message?: string
  label: string
  defaultValue?: string
  placeholder?: string
  confirmLabel?: string
  validate?: (value: string) => string | null
}): Promise<string | null> {
  return new Promise((resolve) => {
    setState({
      ...state,
      dialogs: [
        ...state.dialogs,
        {
          kind: 'prompt',
          id: nextId++,
          title: options.title,
          message: options.message,
          label: options.label,
          defaultValue: options.defaultValue ?? '',
          placeholder: options.placeholder,
          confirmLabel: options.confirmLabel ?? 'OK',
          validate: options.validate,
          resolve,
        },
      ],
    })
  })
}

/** Closes the front dialog with a result. Used by the host. */
export function settleDialog(id: number, value: boolean | string | null) {
  const dialog = state.dialogs.find((item) => item.id === id)
  if (!dialog) {
    return
  }

  setState({ ...state, dialogs: state.dialogs.filter((item) => item.id !== id) })
  if (dialog.kind === 'confirm') {
    dialog.resolve(value === true)
  } else {
    dialog.resolve(typeof value === 'string' ? value : null)
  }
}

const TOAST_DURATION = 3800

export function dismissToast(id: number) {
  setState({ ...state, toasts: state.toasts.filter((toast) => toast.id !== id) })
}

function showToast(message: string, tone: ToastTone) {
  const id = nextId++
  // Keep at most four on screen; the oldest goes first.
  setState({ ...state, toasts: [...state.toasts.slice(-3), { id, message, tone }] })
  window.setTimeout(() => dismissToast(id), TOAST_DURATION)
}

export const toast = {
  success: (message: string) => showToast(message, 'success'),
  error: (message: string) => showToast(message, 'error'),
  info: (message: string) => showToast(message, 'info'),
}

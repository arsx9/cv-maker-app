import { useEffect, useRef, useState } from 'react'

export type SaveState = 'saved' | 'unsaved' | 'saving' | 'error'

/**
 * Saves the latest value automatically: at once for clicks, or after a short
 * pause for typing (`delay`). Requests never overlap; only the newest value
 * is sent. `save` must depend only on its argument.
 */
export function useAutosave<T>(
  save: (value: T) => Promise<unknown>,
  onError: (message: string) => void,
) {
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const pending = useRef<{ value: T } | null>(null)
  const inFlight = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  async function flush() {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }

    if (inFlight.current) {
      return
    }

    inFlight.current = true
    try {
      while (pending.current) {
        const { value } = pending.current
        pending.current = null
        setSaveState('saving')
        await save(value)
      }
      setSaveState(timer.current ? 'unsaved' : 'saved')
    } catch (saveError) {
      setSaveState('error')
      onError(saveError instanceof Error ? saveError.message : 'Could not save your changes.')
    } finally {
      inFlight.current = false
    }
  }

  function queue(value: T, delay = 0) {
    pending.current = { value }
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }

    if (delay > 0) {
      setSaveState('unsaved')
      timer.current = setTimeout(() => void flush(), delay)
    } else {
      void flush()
    }
  }

  // Warn before leaving the page while something is still unsaved.
  useEffect(() => {
    if (saveState === 'saved') {
      return
    }

    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
    }

    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saveState])

  return { saveState, queue, flush }
}

export function saveStateLabel(state: SaveState) {
  switch (state) {
    case 'saving':
      return 'Saving…'
    case 'unsaved':
      return 'Unsaved changes'
    case 'error':
      return 'Not saved'
    case 'saved':
      return 'All changes saved'
  }
}

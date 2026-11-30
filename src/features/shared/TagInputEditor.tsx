import { useId, useState, type ClipboardEvent, type KeyboardEvent } from 'react'

type TagInputEditorProps = {
  label: string
  tags: string[]
  placeholder?: string
  onChange: (tags: string[]) => void
}

/** Commas, semicolons and line breaks all separate tags. */
const SEPARATORS = /[,;\n\r]+/

function splitTags(value: string) {
  return value
    .split(SEPARATORS)
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

/** Adds new tags in order, skipping any already present (ignoring case). */
function mergeTags(existing: string[], incoming: string[]) {
  const seen = new Set(existing.map((tag) => tag.toLowerCase()))
  const added: string[] = []

  for (const tag of incoming) {
    const key = tag.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      added.push(tag)
    }
  }

  return added.length > 0 ? [...existing, ...added] : existing
}

export function TagInputEditor({
  label,
  tags,
  placeholder = 'Type and press Enter, or paste a comma-separated list',
  onChange,
}: TagInputEditorProps) {
  const [draft, setDraft] = useState('')
  const inputId = useId()

  function commit(value: string) {
    const next = mergeTags(tags, splitTags(value))
    if (next !== tags) {
      onChange(next)
    }
    setDraft('')
  }

  function handleChange(value: string) {
    // A separator anywhere (typed, autocompleted or dropped in) completes the
    // tags before it; whatever follows the last separator stays as the draft.
    if (!SEPARATORS.test(value)) {
      setDraft(value)
      return
    }

    const parts = value.split(SEPARATORS)
    const rest = parts.pop() ?? ''
    const next = mergeTags(tags, splitTags(parts.join(',')))
    if (next !== tags) {
      onChange(next)
    }
    setDraft(rest.trimStart())
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData('text/plain')
    if (!SEPARATORS.test(text)) {
      return
    }

    // Single-line inputs would swallow pasted line breaks, so split here.
    event.preventDefault()
    const input = event.currentTarget
    const before = draft.slice(0, input.selectionStart ?? draft.length)
    const after = draft.slice(input.selectionEnd ?? draft.length)
    commit(`${before}${text}${after}`)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',' || event.key === ';') {
      event.preventDefault()
      commit(draft)
    }
    // Tags are removed only with their × button: no Backspace shortcut.
  }

  return (
    // A plain container, not a <label>: a click anywhere inside a label is
    // forwarded to its first control, which would be the first tag's ×.
    <div className="field-block">
      <label htmlFor={inputId}>{label}</label>
      <div
        className="tag-editor"
        onClick={(event) => {
          // Clicking empty space in the field focuses the input (never a ×).
          if (event.target === event.currentTarget || (event.target as HTMLElement).classList.contains('tag-list')) {
            document.getElementById(inputId)?.focus()
          }
        }}
      >
        <div className="tag-list">
          {tags.map((tag) => (
            <span className="tag-chip" key={tag}>
              {tag}
              <button
                type="button"
                className="tag-chip-remove"
                aria-label={`Remove ${tag}`}
                title={`Remove ${tag}`}
                onClick={() => onChange(tags.filter((currentTag) => currentTag !== tag))}
              >
                ×
              </button>
            </span>
          ))}
        </div>

        <input
          id={inputId}
          className="form-control"
          value={draft}
          placeholder={placeholder}
          onChange={(event) => handleChange(event.target.value)}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
          onBlur={() => commit(draft)}
        />
      </div>
    </div>
  )
}

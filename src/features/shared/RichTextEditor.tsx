import { useEffect, useRef, type KeyboardEvent } from 'react'
import {
  blockMarkupToHtml,
  escapeRichText,
  isSafeHref,
  listMarkupToHtml,
} from '../../lib/richTextMarkup'
import { promptDialog } from './feedback'

/* --------------------------- DOM → markup --------------------------------- */

function wrapInline(content: string, marker: string) {
  // Keep surrounding spaces outside the markers so "**word** next" stays valid.
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(content)!
  return match[2] ? `${match[1]}${marker}${match[2]}${marker}${match[3]}` : content
}

function inlineMarkup(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeRichText((node.textContent ?? '').replace(/\u00a0/g, ' '))
  }

  if (!(node instanceof HTMLElement)) {
    return ''
  }

  const tag = node.tagName.toLowerCase()
  if (tag === 'br') {
    return '\n'
  }

  const children = Array.from(node.childNodes).map(inlineMarkup).join('')
  const style = node.style

  if (tag === 'a') {
    const href = node.getAttribute('href') ?? ''
    return isSafeHref(href) && children.trim() ? `[${children}](${href.trim()})` : children
  }

  let result = children
  if (tag === 'u' || style.textDecoration.includes('underline')) {
    result = wrapInline(result, '__')
  }
  if (tag === 'i' || tag === 'em' || style.fontStyle === 'italic') {
    result = wrapInline(result, '*')
  }
  if (tag === 'b' || tag === 'strong' || Number(style.fontWeight) >= 600 || style.fontWeight === 'bold') {
    result = wrapInline(result, '**')
  }
  return result
}

const BLOCK_TAGS = new Set(['div', 'p', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'blockquote'])

function blockMarkup(root: HTMLElement): string {
  const lines: string[] = []
  let current = ''
  let hasCurrent = false

  function endLine() {
    if (hasCurrent) {
      lines.push(current)
    }
    current = ''
    hasCurrent = false
  }

  function walk(node: Node) {
    if (node instanceof HTMLElement && BLOCK_TAGS.has(node.tagName.toLowerCase())) {
      const tag = node.tagName.toLowerCase()
      endLine()

      if (tag === 'ul' || tag === 'ol') {
        for (const li of Array.from(node.children)) {
          const text = inlineMarkup(li).replace(/\n+/g, ' ').trim()
          if (text) {
            lines.push(`- ${text}`)
          }
        }
        return
      }

      // Browsers sometimes nest lists or paragraphs inside a block
      // (e.g. <div>text<ul>…</ul></div>): walk into it instead of flattening.
      const hasBlockChild = Array.from(node.children).some((child) =>
        BLOCK_TAGS.has(child.tagName.toLowerCase()),
      )
      if (hasBlockChild) {
        Array.from(node.childNodes).forEach(walk)
        endLine()
        return
      }

      const text = inlineMarkup(node)
      text.split('\n').forEach((line, index, all) => {
        // A trailing <br> inside a block is just the browser's placeholder.
        if (index === all.length - 1 && line === '' && all.length > 1) {
          return
        }
        lines.push(line)
      })
      return
    }

    const text = inlineMarkup(node)
    const parts = text.split('\n')
    parts.forEach((part, index) => {
      if (index > 0) {
        lines.push(current)
        current = ''
      }
      current += part
      hasCurrent = true
    })
  }

  Array.from(root.childNodes).forEach(walk)
  endLine()

  // Trim empty lines at both ends; keep single blank lines between paragraphs.
  const text = lines.join('\n').replace(/\n{3,}/g, '\n\n')
  return text.replace(/^\s*\n|\n\s*$/g, '').trimEnd()
}

function listMarkup(root: HTMLElement): string[] {
  const items = root.querySelectorAll('li')
  if (items.length === 0) {
    const text = blockMarkup(root)
    return text ? text.split('\n').map((line) => line.replace(/^- /, '').trim()).filter(Boolean) : []
  }

  return Array.from(items)
    .map((li) => inlineMarkup(li).replace(/\n+/g, ' ').trim())
    .filter(Boolean)
}

/* ------------------------------ Component --------------------------------- */

type RichTextEditorProps = {
  label?: string
  /** Short help text under the editor. */
  hint?: string
  placeholder?: string
  minHeight?: number
  autoFocus?: boolean
} & (
  | { mode: 'block'; value: string; onChange: (value: string) => void }
  | { mode: 'list'; value: string[]; onChange: (value: string[]) => void }
)

type ToolbarAction = 'bold' | 'italic' | 'underline' | 'list' | 'link' | 'clear'

/**
 * Small formatting editor: bold, italic, underline, bullet lists and links.
 * "block" edits a multi-paragraph string; "list" edits one string per bullet.
 */
export function RichTextEditor(props: RichTextEditorProps) {
  const { label, hint, placeholder, minHeight = 120, autoFocus = false, mode } = props
  const editorRef = useRef<HTMLDivElement>(null)
  const lastEmitted = useRef<string | null>(null)
  const loadedSnapshot = useRef<string | null>(null)
  const serializedValue = mode === 'block' ? props.value : JSON.stringify(props.value)

  // Load the value into the editor, unless it is what we just emitted
  // (re-setting innerHTML then would throw away the caret position).
  useEffect(() => {
    const editor = editorRef.current
    if (!editor || serializedValue === lastEmitted.current) {
      return
    }

    editor.innerHTML =
      mode === 'block'
        ? blockMarkupToHtml(serializedValue)
        : listMarkupToHtml(JSON.parse(serializedValue) as string[])
    // Remember both the incoming value and its normalised read-back, so a
    // focus/blur without edits never reports a change.
    lastEmitted.current = serializedValue
    loadedSnapshot.current = serialize(editor, mode)
  }, [serializedValue, mode])

  useEffect(() => {
    if (autoFocus) {
      editorRef.current?.focus()
    }
  }, [autoFocus])

  function emit() {
    const editor = editorRef.current
    if (!editor) {
      return
    }

    if (props.mode === 'list' && !editor.querySelector('ul')) {
      // Everything was deleted: put an empty bullet back so typing stays a list.
      editor.innerHTML = '<ul><li><br></li></ul>'
      placeCaretIn(editor.querySelector('li')!)
    }

    const snapshot = serialize(editor, props.mode)
    if (snapshot === loadedSnapshot.current) {
      return
    }
    loadedSnapshot.current = snapshot
    lastEmitted.current = snapshot

    if (props.mode === 'block') {
      props.onChange(snapshot)
    } else {
      props.onChange(JSON.parse(snapshot) as string[])
    }
  }

  function run(action: ToolbarAction) {
    editorRef.current?.focus()

    switch (action) {
      case 'bold':
      case 'italic':
      case 'underline':
        document.execCommand(action)
        break
      case 'list':
        document.execCommand('insertUnorderedList')
        break
      case 'link':
        void addLink()
        return
      case 'clear':
        document.execCommand('removeFormat')
        document.execCommand('unlink')
        break
    }

    emit()
  }

  async function addLink() {
    // The dialog takes focus, so remember the selection to restore after.
    const selection = window.getSelection()
    const editor = editorRef.current
    const saved =
      selection && selection.rangeCount > 0 && editor?.contains(selection.anchorNode)
        ? selection.getRangeAt(0).cloneRange()
        : null

    const url = await promptDialog({
      title: saved && !saved.collapsed ? 'Link the selected text' : 'Insert a link',
      label: 'URL',
      defaultValue: 'https://',
      placeholder: 'https://example.com or mailto:you@example.com',
      confirmLabel: 'Add link',
      validate: (value) =>
        /^(https?:\/\/[^\s/]+\.[^\s]+|mailto:[^\s@]+@[^\s@]+\.[^\s@]+)$/i.test(value.trim())
          ? null
          : 'Enter a full address, e.g. https://example.com or mailto:you@example.com',
    })

    if (!url || !editor) {
      return
    }

    editor.focus()
    if (saved) {
      selection?.removeAllRanges()
      selection?.addRange(saved)
    }

    const href = url.trim()
    if (!saved || saved.collapsed) {
      // Nothing selected: insert the URL itself as the link text.
      const safe = href.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
      document.execCommand('insertHTML', false, `<a href="${safe}">${safe}</a>`)
    } else {
      document.execCommand('createLink', false, href)
    }
    emit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      run('link')
    }
  }

  const buttons: Array<{ action: ToolbarAction; label: string; title: string; className?: string }> = [
    { action: 'bold', label: 'B', title: 'Bold (Ctrl+B)', className: 'rte-btn-bold' },
    { action: 'italic', label: 'I', title: 'Italic (Ctrl+I)', className: 'rte-btn-italic' },
    { action: 'underline', label: 'U', title: 'Underline (Ctrl+U)', className: 'rte-btn-underline' },
    ...(mode === 'block'
      ? [{ action: 'list' as const, label: '• List', title: 'Bullet list' }]
      : []),
    { action: 'link', label: 'Link', title: 'Link (Ctrl+K)' },
    { action: 'clear', label: 'Clear', title: 'Remove formatting' },
  ]

  return (
    <div className="rte">
      {label ? <span className="rte-label">{label}</span> : null}
      <div className="rte-frame">
        <div className="rte-toolbar" role="toolbar" aria-label="Formatting">
          {buttons.map((button) => (
            <button
              type="button"
              key={button.action}
              className={`rte-btn ${button.className ?? ''}`}
              title={button.title}
              aria-label={button.title}
              // Keep the text selection when clicking a toolbar button.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => run(button.action)}
            >
              {button.label}
            </button>
          ))}
          {mode === 'list' ? <span className="rte-hint">Enter = new point</span> : null}
        </div>
        <div
          ref={editorRef}
          className={`rte-content rte-content-${mode}`}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label={label ?? placeholder ?? 'Text'}
          data-placeholder={placeholder}
          style={{ minHeight }}
          onInput={emit}
          onBlur={emit}
          onKeyDown={handleKeyDown}
          onPaste={(event) => {
            // Paste as plain text so foreign styles never sneak in.
            event.preventDefault()
            document.execCommand('insertText', false, event.clipboardData.getData('text/plain'))
          }}
        />
      </div>
      {hint ? <span className="rte-help">{hint}</span> : null}
    </div>
  )
}

/** Editor content as stored: markup text (block) or JSON of items (list). */
function serialize(editor: HTMLElement, mode: 'block' | 'list') {
  return mode === 'block' ? blockMarkup(editor) : JSON.stringify(listMarkup(editor))
}

function placeCaretIn(element: HTMLElement) {
  const range = document.createRange()
  range.selectNodeContents(element)
  range.collapse(true)
  const selection = window.getSelection()
  selection?.removeAllRanges()
  selection?.addRange(range)
}

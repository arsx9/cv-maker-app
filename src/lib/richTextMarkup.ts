/**
 * Light rich-text markup stored inside ordinary strings, so documents keep
 * their shape (summary and entry descriptions are plain strings):
 *
 *   **bold**   *italic*   __underline__   [label](https://url)
 *   Lines starting with "- " form a bullet list (block text only).
 *   A backslash escapes a markup character: \*  \_  \[  \\
 *
 * Rendering builds React elements (never raw HTML), so it is safe in the
 * browser preview and in the server-side PDF render.
 */

export type RichNode =
  | { type: 'text'; value: string }
  | { type: 'bold' | 'italic' | 'underline'; children: RichNode[] }
  | { type: 'link'; href: string; children: RichNode[] }

const SAFE_HREF = /^(https?:\/\/|mailto:)/i

export function isSafeHref(href: string) {
  return SAFE_HREF.test(href.trim())
}

/** Index of the next unescaped `delimiter` at or after `from`, or -1. */
function findClosing(text: string, from: number, delimiter: string) {
  for (let index = from; index < text.length; index++) {
    if (text[index] === '\\') {
      index++
      continue
    }

    if (text.startsWith(delimiter, index)) {
      // A single * must not be the start of a ** pair.
      if (delimiter === '*' && text[index + 1] === '*') {
        index++
        continue
      }
      return index
    }
  }

  return -1
}

export function parseInline(text: string): RichNode[] {
  const nodes: RichNode[] = []
  let buffer = ''

  function flush() {
    if (buffer) {
      nodes.push({ type: 'text', value: buffer })
      buffer = ''
    }
  }

  for (let index = 0; index < text.length; index++) {
    const char = text[index]

    if (char === '\\' && index + 1 < text.length) {
      buffer += text[index + 1]
      index++
      continue
    }

    const pair = text.slice(index, index + 2)
    if (pair === '**' || pair === '__') {
      const close = findClosing(text, index + 2, pair)
      if (close > index + 2) {
        flush()
        nodes.push({
          type: pair === '**' ? 'bold' : 'underline',
          children: parseInline(text.slice(index + 2, close)),
        })
        index = close + 1
        continue
      }
    }

    if (char === '*' && text[index + 1] !== '*') {
      const close = findClosing(text, index + 1, '*')
      if (close > index + 1) {
        flush()
        nodes.push({ type: 'italic', children: parseInline(text.slice(index + 1, close)) })
        index = close
        continue
      }
    }

    if (char === '[') {
      const labelEnd = findClosing(text, index + 1, '](')
      if (labelEnd > index + 1) {
        const hrefEnd = text.indexOf(')', labelEnd + 2)
        const href = hrefEnd > 0 ? text.slice(labelEnd + 2, hrefEnd) : ''
        if (href && isSafeHref(href) && !/\s/.test(href)) {
          flush()
          nodes.push({ type: 'link', href, children: parseInline(text.slice(index + 1, labelEnd)) })
          index = hrefEnd
          continue
        }
      }
    }

    buffer += char
  }

  flush()
  return nodes
}

export function escapeRichText(text: string) {
  return text.replace(/[\\*_[]/g, (char) => `\\${char}`)
}

export function richNodesToPlain(nodes: RichNode[]): string {
  return nodes
    .map((node) => (node.type === 'text' ? node.value : richNodesToPlain(node.children)))
    .join('')
}

/** The text without markup, e.g. for counts or one-line previews. */
export function stripRichText(text: string) {
  return text
    .split('\n')
    .map((line) => richNodesToPlain(parseInline(line.replace(/^- /, ''))))
    .join('\n')
}

export type RichBlock = { type: 'paragraph'; lines: string[] } | { type: 'list'; items: string[] }

export function parseBlocks(text: string): RichBlock[] {
  const blocks: RichBlock[] = []

  for (const line of text.replace(/\r/g, '').split('\n')) {
    const last = blocks[blocks.length - 1]

    if (line.startsWith('- ')) {
      if (last?.type === 'list') {
        last.items.push(line.slice(2))
      } else {
        blocks.push({ type: 'list', items: [line.slice(2)] })
      }
    } else if (!line.trim()) {
      blocks.push({ type: 'paragraph', lines: [] })
    } else if (last?.type === 'paragraph' && last.lines.length > 0) {
      last.lines.push(line)
    } else {
      blocks.push({ type: 'paragraph', lines: [line] })
    }
  }

  return blocks.filter((block) => (block.type === 'list' ? block.items.length : block.lines.length))
}

/* ------------------------- HTML for the editor --------------------------- */

function escapeHtml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function nodesToHtml(nodes: RichNode[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case 'text':
          return escapeHtml(node.value)
        case 'bold':
          return `<b>${nodesToHtml(node.children)}</b>`
        case 'italic':
          return `<i>${nodesToHtml(node.children)}</i>`
        case 'underline':
          return `<u>${nodesToHtml(node.children)}</u>`
        case 'link':
          return `<a href="${escapeHtml(node.href)}">${nodesToHtml(node.children)}</a>`
      }
    })
    .join('')
}

/** Editor HTML for block text (paragraph lines and lists). */
export function blockMarkupToHtml(text: string) {
  const lines = text.replace(/\r/g, '').split('\n')
  let html = ''
  let listOpen = false

  for (const line of lines) {
    if (line.startsWith('- ')) {
      if (!listOpen) {
        html += '<ul>'
        listOpen = true
      }
      html += `<li>${nodesToHtml(parseInline(line.slice(2))) || '<br>'}</li>`
      continue
    }

    if (listOpen) {
      html += '</ul>'
      listOpen = false
    }
    html += `<div>${nodesToHtml(parseInline(line)) || '<br>'}</div>`
  }

  if (listOpen) {
    html += '</ul>'
  }

  return html
}

/** Editor HTML for a bullet list (one string per item). */
export function listMarkupToHtml(items: string[]) {
  const lis = (items.length ? items : ['']).map(
    (item) => `<li>${nodesToHtml(parseInline(item)) || '<br>'}</li>`,
  )
  return `<ul>${lis.join('')}</ul>`
}

/** Old entries stored bullets as an array; as block markup they are a list. */
export function bulletsToDescription(bullets: string[]) {
  return bullets
    .map((bullet) => bullet.trim())
    .filter(Boolean)
    .map((bullet) => `- ${bullet}`)
    .join('\n')
}

/** "3 points · 1 paragraph" style summary of a description. */
export function describeDescription(text: string) {
  const blocks = parseBlocks(text)
  const points = blocks.reduce((total, block) => total + (block.type === 'list' ? block.items.length : 0), 0)
  const paragraphs = blocks.filter((block) => block.type === 'paragraph').length
  return [
    points ? `${points} point${points === 1 ? '' : 's'}` : '',
    paragraphs ? `${paragraphs} paragraph${paragraphs === 1 ? '' : 's'}` : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

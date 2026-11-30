import React from 'react'
import { parseBlocks, parseInline, type RichNode } from './richTextMarkup'

/** React rendering of the rich-text markup (see richTextMarkup.ts). */

/* ----------------------------- React rendering ---------------------------- */

function renderNodes(nodes: RichNode[], keyPrefix: string): React.ReactNode[] {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`

    switch (node.type) {
      case 'text':
        return <React.Fragment key={key}>{node.value}</React.Fragment>
      case 'bold':
        return <strong key={key}>{renderNodes(node.children, key)}</strong>
      case 'italic':
        return <em key={key}>{renderNodes(node.children, key)}</em>
      case 'underline':
        return <u key={key}>{renderNodes(node.children, key)}</u>
      case 'link':
        return (
          <a key={key} href={node.href} target="_blank" rel="noopener noreferrer">
            {renderNodes(node.children, key)}
          </a>
        )
    }
  })
}

/** One line of formatted text (a bullet, a title…). */
export function RichInline({ text }: { text: string }) {
  return <>{renderNodes(parseInline(text), 'r')}</>
}

/** Multi-paragraph formatted text with optional bullet lists (a summary). */
export function RichTextBlock({ text, className }: { text: string; className?: string }) {
  const blocks = parseBlocks(text)

  return (
    <div className={className}>
      {blocks.map((block, blockIndex) =>
        block.type === 'list' ? (
          <ul key={blockIndex}>
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{renderNodes(parseInline(item), `${blockIndex}-${itemIndex}`)}</li>
            ))}
          </ul>
        ) : (
          <p key={blockIndex}>
            {block.lines.map((line, lineIndex) => (
              <React.Fragment key={lineIndex}>
                {lineIndex > 0 ? <br /> : null}
                {renderNodes(parseInline(line), `${blockIndex}-${lineIndex}`)}
              </React.Fragment>
            ))}
          </p>
        ),
      )}
    </div>
  )
}


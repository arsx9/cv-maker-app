import { useLayoutEffect, useRef, useState } from 'react'
import { documentPageDimensions } from '../../lib/documents'
import { getResumeTemplate } from '../../templates/registry'
import { createSampleResume } from '../../templates/sampleResume'

const CSS_PX_PER_INCH = 96

/**
 * Renders a template with sample data at real size, scaled down to fit the
 * available width. `firstPageOnly` crops to one page (for thumbnails).
 */
export function TemplatePreviewFrame({
  templateKey,
  firstPageOnly = false,
}: {
  templateKey: string
  firstPageOnly?: boolean
}) {
  const template = getResumeTemplate(templateKey)
  const resume = createSampleResume(template.recommendedStyle)
  const page = documentPageDimensions[resume.styleSettings.pageSize]
  const pageWidth = page.width * CSS_PX_PER_INCH
  const pageHeight = page.height * CSS_PX_PER_INCH

  const outerRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.4)
  const [contentHeight, setContentHeight] = useState(pageHeight)

  useLayoutEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) {
      return
    }

    function measure() {
      setScale(outer!.clientWidth / pageWidth)
      setContentHeight(Math.max(inner!.scrollHeight, pageHeight))
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(outer)
    observer.observe(inner)
    return () => observer.disconnect()
  }, [pageWidth, pageHeight])

  const visibleHeight = (firstPageOnly ? pageHeight : contentHeight) * scale
  const Preview = template.Preview

  return (
    <div
      ref={outerRef}
      className={`template-frame${firstPageOnly ? ' template-frame-thumb' : ''}`}
      style={{ height: visibleHeight }}
      aria-hidden="true"
    >
      <div
        ref={innerRef}
        className="template-frame-page"
        style={{ width: pageWidth, transform: `scale(${scale})` }}
      >
        <Preview resume={resume} includeStyles />
      </div>
    </div>
  )
}

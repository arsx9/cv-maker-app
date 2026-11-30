import React from 'react'
import {
  documentFontStacks,
  documentPageDimensions,
  documentTypographyCssVars,
  getDocumentFontStylesheet,
} from '../../lib/documents'
import type { ResumeData, ResumeEntry, ResumeSectionId } from '../../lib/documents'
import { formatEntryHeading } from '../../lib/documents'
import { RichTextBlock } from '../../lib/richText'

/**
 * Single-column, plain-text layout built for applicant tracking systems:
 * no columns, tables, pills or icons, real text for every heading, and
 * skills written as comma-separated lists so parsers read them as words.
 */
export const atsCvStyles = `
.ats-cv-page {
  --accent-color: #243b63;
  --text-color: #1a1a1a;
  --muted-color: #4a4a4a;
  --page-width: 8.27in;
  --page-height: 11.69in;
  --page-padding-top: 0.5in;
  --page-padding-right: 0.5in;
  --page-padding-bottom: 0.5in;
  --page-padding-left: 0.5in;
  --page-font-family: Arial, "Liberation Sans", Helvetica, sans-serif;
  width: var(--page-width);
  min-height: var(--page-height);
  margin: 0 auto;
  background: #fff;
  color: var(--text-color);
  font-family: var(--page-font-family);
  font-size: var(--body-font-size, 10.5pt);
  font-weight: var(--body-font-weight, 400);
  line-height: 1.4;
  padding:
    var(--page-padding-top)
    var(--page-padding-right)
    var(--page-padding-bottom)
    var(--page-padding-left);
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.12);
  border-radius: 8px;
}

.ats-cv-page * {
  box-sizing: border-box;
}

.ats-cv-page p,
.ats-cv-page ul,
.ats-cv-page h1,
.ats-cv-page h2,
.ats-cv-page h3 {
  margin: 0;
}

.ats-cv-page a {
  color: inherit;
  text-decoration: none;
}

.ats-cv-page .ats-header {
  text-align: center;
  margin-bottom: 4pt;
  break-inside: avoid-page;
}

.ats-cv-page .ats-name {
  font-size: var(--name-font-size, 22pt);
  font-weight: var(--name-font-weight, 700);
  line-height: 1.15;
  color: var(--text-color);
}

.ats-cv-page .ats-headline {
  margin-top: 3pt;
  color: var(--accent-color);
  font-size: calc(var(--header-text-font-size, 10pt) * 1.15);
  font-weight: 700;
}

.ats-cv-page .ats-contact {
  margin-top: 3pt;
  color: var(--muted-color);
  font-size: var(--header-text-font-size, 10pt);
  font-weight: var(--header-text-font-weight, 400);
}

.ats-cv-page .ats-contact + .ats-contact {
  margin-top: 1pt;
}

.ats-cv-page .ats-sep {
  margin: 0 6px;
}

.ats-cv-page .ats-section {
  margin-top: 10pt;
}

.ats-cv-page .ats-section-title {
  font-size: var(--section-title-font-size, 12pt);
  font-weight: var(--section-title-font-weight, 700);
  color: var(--accent-color);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  border-bottom: 1.5px solid var(--accent-color);
  padding-bottom: 2pt;
  margin-bottom: 6pt;
  break-after: avoid-page;
}

.ats-cv-page .ats-summary {
  text-align: left;
}

.ats-cv-page .ats-summary p + p,
.ats-cv-page .ats-summary p + ul,
.ats-cv-page .ats-summary ul + p {
  margin-top: 4pt;
}

.ats-cv-page .ats-summary ul {
  margin: 3pt 0 0;
  padding-left: 14pt;
}

.ats-cv-page strong {
  font-weight: 700;
}

.ats-cv-page .ats-skill-line + .ats-skill-line {
  margin-top: 3pt;
}

.ats-cv-page .ats-skill-line strong {
  font-weight: 700;
}

.ats-cv-page .ats-entry + .ats-entry {
  margin-top: 7pt;
}

.ats-cv-page .ats-entry-header,
.ats-cv-page .ats-education-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
  break-inside: avoid-page;
  break-after: avoid-page;
}

.ats-cv-page .ats-entry-title {
  font-size: var(--subheading-font-size, 10.5pt);
  font-weight: var(--subheading-font-weight, 700);
}

.ats-cv-page .ats-entry-date {
  flex-shrink: 0;
  white-space: nowrap;
  font-size: calc(var(--subheading-font-size, 10.5pt) * 0.95);
  font-weight: 700;
  color: #333;
}

.ats-cv-page .ats-entry-subtitle {
  margin-top: 1pt;
  color: var(--muted-color);
  font-style: italic;
  break-after: avoid-page;
}

.ats-cv-page .ats-entry-body ul {
  list-style: none;
  padding-left: 0;
  margin-top: 3pt;
}

.ats-cv-page .ats-entry-body li {
  position: relative;
  padding-left: 13pt;
  break-inside: avoid-page;
}

.ats-cv-page .ats-entry-body li + li {
  margin-top: 2pt;
}

.ats-cv-page .ats-entry-body p {
  margin-top: 3pt;
}

.ats-cv-page .ats-entry-body ul + p,
.ats-cv-page .ats-entry-body p + ul {
  margin-top: 3pt;
}

.ats-cv-page .ats-entry-body li::before {
  content: "\\2022";
  position: absolute;
  left: 3pt;
  color: var(--accent-color);
}

@media print {
  .ats-cv-page {
    width: 100%;
    max-width: 100%;
    min-height: auto;
    margin: 0;
    padding: 0;
    box-shadow: none;
    border-radius: 0;
  }
}

@media screen and (max-width: 820px) {
  .ats-cv-page {
    width: 100%;
    min-height: auto;
    box-shadow: none;
    padding: 24px 18px;
  }

  .ats-cv-page .ats-entry-header,
  .ats-cv-page .ats-education-row {
    flex-direction: column;
    gap: 2px;
  }
}
`

type AtsCvPreviewProps = {
  resume: ResumeData
  includeStyles?: boolean
}

function joinWithSeparators(parts: React.ReactNode[]) {
  return parts.map((part, index) => (
    <React.Fragment key={index}>
      {index > 0 ? <span className="ats-sep">|</span> : null}
      {part}
    </React.Fragment>
  ))
}

function renderEntry(entry: ResumeEntry) {

  return (
    <div className="ats-entry" key={entry.id}>
      <div className="ats-entry-header">
        <h3 className="ats-entry-title">{formatEntryHeading(entry)}</h3>
        {entry.date ? <span className="ats-entry-date">{entry.date}</span> : null}
      </div>
      {entry.subtitle ? <p className="ats-entry-subtitle">{entry.subtitle}</p> : null}
      {entry.description.trim() ? (
        <RichTextBlock className="ats-entry-body" text={entry.description} />
      ) : null}
    </div>
  )
}

export function AtsCvPreview({ resume, includeStyles = false }: AtsCvPreviewProps) {
  const { personal, styleSettings } = resume
  const pageSize = documentPageDimensions[styleSettings.pageSize]
  const gutterSplit = styleSettings.gutter / 2
  const pageStyle = {
    '--accent-color': styleSettings.accentColor,
    '--page-width': `${pageSize.width}in`,
    '--page-height': `${pageSize.height}in`,
    '--page-padding-top': `${styleSettings.margins.top}in`,
    '--page-padding-right': `${styleSettings.margins.right + gutterSplit}in`,
    '--page-padding-bottom': `${styleSettings.margins.bottom}in`,
    '--page-padding-left': `${styleSettings.margins.left + gutterSplit}in`,
    '--page-font-family': documentFontStacks[styleSettings.fontFamily],
    ...documentTypographyCssVars(styleSettings.typography),
  } as React.CSSProperties

  const contactParts: React.ReactNode[] = []
  if (personal.location) contactParts.push(personal.location)
  if (personal.phone) {
    contactParts.push(<a href={`tel:${personal.phone.replace(/\s+/g, '')}`}>{personal.phone}</a>)
  }
  if (personal.email) {
    contactParts.push(<a href={`mailto:${personal.email}`}>{personal.email}</a>)
  }

  const linkParts = personal.links
    .filter((link) => link.label || link.url)
    .map((link) =>
      link.url ? (
        <a href={link.url} target="_blank" rel="noopener noreferrer">
          {link.label || link.url}
        </a>
      ) : (
        link.label
      ),
    )

  const educationLine = [resume.education.degree, resume.education.institution]
    .filter(Boolean)
    .join(', ')

  const sectionContent: Record<ResumeSectionId, React.ReactNode> = {
    summary: (
      <section className="ats-section" key="summary">
        <h2 className="ats-section-title">{resume.sectionTitles.summary}</h2>
        <RichTextBlock className="ats-summary" text={resume.summary} />
      </section>
    ),
    workExperience: (
      <section className="ats-section" key="workExperience">
        <h2 className="ats-section-title">{resume.sectionTitles.workExperience}</h2>
        {resume.workExperience.map(renderEntry)}
      </section>
    ),
    selectedProjects: (
      <section className="ats-section" key="selectedProjects">
        <h2 className="ats-section-title">{resume.sectionTitles.selectedProjects}</h2>
        {resume.selectedProjects.map(renderEntry)}
      </section>
    ),
    achievements: (
      <section className="ats-section" key="achievements">
        <h2 className="ats-section-title">{resume.sectionTitles.achievements}</h2>
        {resume.achievements.map(renderEntry)}
      </section>
    ),
    skills: (
      <section className="ats-section" key="skills">
        <h2 className="ats-section-title">{resume.sectionTitles.skills}</h2>
        {resume.skillGroups
          .filter((group) => group.items.length > 0)
          .map((group) => (
            <p className="ats-skill-line" key={group.id}>
              {group.label ? <strong>{group.label}: </strong> : null}
              {group.items.join(', ')}
            </p>
          ))}
      </section>
    ),
    tools: (
      <section className="ats-section" key="tools">
        <h2 className="ats-section-title">{resume.sectionTitles.tools}</h2>
        <p className="ats-skill-line">{resume.tools.join(', ')}</p>
      </section>
    ),
    education: (
      <section className="ats-section" key="education">
        <h2 className="ats-section-title">{resume.sectionTitles.education}</h2>
        <div className="ats-education-row">
          <h3 className="ats-entry-title">{educationLine}</h3>
          {resume.education.date ? (
            <span className="ats-entry-date">{resume.education.date}</span>
          ) : null}
        </div>
      </section>
    ),
  }

  const visibleSections = resume.sectionOrder.filter(
    (sectionId) => !resume.hiddenSections.includes(sectionId),
  )
  const fontStylesheet = getDocumentFontStylesheet(styleSettings.fontFamily)

  return (
    <>
      {fontStylesheet ? <link rel="stylesheet" href={fontStylesheet} /> : null}
      {includeStyles ? <style>{atsCvStyles}</style> : null}
      <main className="ats-cv-page" style={pageStyle}>
        <header className="ats-header">
          <h1 className="ats-name">{personal.fullName}</h1>
          {personal.headline ? <p className="ats-headline">{personal.headline}</p> : null}
          {contactParts.length > 0 ? (
            <p className="ats-contact">{joinWithSeparators(contactParts)}</p>
          ) : null}
          {linkParts.length > 0 ? (
            <p className="ats-contact">{joinWithSeparators(linkParts)}</p>
          ) : null}
        </header>

        {visibleSections.map((sectionId) => sectionContent[sectionId])}
      </main>
    </>
  )
}

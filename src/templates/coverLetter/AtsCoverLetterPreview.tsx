import React from 'react'
import {
  documentFontStacks,
  documentPageDimensions,
  getDocumentFontStylesheet,
} from '../../lib/documents'
import type { CoverLetterData } from '../../lib/documents'

/**
 * The one cover-letter layout: a business letter in a single column with a
 * name/title header and one coloured contact line. No photo, icons, tables,
 * columns or background graphics, and every line is real text, so applicant
 * tracking systems read it cleanly. Colour and font follow the letter's look.
 */
export const atsCoverLetterStyles = `
.ats-cover-letter {
  --accent-color: #1f4e9c;
  --page-font-family: Arial, "Liberation Sans", Helvetica, sans-serif;
  --page-width: 8.27in;
  --page-height: 11.69in;
  --page-padding-top: 0.75in;
  --page-padding-right: 0.85in;
  --page-padding-bottom: 0.75in;
  --page-padding-left: 0.85in;
  width: var(--page-width);
  min-height: var(--page-height);
  margin: 0 auto;
  padding:
    var(--page-padding-top)
    var(--page-padding-right)
    var(--page-padding-bottom)
    var(--page-padding-left);
  background: #fff;
  color: #1f1f1f;
  font-family: var(--page-font-family);
  font-size: 10.5pt;
  line-height: 1.5;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.12);
  border-radius: 8px;
}

.ats-cover-letter * {
  box-sizing: border-box;
}

.ats-cover-letter p,
.ats-cover-letter h1 {
  margin: 0;
}

.ats-cover-letter a {
  color: inherit;
  text-decoration: none;
}

.ats-cover-letter .acl-header {
  margin-bottom: 22pt;
}

.ats-cover-letter .acl-name {
  font-size: 21pt;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.01em;
  color: #111;
}

.ats-cover-letter .acl-title {
  margin-top: 3pt;
  font-size: 11.5pt;
  color: #444;
}

.ats-cover-letter .acl-contact {
  margin-top: 6pt;
  font-size: 9.5pt;
  color: var(--accent-color);
}

.ats-cover-letter .acl-sep {
  margin: 0 7px;
  color: #b5b5b5;
}

.ats-cover-letter .acl-date {
  margin-bottom: 12pt;
  color: #555;
}

.ats-cover-letter .acl-recipient {
  margin-bottom: 14pt;
}

.ats-cover-letter .acl-company {
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #111;
}

.ats-cover-letter .acl-subject {
  margin-bottom: 12pt;
  font-weight: 700;
}

.ats-cover-letter .acl-greeting {
  margin-bottom: 10pt;
}

.ats-cover-letter .acl-paragraph {
  margin-bottom: 9pt;
  white-space: pre-line;
  orphans: 3;
  widows: 3;
}

.ats-cover-letter .acl-closing {
  margin-top: 12pt;
  break-inside: avoid-page;
}

.ats-cover-letter .acl-signature {
  margin-top: 2pt;
}

@media print {
  .ats-cover-letter {
    width: 100%;
    min-height: auto;
    padding: 0;
    box-shadow: none;
    border-radius: 0;
  }
}

@media screen and (max-width: 820px) {
  .ats-cover-letter {
    width: 100%;
    min-height: auto;
    padding: 28px 22px;
    box-shadow: none;
  }
}
`

type AtsCoverLetterPreviewProps = {
  coverLetter: CoverLetterData
  includeStyles?: boolean
}

export function AtsCoverLetterPreview({
  coverLetter,
  includeStyles = false,
}: AtsCoverLetterPreviewProps) {
  const { styleSettings } = coverLetter
  const pageSize = documentPageDimensions[styleSettings.pageSize]
  const pageStyle = {
    '--accent-color': styleSettings.accentColor,
    '--page-font-family': documentFontStacks[styleSettings.fontFamily],
    '--page-width': `${pageSize.width}in`,
    '--page-height': `${pageSize.height}in`,
    '--page-padding-top': `${styleSettings.margins.top}in`,
    '--page-padding-right': `${styleSettings.margins.right}in`,
    '--page-padding-bottom': `${styleSettings.margins.bottom}in`,
    '--page-padding-left': `${styleSettings.margins.left}in`,
  } as React.CSSProperties
  const fontStylesheet = getDocumentFontStylesheet(styleSettings.fontFamily)

  const contactParts: React.ReactNode[] = []
  if (coverLetter.senderLocation) contactParts.push(coverLetter.senderLocation)
  if (coverLetter.senderPhone) contactParts.push(coverLetter.senderPhone)
  if (coverLetter.senderEmail) {
    contactParts.push(<a href={`mailto:${coverLetter.senderEmail}`}>{coverLetter.senderEmail}</a>)
  }
  for (const link of coverLetter.senderLinks) {
    if (link.label || link.url) {
      contactParts.push(
        link.url ? (
          <a href={link.url} target="_blank" rel="noopener noreferrer">
            {link.label || link.url}
          </a>
        ) : (
          link.label
        ),
      )
    }
  }

  const recipientLines = [
    coverLetter.recipientName,
    coverLetter.recipientTitle,
    ...coverLetter.recipientAddress.split('\n'),
  ]
    .map((line) => line.trim())
    .filter(Boolean)

  const paragraphs = coverLetter.paragraphs.filter((paragraph) => paragraph.trim())

  return (
    <>
      {fontStylesheet ? <link rel="stylesheet" href={fontStylesheet} /> : null}
      {includeStyles ? <style>{atsCoverLetterStyles}</style> : null}
      <main className="ats-cover-letter" style={pageStyle}>
        <header className="acl-header">
          <h1 className="acl-name">{coverLetter.senderName}</h1>
          {coverLetter.senderTitle ? <p className="acl-title">{coverLetter.senderTitle}</p> : null}
          {contactParts.length > 0 ? (
            <p className="acl-contact">
              {contactParts.map((part, index) => (
                <React.Fragment key={index}>
                  {index > 0 ? <span className="acl-sep">|</span> : null}
                  {part}
                </React.Fragment>
              ))}
            </p>
          ) : null}
        </header>

        {coverLetter.date ? <p className="acl-date">{coverLetter.date}</p> : null}

        {coverLetter.recipientCompany || recipientLines.length > 0 ? (
          <div className="acl-recipient">
            {coverLetter.recipientCompany ? (
              <p className="acl-company">{coverLetter.recipientCompany}</p>
            ) : null}
            {recipientLines.map((line, index) => (
              <p key={index}>{line}</p>
            ))}
          </div>
        ) : null}

        {coverLetter.subject ? <p className="acl-subject">{coverLetter.subject}</p> : null}
        {coverLetter.greeting ? <p className="acl-greeting">{coverLetter.greeting}</p> : null}

        {paragraphs.map((paragraph, index) => (
          <p className="acl-paragraph" key={index}>
            {paragraph}
          </p>
        ))}

        <div className="acl-closing">
          {coverLetter.closing ? <p>{coverLetter.closing}</p> : null}
          {coverLetter.signature ? <p className="acl-signature">{coverLetter.signature}</p> : null}
        </div>
      </main>
    </>
  )
}

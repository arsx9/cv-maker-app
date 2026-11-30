import React from 'react'
import { documentPageDimensions } from '../../lib/documents'
import type { CoverLetterData } from '../../lib/documents'

/**
 * The one cover-letter layout: a plain business letter in a single column.
 * Black Arial text, no colours, icons, tables or columns, and every line is
 * real text, so applicant tracking systems read it cleanly.
 */
export const atsCoverLetterStyles = `
.ats-cover-letter {
  --page-width: 8.27in;
  --page-height: 11.69in;
  --page-padding-top: 0.85in;
  --page-padding-right: 0.9in;
  --page-padding-bottom: 0.85in;
  --page-padding-left: 0.9in;
  width: var(--page-width);
  min-height: var(--page-height);
  margin: 0 auto;
  padding:
    var(--page-padding-top)
    var(--page-padding-right)
    var(--page-padding-bottom)
    var(--page-padding-left);
  background: #fff;
  color: #1a1a1a;
  font-family: Arial, "Liberation Sans", Helvetica, sans-serif;
  font-size: 10.5pt;
  line-height: 1.45;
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

.ats-cover-letter .acl-name {
  font-size: 18pt;
  font-weight: 700;
  line-height: 1.2;
}

.ats-cover-letter .acl-contact {
  margin-top: 4pt;
  font-size: 10pt;
  color: #444;
}

.ats-cover-letter .acl-sep {
  margin: 0 6px;
}

.ats-cover-letter .acl-rule {
  height: 0;
  margin: 10pt 0 14pt;
  border: 0;
  border-top: 1px solid #1a1a1a;
}

.ats-cover-letter .acl-date {
  margin-bottom: 12pt;
}

.ats-cover-letter .acl-recipient {
  margin-bottom: 12pt;
}

.ats-cover-letter .acl-subject {
  margin-bottom: 12pt;
  font-weight: 700;
}

.ats-cover-letter .acl-greeting {
  margin-bottom: 10pt;
}

.ats-cover-letter .acl-paragraph {
  margin-bottom: 8pt;
  white-space: pre-line;
  orphans: 3;
  widows: 3;
}

.ats-cover-letter .acl-closing {
  margin-top: 12pt;
  break-inside: avoid-page;
}

.ats-cover-letter .acl-signature {
  margin-top: 22pt;
  font-weight: 700;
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
    '--page-width': `${pageSize.width}in`,
    '--page-height': `${pageSize.height}in`,
    '--page-padding-top': `${styleSettings.margins.top}in`,
    '--page-padding-right': `${styleSettings.margins.right}in`,
    '--page-padding-bottom': `${styleSettings.margins.bottom}in`,
    '--page-padding-left': `${styleSettings.margins.left}in`,
  } as React.CSSProperties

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
    coverLetter.recipientCompany,
    ...coverLetter.recipientAddress.split('\n'),
  ]
    .map((line) => line.trim())
    .filter(Boolean)

  const paragraphs = coverLetter.paragraphs.filter((paragraph) => paragraph.trim())

  return (
    <>
      {includeStyles ? <style>{atsCoverLetterStyles}</style> : null}
      <main className="ats-cover-letter" style={pageStyle}>
        <header>
          <h1 className="acl-name">{coverLetter.senderName}</h1>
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
        <hr className="acl-rule" />

        {coverLetter.date ? <p className="acl-date">{coverLetter.date}</p> : null}

        {recipientLines.length > 0 ? (
          <p className="acl-recipient">
            {recipientLines.map((line, index) => (
              <React.Fragment key={index}>
                {index > 0 ? <br /> : null}
                {line}
              </React.Fragment>
            ))}
          </p>
        ) : null}

        {coverLetter.subject ? <p className="acl-subject">Re: {coverLetter.subject}</p> : null}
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

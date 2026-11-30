import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, getCoverLetterPdfUrl } from '../../lib/api'
import {
  coverLetterLookFromResume,
  coverLetterSenderFromResume,
  defaultCoverLetterLook,
  normalizeCoverLetterData,
} from '../../lib/defaults'
import type {
  CoverLetterData,
  CoverLetterRecord,
  ResumeListItem,
} from '../../lib/documents'
import {
  documentFontOptions,
  documentPageDimensions,
  documentPageSizeOptions,
} from '../../lib/documents'
import { AtsCoverLetterPreview } from '../../templates/coverLetter/AtsCoverLetterPreview'
import { CvEditorShell, CvPanel } from '../shared/CvEditorShell'
import { EnvelopeIcon } from '../shared/icons'
import { LinksEditor } from '../shared/resumeEditors'
import { TagInputEditor } from '../shared/TagInputEditor'
import { useAutosave } from '../shared/useAutosave'
import { confirmDialog, toast } from '../shared/feedback'

const TYPING_DELAY = 800

const tabs = [
  { key: 'letter', label: 'Letter' },
  { key: 'recipient', label: 'Recipient' },
  { key: 'sender', label: 'Sender' },
  { key: 'design', label: 'Design' },
]

type TextField = Exclude<
  {
    [K in keyof CoverLetterData]: CoverLetterData[K] extends string ? K : never
  }[keyof CoverLetterData],
  undefined
>

export function CoverLetterEditorPage() {
  const { id } = useParams()
  const [letter, setLetter] = useState<CoverLetterRecord | null>(null)
  const [resumes, setResumes] = useState<ResumeListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) {
      return
    }

    const letterId = id
    let ignore = false

    async function load() {
      try {
        setIsLoading(true)
        const [nextLetter, nextResumes] = await Promise.all([
          api.getCoverLetter(letterId),
          api.getResumes(),
        ])

        if (!ignore) {
          setLetter({ ...nextLetter, tags: nextLetter.tags ?? [] })
          setResumes(nextResumes)
          setError(null)
        }
      } catch (loadError) {
        if (!ignore) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load cover letter.')
        }
      } finally {
        if (!ignore) {
          setIsLoading(false)
        }
      }
    }

    void load()

    return () => {
      ignore = true
    }
  }, [id])

  if (isLoading) {
    return <div className="empty-card">Loading cover letter…</div>
  }

  if (!letter) {
    return <div className="alert alert-danger">{error ?? 'Cover letter not found.'}</div>
  }

  return <CoverLetterEditor key={letter.id} letter={letter} resumes={resumes} />
}

function CoverLetterEditor({
  letter,
  resumes,
}: {
  letter: CoverLetterRecord
  resumes: ResumeListItem[]
}) {
  const navigate = useNavigate()
  const [draft, setDraft] = useState<CoverLetterRecord>(() => ({
    ...letter,
    data: normalizeCoverLetterData(letter.data),
  }))
  const [tab, setTab] = useState('letter')
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [overflowLines, setOverflowLines] = useState(0)
  const previewRef = useRef<HTMLDivElement>(null)
  const { saveState, queue } = useAutosave<CoverLetterRecord>(
    (next) =>
      api.updateCoverLetter(next.id, {
        title: next.title.trim() || 'Untitled letter',
        tags: next.tags,
        linkedResumeId: next.linkedResumeId,
        data: next.data,
      }),
    setError,
  )

  const data = draft.data

  // Measure the live preview: does the letter still fit on one page?
  useLayoutEffect(() => {
    const page = previewRef.current?.querySelector<HTMLElement>('.ats-cover-letter')
    if (!page) {
      return
    }

    const pageHeight = documentPageDimensions[data.styleSettings.pageSize].height * 96

    function measure() {
      const lineHeight = parseFloat(getComputedStyle(page!).lineHeight) || 21
      const extra = page!.scrollHeight - pageHeight
      setOverflowLines(extra > 2 ? Math.ceil(extra / lineHeight) : 0)
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(page)
    return () => observer.disconnect()
  }, [data])

  function commit(next: CoverLetterRecord, delay = 0) {
    // Normalising keeps styleSettings in step with the look and page size.
    const normalized = { ...next, data: normalizeCoverLetterData(next.data) }
    setDraft(normalized)
    setError(null)
    queue(normalized, delay)
  }

  function updateData(patch: Partial<CoverLetterData>, delay = 0) {
    commit({ ...draft, data: { ...data, ...patch } }, delay)
  }

  function textField(field: TextField, label: string, options: { placeholder?: string; full?: boolean } = {}) {
    return (
      <label className={`field-block${options.full ? ' field-block-full' : ''}`} key={field}>
        <span>{label}</span>
        <input
          className="form-control"
          value={data[field]}
          placeholder={options.placeholder}
          onChange={(event) => updateData({ [field]: event.target.value }, TYPING_DELAY)}
        />
      </label>
    )
  }

  async function fillSenderFrom(resumeId: string) {
    if (!resumeId) {
      return
    }

    try {
      const resume = await api.getResume(resumeId)
      // Only the sender block comes from the CV; the letter itself is kept.
      commit({
        ...draft,
        linkedResumeId: resumeId,
        data: { ...data, ...coverLetterSenderFromResume(resume.data) },
      })
      toast.success(`Sender details filled from "${resume.title}".`)
    } catch (fillError) {
      setError(fillError instanceof Error ? fillError.message : 'Could not load that CV.')
    }
  }

  async function matchLookOf(resumeId: string) {
    if (!resumeId) {
      return
    }

    try {
      const resume = await api.getResume(resumeId)
      updateData({ look: coverLetterLookFromResume(resume.data, resumeId) })
      toast.success(`Colour and font now match "${resume.title}".`)
    } catch (matchError) {
      setError(matchError instanceof Error ? matchError.message : 'Could not load that CV.')
    }
  }

  async function handleCopyText() {
    if (await copyToClipboard(coverLetterToPlainText(data))) {
      toast.success('Letter copied as plain text, ready to paste into an application form.')
    } else {
      setError('Your browser blocked copying. Select the text in the preview and copy it instead.')
    }
  }

  async function handleDelete() {
    const confirmed = await confirmDialog({
      title: 'Delete this cover letter?',
      message: `"${draft.title}" will be removed permanently. This can't be undone.`,
      confirmLabel: 'Delete letter',
      tone: 'danger',
    })
    if (!confirmed) {
      return
    }

    try {
      setIsBusy(true)
      await api.deleteCoverLetter(draft.id)
      toast.success('Cover letter deleted.')
      navigate('/cover-letters')
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Failed to delete cover letter.')
      setIsBusy(false)
    }
  }

  const words = data.paragraphs.join(' ').split(/\s+/).filter(Boolean).length
  const linkedResume = resumes.find((resume) => resume.id === draft.linkedResumeId)
  const lookSource = resumes.find((resume) => resume.id === data.look.sourceResumeId)
  // Changed by hand (or matched to a CV that no longer exists).
  const isCustomLook =
    !lookSource &&
    (data.look.accentColor !== defaultCoverLetterLook.accentColor ||
      data.look.fontFamily !== defaultCoverLetterLook.fontFamily)

  return (
    <CvEditorShell
      documentNoun="letter"
      icon={<EnvelopeIcon />}
      backTo="/cover-letters"
      backLabel="Cover letters"
      eyebrow={linkedResume ? `Cover letter · sender from "${linkedResume.title}"` : 'Cover letter'}
      title={draft.title}
      onTitleChange={(title) => commit({ ...draft, title }, TYPING_DELAY)}
      meta={`${data.recipientCompany || 'No company yet'} · ${words} words`}
      saveState={saveState}
      pdfUrl={getCoverLetterPdfUrl(draft.id)}
      isBusy={isBusy}
      onDelete={() => void handleDelete()}
      error={error}
      extraActions={
        <button
          type="button"
          className="btn btn-outline-secondary"
          title="Copy the letter as plain text for application forms"
          onClick={() => void handleCopyText()}
        >
          Copy text
        </button>
      }
      tabs={tabs}
      activeTab={tab}
      onTabChange={setTab}
      previewTitle="ATS cover letter"
      previewBadge={
        <span className={`fit-badge${overflowLines > 0 ? ' fit-badge-over' : ''}`}>
          {overflowLines > 0
            ? `Over one page · trim about ${overflowLines} line${overflowLines === 1 ? '' : 's'}`
            : 'Fits on one page'}
        </span>
      }
      previewRef={previewRef}
      preview={<AtsCoverLetterPreview coverLetter={data} includeStyles />}
    >
      {tab === 'letter' ? (
        <>
          <CvPanel title="Opening">
            <div className="form-grid two-col">
              {textField('date', 'Date', { placeholder: '30 November 2026' })}
              {textField('greeting', 'Greeting', { placeholder: 'Dear Hiring Manager,' })}
              {textField('subject', 'Subject line', {
                placeholder: 'Senior Software Engineer application',
                full: true,
              })}
            </div>
          </CvPanel>

          <CvPanel
            title="Body"
            description="Three or four short paragraphs: why this role, your best proof, why this company, a clear close."
            aside={<WordCount paragraphs={data.paragraphs} />}
          >
            <div className="stack-gap">
              {data.paragraphs.map((paragraph, index) => (
                <div className="letter-paragraph" key={index}>
                  <div className="letter-paragraph-header">
                    <span>Paragraph {index + 1}</span>
                    <div className="profile-card-actions picker-actions">
                      <button
                        type="button"
                        className="profile-icon-btn"
                        title="Move up"
                        aria-label={`Move paragraph ${index + 1} up`}
                        disabled={index === 0}
                        onClick={() => {
                          const next = [...data.paragraphs]
                          ;[next[index - 1], next[index]] = [next[index]!, next[index - 1]!]
                          updateData({ paragraphs: next })
                        }}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="profile-icon-btn"
                        title="Move down"
                        aria-label={`Move paragraph ${index + 1} down`}
                        disabled={index === data.paragraphs.length - 1}
                        onClick={() => {
                          const next = [...data.paragraphs]
                          ;[next[index + 1], next[index]] = [next[index]!, next[index + 1]!]
                          updateData({ paragraphs: next })
                        }}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="profile-icon-btn profile-icon-btn-danger"
                        title="Remove paragraph"
                        aria-label={`Remove paragraph ${index + 1}`}
                        disabled={data.paragraphs.length === 1}
                        onClick={() =>
                          updateData({
                            paragraphs: data.paragraphs.filter((_, current) => current !== index),
                          })
                        }
                      >
                        ×
                      </button>
                    </div>
                  </div>
                  <textarea
                    className="form-control"
                    rows={5}
                    value={paragraph}
                    onChange={(event) =>
                      updateData(
                        {
                          paragraphs: data.paragraphs.map((current, currentIndex) =>
                            currentIndex === index ? event.target.value : current,
                          ),
                        },
                        TYPING_DELAY,
                      )
                    }
                  />
                </div>
              ))}
              <button
                type="button"
                className="btn btn-outline-primary entry-section-add-btn"
                onClick={() => updateData({ paragraphs: [...data.paragraphs, ''] })}
              >
                Add paragraph
              </button>
            </div>
          </CvPanel>

          <CvPanel title="Sign-off">
            <div className="form-grid two-col">
              {textField('closing', 'Closing', { placeholder: 'Sincerely,' })}
              {textField('signature', 'Signature', { placeholder: 'Your name' })}
            </div>
          </CvPanel>
        </>
      ) : null}

      {tab === 'recipient' ? (
        <CvPanel
          title="Recipient"
          description="The company name is printed in capitals above the recipient lines."
        >
          <div className="form-grid two-col">
            {textField('recipientCompany', 'Company', { placeholder: 'Deloitte', full: true })}
            {textField('recipientName', 'Name', { placeholder: 'Hiring Manager' })}
            {textField('recipientTitle', 'Their title / team', { placeholder: 'Engineering Team' })}
            <label className="field-block field-block-full">
              <span>Address (optional)</span>
              <textarea
                className="form-control"
                rows={3}
                value={data.recipientAddress}
                onChange={(event) => updateData({ recipientAddress: event.target.value }, TYPING_DELAY)}
              />
            </label>
          </div>
        </CvPanel>
      ) : null}

      {tab === 'sender' ? (
        <>
          <CvPanel
            title="Fill from a CV"
            description="Copies your name, title, contact details and signature. The letter text is not changed."
          >
            <div className="cv-source-row">
            <select
              className="form-select"
              aria-label="Fill sender details from a CV"
              value={linkedResume ? linkedResume.id : ''}
              onChange={(event) => void fillSenderFrom(event.target.value)}
            >
              <option value="">Choose a CV…</option>
              {resumes.map((resume) => (
                <option key={resume.id} value={resume.id}>
                  {resume.title}
                </option>
              ))}
            </select>
              {linkedResume ? (
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  title="Copy the details again, e.g. after editing that CV"
                  onClick={() => void fillSenderFrom(linkedResume.id)}
                >
                  Refill
                </button>
              ) : null}
            </div>
          </CvPanel>
          <CvPanel title="Your details">
            <div className="form-grid two-col">
              {textField('senderName', 'Name')}
              {textField('senderTitle', 'Title / headline', { placeholder: 'Senior Software Engineer' })}
              {textField('senderEmail', 'Email')}
              {textField('senderPhone', 'Phone')}
              {textField('senderLocation', 'Location', { full: true })}
            </div>
          </CvPanel>
          <CvPanel title="Links" description="Shown in the coloured contact line.">
            <LinksEditor
              links={data.senderLinks}
              onChange={(senderLinks) => updateData({ senderLinks }, TYPING_DELAY)}
            />
          </CvPanel>
        </>
      ) : null}

      {tab === 'design' ? (
        <>
          <CvPanel
            title="Look"
            description="One clean, ATS-friendly layout. Choose the contact-line colour and font, or copy both from a CV."
            aside={
              <button
                type="button"
                className="profile-link-btn"
                onClick={() => updateData({ look: { ...defaultCoverLetterLook } })}
              >
                Reset
              </button>
            }
          >
            <label className="field-block">
              <span>Match a CV&apos;s colour &amp; font</span>
              <select
                className="form-select"
                value={lookSource ? lookSource.id : ''}
                onChange={(event) => void matchLookOf(event.target.value)}
              >
                <option value="">{isCustomLook ? 'Custom colour & font' : 'Choose a CV…'}</option>
                {resumes.map((resume) => (
                  <option key={resume.id} value={resume.id}>
                    {resume.title}
                  </option>
                ))}
              </select>
            </label>
            <div className="form-grid two-col">
              <div className="field-block">
                <span>Accent colour</span>
                <div className="color-input-wrap">
                  <input
                    type="color"
                    className="form-control form-control-color"
                    aria-label="Accent colour"
                    value={data.look.accentColor}
                    onChange={(event) =>
                      updateData(
                        { look: { ...data.look, accentColor: event.target.value, sourceResumeId: null } },
                        TYPING_DELAY,
                      )
                    }
                  />
                  <input
                    className="form-control"
                    aria-label="Accent colour hex value"
                    defaultValue={data.look.accentColor}
                    key={data.look.accentColor}
                    onBlur={(event) => {
                      const value = event.target.value.trim()
                      if (/^#[0-9a-f]{6}$/i.test(value)) {
                        updateData({ look: { ...data.look, accentColor: value, sourceResumeId: null } })
                      }
                    }}
                  />
                </div>
              </div>
              <label className="field-block">
                <span>Font</span>
                <select
                  className="form-select"
                  value={data.look.fontFamily}
                  onChange={(event) =>
                    updateData({
                      look: {
                        ...data.look,
                        fontFamily: event.target.value as typeof data.look.fontFamily,
                        sourceResumeId: null,
                      },
                    })
                  }
                >
                  {documentFontOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-block">
                <span>Page size</span>
                <select
                  className="form-select"
                  value={data.styleSettings.pageSize}
                  onChange={(event) =>
                    updateData({
                      styleSettings: {
                        ...data.styleSettings,
                        pageSize: event.target.value === 'letter' ? 'letter' : 'a4',
                      },
                    })
                  }
                >
                  {documentPageSizeOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </CvPanel>
          <CvPanel title="Library tags" description="Only for finding this letter in your list; not printed.">
            <TagInputEditor
              label="Tags"
              placeholder="e.g. Deloitte, Remote"
              tags={draft.tags}
              onChange={(tags) => commit({ ...draft, tags })}
            />
          </CvPanel>
        </>
      ) : null}
    </CvEditorShell>
  )
}

/** Word count with the usual guidance for cover-letter length. */
function WordCount({ paragraphs }: { paragraphs: string[] }) {
  const words = paragraphs.join(' ').split(/\s+/).filter(Boolean).length
  const hint =
    words < 200 ? 'a little short' : words > 450 ? 'long: aim for 250–400' : 'a good length'

  return (
    <span className={`word-count${words > 450 || words < 200 ? ' word-count-warn' : ''}`}>
      {words} words · {hint}
    </span>
  )
}

/** The letter as plain text, for application forms with a text box. */
function coverLetterToPlainText(letter: CoverLetterData) {
  const contact = [
    letter.senderLocation,
    letter.senderPhone,
    letter.senderEmail,
    ...letter.senderLinks.map((link) => link.url || link.label),
  ]
    .filter(Boolean)
    .join(' | ')

  const recipient = [
    letter.recipientCompany,
    letter.recipientName,
    letter.recipientTitle,
    ...letter.recipientAddress.split('\n'),
  ]
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')

  return [
    [letter.senderName, letter.senderTitle, contact].filter(Boolean).join('\n'),
    letter.date,
    recipient,
    letter.subject,
    letter.greeting,
    ...letter.paragraphs.map((paragraph) => paragraph.trim()).filter(Boolean),
    [letter.closing, letter.signature].filter(Boolean).join('\n'),
  ]
    .filter(Boolean)
    .join('\n\n')
}

/** Clipboard API first, then the older copy command as a fallback. */
async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    try {
      return document.execCommand('copy')
    } finally {
      area.remove()
    }
  }
}

import type { ComponentType } from 'react'
import { defaultResumeStyleSettings } from '../lib/defaults'
import type {
  DocumentStyleSettings,
  ResumeData,
  ResumeTemplateKey,
} from '../lib/documents'
import { defaultDocumentTypography } from '../lib/documents'
import { AtsCvPreview, atsCvStyles } from './atsCv/AtsCvPreview'
import { ClassicCvPreview, classicCvStyles } from './classicCv/ClassicCvPreview'

export type ResumeTemplatePreviewProps = {
  resume: ResumeData
  includeStyles?: boolean
}

export type ResumeTemplateDefinition = {
  key: ResumeTemplateKey
  label: string
  description: string
  /** CSS injected into the live preview and the PDF document. */
  styles: string
  Preview: ComponentType<ResumeTemplatePreviewProps>
  /** Styling applied when the user switches to this template. */
  recommendedStyle: DocumentStyleSettings
}

export const resumeTemplates: ResumeTemplateDefinition[] = [
  {
    key: 'classic',
    label: 'Classic',
    description: 'Serif, small-caps headings and skill pills.',
    styles: classicCvStyles,
    Preview: ClassicCvPreview,
    recommendedStyle: defaultResumeStyleSettings,
  },
  {
    key: 'ats',
    label: 'ATS Professional',
    description:
      'Single column, plain text, comma-separated skills. Parses cleanly in applicant tracking systems.',
    styles: atsCvStyles,
    Preview: AtsCvPreview,
    recommendedStyle: {
      accentColor: '#243b63',
      fontFamily: 'arial',
      pageSize: 'a4',
      gutter: 0,
      margins: { top: 0.45, right: 0.5, bottom: 0.45, left: 0.5 },
      typography: {
        ...defaultDocumentTypography,
        nameSize: 22,
        headerTextSize: 10,
        sectionTitleSize: 12,
        subheadingSize: 10.5,
        bodySize: 10,
        tagSize: 10,
      },
    },
  },
]

export const resumeTemplateKeys = resumeTemplates.map((template) => template.key)

export function getResumeTemplate(key: string | null | undefined): ResumeTemplateDefinition {
  return resumeTemplates.find((template) => template.key === key) ?? resumeTemplates[0]
}

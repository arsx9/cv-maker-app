import { normalizeResumeData } from '../lib/defaults'
import type { DocumentStyleSettings, ResumeData } from '../lib/documents'

/** A fictional person used to show what each template looks like. */
export function createSampleResume(styleSettings: DocumentStyleSettings): ResumeData {
  return normalizeResumeData({
    personal: {
      fullName: 'Alex Morgan',
      headline: 'Senior Product Engineer | TypeScript & Node.js | SaaS Platforms',
      location: 'Berlin, Germany (open to remote)',
      phone: '+49 30 1234 5678',
      email: 'alex.morgan@example.com',
      links: [
        { id: 'sample-linkedin', label: 'linkedin.com/in/alexmorgan', url: 'https://linkedin.com/in/alexmorgan' },
        { id: 'sample-github', label: 'github.com/alexmorgan', url: 'https://github.com/alexmorgan' },
      ],
    },
    styleSettings,
    summary:
      'Product-minded engineer with **8+ years** building B2B SaaS. Strong in API design, data modelling and shipping customer-facing features end to end, from discovery to production.',
    sectionOrder: [
      'summary',
      'skills',
      'workExperience',
      'selectedProjects',
      'education',
      'achievements',
      'tools',
    ],
    sectionTitles: {
      summary: 'Summary',
      skills: 'Skills',
      workExperience: 'Experience',
      selectedProjects: 'Projects',
      education: 'Education',
    },
    hiddenSections: ['achievements', 'tools'],
    skillGroups: [
      { id: 'sample-backend', label: 'Backend', items: ['Node.js', 'TypeScript', 'PostgreSQL', 'REST & GraphQL'] },
      { id: 'sample-frontend', label: 'Frontend', items: ['React', 'Next.js', 'Tailwind CSS'] },
      { id: 'sample-cloud', label: 'Cloud', items: ['AWS', 'Docker', 'Terraform', 'CI/CD'] },
    ],
    workExperience: [
      {
        id: 'sample-work-1',
        title: 'Senior Product Engineer',
        company: 'Northwind Analytics',
        subtitle: 'Analytics SaaS · TypeScript, Node.js, PostgreSQL',
        date: '2022 – Present',
        description:
          'Lead engineer for the reporting product used by 400+ companies.\n- Rebuilt the report engine, cutting load times by **60%**\n- Designed the public API and its documentation\n- Mentored four engineers through promotion',
      },
      {
        id: 'sample-work-2',
        title: 'Software Engineer',
        company: 'Brightline Labs',
        subtitle: 'Agency · React, Node.js',
        date: '2018 – 2022',
        description:
          '- Delivered 12 client platforms from first sketch to launch\n- Introduced automated testing, reducing production bugs by a third',
      },
    ],
    selectedProjects: [
      {
        id: 'sample-project-1',
        title: 'OpenInvoice – Billing toolkit (open source)',
        subtitle: 'Maintainer · TypeScript',
        date: 'github.com/openinvoice',
        description: '- 2,000+ GitHub stars; used in production by several startups',
      },
    ],
    achievements: [],
    tools: [],
    education: {
      degree: 'B.Sc. Computer Science',
      institution: 'Technical University of Munich',
      date: '2014 – 2018',
    },
  })
}

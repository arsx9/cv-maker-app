import type {
  CoverLetterListItem,
  CoverLetterRecord,
  ProfileListItem,
  ProfileRecord,
  ResumeComposition,
  TemplateInfo,
  ResumeListItem,
  ResumeRecord,
} from './documents'

const API_BASE = import.meta.env.VITE_API_URL || '/api'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  })

  if (!response.ok) {
    let message = 'Something went wrong.'

    try {
      const payload = (await response.json()) as { error?: string }
      message = payload.error || message
    } catch {
      message = response.statusText || message
    }

    throw new Error(message)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export const api = {
  getResumes() {
    return request<ResumeListItem[]>('/resumes')
  },
  getResume(id: string) {
    return request<ResumeRecord>(`/resumes/${id}`)
  },
  createResume(options: { profileId?: string; templateKey?: string } = {}) {
    return request<ResumeRecord>('/resumes', {
      method: 'POST',
      body: JSON.stringify(options),
    })
  },
  duplicateResume(id: string) {
    return request<ResumeRecord>(`/resumes/${id}/duplicate`, { method: 'POST' })
  },
  updateResume(
    id: string,
    payload: Pick<ResumeRecord, 'title' | 'templateKey' | 'tags'> & {
      data?: ResumeRecord['data']
      composition?: ResumeComposition
    },
  ) {
    return request<ResumeRecord>(`/resumes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },
  deleteResume(id: string) {
    return request<void>(`/resumes/${id}`, { method: 'DELETE' })
  },
  getProfiles() {
    return request<ProfileListItem[]>('/profiles')
  },
  getProfile(id: string) {
    return request<ProfileRecord>(`/profiles/${id}`)
  },
  createProfile(
    options: {
      name?: string
      personal?: Partial<Omit<ProfileRecord['data']['personal'], 'links'>>
    } = {},
  ) {
    return request<ProfileRecord>('/profiles', {
      method: 'POST',
      body: JSON.stringify(options),
    })
  },
  updateProfile(id: string, payload: Pick<ProfileRecord, 'name' | 'data'>) {
    return request<ProfileRecord>(`/profiles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },
  deleteProfile(id: string) {
    return request<void>(`/profiles/${id}`, { method: 'DELETE' })
  },
  getTemplates() {
    return request<TemplateInfo[]>('/templates')
  },
  updateTemplate(key: string, payload: { name: string; description: string }) {
    return request<TemplateInfo[]>(`/templates/${key}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },
  resetTemplate(key: string) {
    return request<TemplateInfo[]>(`/templates/${key}`, { method: 'DELETE' })
  },
  getCoverLetters() {
    return request<CoverLetterListItem[]>('/cover-letters')
  },
  getCoverLetter(id: string) {
    return request<CoverLetterRecord>(`/cover-letters/${id}`)
  },
  createCoverLetter() {
    return request<CoverLetterRecord>('/cover-letters', { method: 'POST' })
  },
  updateCoverLetter(
    id: string,
    payload: Pick<CoverLetterRecord, 'title' | 'data' | 'linkedResumeId' | 'tags'>,
  ) {
    return request<CoverLetterRecord>(`/cover-letters/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },
  deleteCoverLetter(id: string) {
    return request<void>(`/cover-letters/${id}`, { method: 'DELETE' })
  },
}

export function getResumePdfUrl(id: string) {
  return `${API_BASE}/resumes/${id}/pdf`
}

export function getCoverLetterPdfUrl(id: string) {
  return `${API_BASE}/cover-letters/${id}/pdf`
}

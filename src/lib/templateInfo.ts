import { useEffect, useSyncExternalStore } from 'react'
import { resumeTemplates } from '../templates/registry'
import { api } from './api'
import type { TemplateInfo } from './documents'

/**
 * Template names the user has customised, shared by every screen. Until the
 * server answers, the built-in names are shown.
 */
const builtIn: TemplateInfo[] = resumeTemplates.map((template) => ({
  key: template.key,
  name: template.label,
  description: template.description,
  defaultName: template.label,
  defaultDescription: template.description,
  isCustomised: false,
}))

let snapshot: TemplateInfo[] = builtIn
let loadStarted = false
const listeners = new Set<() => void>()

export function setTemplateInfo(next: TemplateInfo[]) {
  snapshot = next
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function ensureLoaded() {
  if (loadStarted) {
    return
  }
  loadStarted = true
  api.getTemplates().then(setTemplateInfo, () => {
    // Keep the built-in names if the request fails; try again next time.
    loadStarted = false
  })
}

export function useTemplateInfo() {
  const templates = useSyncExternalStore(subscribe, () => snapshot)

  useEffect(ensureLoaded, [])

  function find(key: string | null | undefined) {
    return templates.find((template) => template.key === key) ?? templates[0]!
  }

  return {
    templates,
    getTemplateInfo: find,
    getTemplateName: (key: string | null | undefined) => find(key).name,
  }
}

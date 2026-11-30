import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import type { ProfileData, ProfileListItem, ProfileRecord } from '../../lib/documents'
import {
  buildImportPatch,
  getImportItems,
  importSectionNames,
  type ImportableSection,
} from './profileImport'

/**
 * Pick another profile and tick which of its items (skills, jobs, links…)
 * to copy into the current one. Copies get new ids, so later edits in one
 * profile never touch the other.
 */
export function ImportFromProfileDialog({
  section,
  target,
  profiles,
  onImport,
  onClose,
}: {
  section: ImportableSection
  target: ProfileData
  profiles: ProfileListItem[]
  onImport: (patch: Partial<ProfileData>, count: number) => void
  onClose: () => void
}) {
  const [sourceId, setSourceId] = useState(profiles[0]?.id ?? '')
  const [source, setSource] = useState<ProfileRecord | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)
  // Loading until the chosen profile has arrived (or failed).
  const isLoading = Boolean(sourceId) && source?.id !== sourceId && !error

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (!sourceId) {
      return
    }

    let ignore = false

    api.getProfile(sourceId).then(
      (profile) => {
        if (ignore) {
          return
        }
        setSource(profile)
        // Everything new is ticked by default.
        setSelected(
          new Set(
            getImportItems(section, profile.data, target)
              .filter((item) => !item.exists)
              .map((item) => item.id),
          ),
        )
      },
      (loadError) => {
        if (!ignore) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load that profile.')
        }
      },
    )

    return () => {
      ignore = true
    }
    // Only reload when the chosen profile changes, not on every edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceId, section])

  const items = source && !isLoading ? getImportItems(section, source.data, target) : []
  const available = items.filter((item) => !item.exists)
  const chosen = available.filter((item) => selected.has(item.id))
  const sectionName = importSectionNames[section]

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  return (
    <div className="ui-dialog-backdrop" onMouseDown={onClose}>
      <div
        className="ui-dialog import-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-dialog-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div>
          <h2 id="import-dialog-title" className="import-dialog-title">
            Import {sectionName}
          </h2>
          <p className="editor-copy">
            Copy {sectionName} from another profile. Copies are independent: editing them here never
            changes the other profile.
          </p>
        </div>

        <label className="field-block">
          <span>From profile</span>
          <select
            className="form-select"
            value={sourceId}
            onChange={(event) => {
              setError(null)
              setSourceId(event.target.value)
            }}
          >
            {profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.name}
              </option>
            ))}
          </select>
        </label>

        {error ? <div className="alert alert-danger">{error}</div> : null}

        <div className="import-list">
          {isLoading ? (
            <p className="editor-copy">Loading…</p>
          ) : items.length === 0 ? (
            <p className="editor-copy">That profile has no {sectionName} yet.</p>
          ) : (
            <>
              {available.length > 1 ? (
                <div className="import-list-toolbar">
                  <button
                    type="button"
                    className="profile-link-btn"
                    onClick={() => setSelected(new Set(available.map((item) => item.id)))}
                  >
                    Select all
                  </button>
                  <button type="button" className="profile-link-btn" onClick={() => setSelected(new Set())}>
                    Select none
                  </button>
                </div>
              ) : null}
              {items.map((item) => (
                <label
                  key={item.id}
                  className={`picker-row import-row${item.exists ? ' picker-row-excluded' : ''}`}
                >
                  <span className="picker-check">
                    <input
                      type="checkbox"
                      disabled={item.exists}
                      checked={!item.exists && selected.has(item.id)}
                      onChange={() => toggle(item.id)}
                    />
                    <span>
                      <strong>{item.label}</strong>
                      {item.exists ? (
                        <small>Already in this profile</small>
                      ) : item.meta ? (
                        <small>{item.meta}</small>
                      ) : null}
                    </span>
                  </span>
                </label>
              ))}
            </>
          )}
        </div>

        <div className="ui-dialog-actions">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!source || chosen.length === 0}
            onClick={() => {
              if (source) {
                onImport(
                  buildImportPatch(section, source.data, target, new Set(chosen.map((item) => item.id))),
                  chosen.length,
                )
              }
            }}
          >
            Import {chosen.length > 0 ? chosen.length : ''} {chosen.length === 1 ? 'item' : 'items'}
          </button>
        </div>
      </div>
    </div>
  )
}

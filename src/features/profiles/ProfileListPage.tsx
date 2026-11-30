import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import type { ProfileListItem } from '../../lib/documents'
import { getInitials } from './profileUi'
import { PageHeader } from '../shared/PageHeader'

type NewProfileFields = {
  fullName: string
  headline: string
  email: string
  phone: string
  location: string
}

const emptyFields: NewProfileFields = {
  fullName: '',
  headline: '',
  email: '',
  phone: '',
  location: '',
}

function NewProfileDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: (profileId: string) => void
}) {
  const [fields, setFields] = useState<NewProfileFields>(emptyFields)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (!fields.fullName.trim()) {
      setError('Add a name to create the profile.')
      return
    }

    try {
      setIsSaving(true)
      const profile = await api.createProfile({
        name: fields.fullName.trim(),
        personal: {
          fullName: fields.fullName.trim(),
          headline: fields.headline.trim(),
          email: fields.email.trim(),
          phone: fields.phone.trim(),
          location: fields.location.trim(),
        },
      })
      onCreated(profile.id)
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Failed to create profile.')
      setIsSaving(false)
    }
  }

  function field(key: keyof NewProfileFields, label: string, placeholder: string, autoFocus = false) {
    return (
      <label className="field-block">
        <span>{label}</span>
        <input
          className="form-control"
          value={fields[key]}
          placeholder={placeholder}
          autoFocus={autoFocus}
          onChange={(event) => setFields({ ...fields, [key]: event.target.value })}
        />
      </label>
    )
  }

  return (
    <div className="ui-dialog-backdrop" onMouseDown={onClose}>
      <form
        className="ui-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-profile-title"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => void handleSubmit(event)}
      >
        <div className="ui-dialog-header">
          <span className="profile-avatar profile-avatar-lg" aria-hidden="true">
            {getInitials(fields.fullName) || '+'}
          </span>
          <div>
            <h2 id="new-profile-title">New profile</h2>
            <p>Just the basics. You can add experience, projects and skills next.</p>
          </div>
        </div>

        {error ? <div className="alert alert-danger">{error}</div> : null}

        <div className="form-grid two-col">
          <div className="field-block-full">
            {field('fullName', 'Full name', 'e.g. Arslan Ali', true)}
          </div>
          <div className="field-block-full">
            {field('headline', 'Headline', 'e.g. Senior Software Engineer | Laravel & PHP')}
          </div>
          {field('email', 'Email', 'you@example.com')}
          {field('phone', 'Phone', '+92 300 0000000')}
          <div className="field-block-full">
            {field('location', 'Location', 'e.g. Lahore, Pakistan (open to remote)')}
          </div>
        </div>

        <div className="ui-dialog-actions">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? 'Creating…' : 'Create profile'}
          </button>
        </div>
      </form>
    </div>
  )
}

export function ProfileListPage() {
  const navigate = useNavigate()
  const [profiles, setProfiles] = useState<ProfileListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const nextProfiles = await api.getProfiles()
        if (!ignore) {
          setProfiles(nextProfiles)
          setError(null)
        }
      } catch (loadError) {
        if (!ignore) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load profiles.')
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
  }, [])

  return (
    <section className="page-panel">
      <PageHeader
        eyebrow="Profiles"
        title="Career profiles"
        description="One place for everything about a person. Every CV picks from it."
        actions={
          profiles.length > 0 ? (
            <button type="button" className="btn btn-primary" onClick={() => setIsDialogOpen(true)}>
              + New profile
            </button>
          ) : null
        }
      />

      {error ? <div className="alert alert-danger">{error}</div> : null}

      {isLoading ? (
        <div className="empty-card">Loading profiles…</div>
      ) : profiles.length === 0 ? (
        <div className="profile-empty-hero">
          <span className="profile-avatar profile-avatar-xl" aria-hidden="true">
            +
          </span>
          <h3>Create your first profile</h3>
          <p>
            Add your details once: jobs, projects, skills and links. Then make as many tailored
            CVs as you like, each picking what to show.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => setIsDialogOpen(true)}>
            + New profile
          </button>
        </div>
      ) : (
        <div className="profile-card-grid">
          {profiles.map((profile) => (
            <button
              type="button"
              className="profile-card"
              key={profile.id}
              onClick={() => navigate(`/profiles/${profile.id}/edit`)}
            >
              <span className="profile-avatar" aria-hidden="true">
                {getInitials(profile.fullName || profile.name)}
              </span>
              <span className="profile-card-body">
                <strong>{profile.name}</strong>
                <span className="profile-card-headline">
                  {profile.headline || 'No headline yet'}
                </span>
                <span className="profile-card-stats">
                  <span>{profile.experienceCount} jobs</span>
                  <span>{profile.projectCount} projects</span>
                  <span>
                    {profile.resumeCount} CV{profile.resumeCount === 1 ? '' : 's'}
                  </span>
                </span>
              </span>
              <span className="profile-card-arrow" aria-hidden="true">
                →
              </span>
            </button>
          ))}
        </div>
      )}

      {isDialogOpen ? (
        <NewProfileDialog
          onClose={() => setIsDialogOpen(false)}
          onCreated={(profileId) => navigate(`/profiles/${profileId}/edit`)}
        />
      ) : null}
    </section>
  )
}

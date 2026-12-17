'use client'

import { useEffect, useState } from 'react'
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Database,
  Loader2,
  LogOut,
  MapPin,
  Save,
  Sprout,
  User,
} from 'lucide-react'
import { useAuth } from '@/components/auth/auth-context'
import { AuthGate } from '@/components/auth/auth-gate'
import { useHealth } from '@/hooks/use-farm-data'
import { Card, CardBody, CardHeader } from '@/components/agri/card'
import { Badge } from '@/components/agri/badge'
import { controlClass } from '@/components/agri/form-fields'

export function ProfileView() {
  return (
    <AuthGate featureName="Profile & Farm Settings">
      <ProfileContent />
    </AuthGate>
  )
}

function ProfileContent() {
  const { user, updateProfile, logout } = useAuth()
  const { data: health } = useHealth()

  const [fullName, setFullName] = useState('')
  const [location, setLocation] = useState('')
  const [farmSizeAcres, setFarmSizeAcres] = useState('')
  const [primaryCrops, setPrimaryCrops] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedMessage, setSavedMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    setFullName(user.full_name)
    setLocation(user.location ?? '')
    setFarmSizeAcres(user.farm_size_acres !== null && user.farm_size_acres !== undefined ? String(user.farm_size_acres) : '')
    setPrimaryCrops(user.primary_crops ?? '')
  }, [user])

  if (!user) return null

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSavedMessage(null)

    try {
      const parsedAcres = farmSizeAcres.trim() ? Number(farmSizeAcres) : null
      if (parsedAcres !== null && (Number.isNaN(parsedAcres) || parsedAcres < 0)) {
        setError('Farm size must be a valid positive number.')
        setSaving(false)
        return
      }
      await updateProfile({
        full_name: fullName.trim(),
        location: location.trim(),
        farm_size_acres: parsedAcres,
        primary_crops: primaryCrops.trim(),
      })
      setSavedMessage('Profile and farm location updated successfully.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
      <Card>
        <CardHeader
          title="Farmer profile & location"
          description="Your saved location is used automatically for live weather forecasts and advisories."
          icon={<User className="size-5" aria-hidden="true" />}
        />
        <CardBody>
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="profile-name" className="text-sm font-medium">
                  Full name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={controlClass}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="profile-email" className="text-sm font-medium">
                  Email address
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={user.email}
                  disabled
                  className={`${controlClass} cursor-not-allowed opacity-70`}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="profile-location" className="text-sm font-medium">
                  Farm location (city / district)
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input
                    id="profile-location"
                    type="text"
                    maxLength={150}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Pune, Maharashtra"
                    className={`${controlClass} pl-9`}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="profile-farm-size" className="text-sm font-medium">
                  Farm size (acres)
                </label>
                <input
                  id="profile-farm-size"
                  type="number"
                  min={0}
                  max={100000}
                  step="0.1"
                  value={farmSizeAcres}
                  onChange={(e) => setFarmSizeAcres(e.target.value)}
                  placeholder="e.g. 5.0"
                  className={`${controlClass} font-mono`}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="profile-crops" className="text-sm font-medium">
                Primary crops
              </label>
              <div className="relative">
                <Sprout className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input
                  id="profile-crops"
                  type="text"
                  maxLength={255}
                  value={primaryCrops}
                  onChange={(e) => setPrimaryCrops(e.target.value)}
                  placeholder="e.g. Tomato, Wheat, Chickpea"
                  className={`${controlClass} pl-9`}
                />
              </div>
            </div>

            {error ? (
              <p role="alert" className="flex items-center gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                {error}
              </p>
            ) : null}

            {savedMessage ? (
              <p role="status" className="flex items-center gap-2 rounded-xl bg-secondary p-3 text-sm text-secondary-foreground">
                <CheckCircle2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
                {savedMessage}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-60"
              >
                {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />}
                {saving ? 'Saving…' : 'Save changes'}
              </button>

              <button
                type="button"
                onClick={logout}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10"
              >
                <LogOut className="size-4" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </form>
        </CardBody>
      </Card>

      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader title="Account summary" icon={<User className="size-5" aria-hidden="true" />} />
          <CardBody className="flex flex-col gap-3 text-sm">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Account ID</span>
              <span className="font-mono font-semibold">#{user.id}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Joined</span>
              <span className="font-mono">{new Date(user.created_at).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Location</span>
              <span className="font-medium">{user.location || 'Not set'}</span>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Backend & ML readiness"
            description="Live status from /api/health"
            icon={<Activity className="size-5" aria-hidden="true" />}
          />
          <CardBody className="flex flex-col gap-3 text-sm">
            {health ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Database className="size-4" aria-hidden="true" />
                    Database
                  </span>
                  <Badge tone={health.database_connected ? 'green' : 'red'}>
                    {health.database_connected ? 'Connected' : 'Disconnected'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Crop Random Forest</span>
                  <Badge tone={health.models.crop_random_forest_ready ? 'green' : 'amber'}>
                    {health.models.crop_random_forest_ready ? 'Ready' : 'Missing'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Disease MobileNetV2</span>
                  <Badge tone={health.models.plant_disease_mobilenetv2_ready ? 'green' : 'amber'}>
                    {health.models.plant_disease_mobilenetv2_ready ? 'Ready' : 'Missing'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Weather Provider</span>
                  <Badge tone="neutral">{health.integrations.weather_provider}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Chatbot LLM</span>
                  <Badge tone={health.integrations.llm_api_key_configured ? 'green' : 'amber'}>
                    {health.integrations.llm_provider} ({health.integrations.llm_api_key_configured ? 'Configured' : 'RAG only'})
                  </Badge>
                </div>
              </>
            ) : (
              <p className="text-muted-foreground">Checking backend status…</p>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  )
}

import type { Metadata } from 'next'
import { PageHeader } from '@/components/agri/page-header'
import { ProfileView } from '@/components/profile/profile-view'

export const metadata: Metadata = { title: 'Profile & Settings' }

export default function ProfilePage() {
  return (
    <>
      <PageHeader
        title="Profile & Farm Settings"
        description="Manage your farmer profile, default location for weather advisories, and inspect live backend readiness."
      />
      <ProfileView />
    </>
  )
}

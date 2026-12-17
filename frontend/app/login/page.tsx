import type { Metadata } from 'next'
import { AuthForm } from '@/components/auth/auth-forms'

export const metadata: Metadata = { title: 'Sign In' }

export default function LoginPage() {
  return (
    <div className="flex flex-1 items-center justify-center py-6">
      <AuthForm mode="login" redirectTo="/" />
    </div>
  )
}

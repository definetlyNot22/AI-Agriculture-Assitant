import type { Metadata } from 'next'
import { AuthForm } from '@/components/auth/auth-forms'

export const metadata: Metadata = { title: 'Create Account' }

export default function RegisterPage() {
  return (
    <div className="flex flex-1 items-center justify-center py-6">
      <AuthForm mode="register" redirectTo="/" />
    </div>
  )
}

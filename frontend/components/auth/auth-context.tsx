'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useSWRConfig } from 'swr'
import type {
  LoginRequest,
  ProfileUpdateRequest,
  RegisterRequest,
  UserProfile,
} from '@/lib/types'
import {
  ApiError,
  UNAUTHORIZED_EVENT,
  getAuthToken,
  setAuthToken,
} from '@/lib/api/client'
import {
  getMyProfile,
  loginUser,
  registerUser,
  updateMyProfile,
} from '@/lib/api/services'

interface AuthContextValue {
  user: UserProfile | null
  isLoading: boolean
  isAuthenticated: boolean
  authError: string | null
  login: (payload: LoginRequest) => Promise<UserProfile>
  register: (payload: RegisterRequest) => Promise<UserProfile>
  updateProfile: (payload: ProfileUpdateRequest) => Promise<UserProfile>
  refreshProfile: () => Promise<UserProfile | null>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { mutate } = useSWRConfig()
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)

  const clearSession = useCallback(() => {
    setAuthToken(null)
    setUser(null)
    mutate(() => true, undefined, { revalidate: false })
  }, [mutate])

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    const token = getAuthToken()
    if (!token) {
      setUser(null)
      setAuthError(null)
      setIsLoading(false)
      return null
    }

    try {
      const profile = await getMyProfile()
      setUser(profile)
      setAuthError(null)
      return profile
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession()
        setAuthError(null)
      } else {
        setUser(null)
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Unable to verify your session with the backend.',
        )
      }
      return null
    } finally {
      setIsLoading(false)
    }
  }, [clearSession])

  useEffect(() => {
    refreshProfile()
  }, [refreshProfile])

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession()
    }
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [clearSession])

  const login = useCallback(
    async (payload: LoginRequest): Promise<UserProfile> => {
      const res = await loginUser(payload)
      setAuthToken(res.access_token)
      setUser(res.user)
      setAuthError(null)
      await mutate(() => true, undefined, { revalidate: true })
      return res.user
    },
    [mutate],
  )

  const register = useCallback(
    async (payload: RegisterRequest): Promise<UserProfile> => {
      const res = await registerUser(payload)
      setAuthToken(res.access_token)
      setUser(res.user)
      setAuthError(null)
      await mutate(() => true, undefined, { revalidate: true })
      return res.user
    },
    [mutate],
  )

  const updateProfile = useCallback(
    async (payload: ProfileUpdateRequest): Promise<UserProfile> => {
      const updated = await updateMyProfile(payload)
      setUser(updated)
      await mutate(
        (key) => Array.isArray(key) && (key[0] === 'weather' || key[0] === 'dashboard'),
        undefined,
        { revalidate: true },
      )
      return updated
    },
    [mutate],
  )

  const logout = useCallback(() => {
    setAuthError(null)
    clearSession()
  }, [clearSession])

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        authError,
        login,
        register,
        updateProfile,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}

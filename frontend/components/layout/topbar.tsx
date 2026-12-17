'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronDown, LogIn, LogOut, MapPin, Menu, Search, User } from 'lucide-react'
import { useAuth } from '@/components/auth/auth-context'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { navItems } from './nav-items'

interface TopbarProps {
  onMenuClick: () => void
  menuOpen: boolean
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function Topbar({ onMenuClick, menuOpen }: TopbarProps) {
  const router = useRouter()
  const { user, isAuthenticated, isLoading, logout } = useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [menuOpenProfile, setMenuOpenProfile] = useState(false)
  const profileMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpenProfile) return
    const onPointerDown = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setMenuOpenProfile(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpenProfile(false)
    }
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpenProfile])

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    const q = searchQuery.trim().toLowerCase()
    if (!q) return
    const match = navItems.find((item) => item.label.toLowerCase().includes(q))
    if (match) {
      router.push(match.href)
      setSearchQuery('')
      return
    }
    if (q.includes('soil') || q.includes('npk')) router.push('/crop-recommendation')
    else if (q.includes('leaf') || q.includes('blight')) router.push('/disease-detection')
    else if (q.includes('rain') || q.includes('forecast')) router.push('/weather')
    else if (q.includes('chat') || q.includes('ask')) router.push('/assistant')
    else if (q.includes('profile') || q.includes('location')) router.push('/profile')
    else router.push('/assistant')
    setSearchQuery('')
  }

  const subtitle = user
    ? user.primary_crops ||
      (user.farm_size_acres !== null && user.farm_size_acres !== undefined
        ? `${user.farm_size_acres} acres`
        : user.email)
    : ''

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur transition-colors duration-200 md:px-8">
      <button
        type="button"
        onClick={onMenuClick}
        className="flex size-10 items-center justify-center rounded-xl border border-border bg-card text-foreground lg:hidden"
        aria-label="Open navigation"
        aria-expanded={menuOpen}
        aria-controls="mobile-sidebar"
      >
        <Menu className="size-5" />
      </button>

      <form role="search" className="relative hidden max-w-sm flex-1 md:block" onSubmit={handleSearchSubmit}>
        <label htmlFor="global-search" className="sr-only">
          Jump to module
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          id="global-search"
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Jump to crops, disease, weather, chat…"
          className="h-10 w-full rounded-xl border border-input bg-card pr-3 pl-9 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
        />
      </form>

      <div className="ml-auto flex items-center gap-2 md:gap-3">
        {isAuthenticated && user ? (
          <Link
            href="/profile"
            className="hidden items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:flex"
            title={user.location ? `Farm location: ${user.location}` : 'Set your farm location'}
          >
            <MapPin className="size-4 text-primary" aria-hidden="true" />
            <span className="max-w-36 truncate">{user.location || 'Set location'}</span>
          </Link>
        ) : null}

        <ThemeToggle />

        {isLoading ? (
          <div className="h-10 w-28 animate-pulse rounded-xl bg-muted" aria-hidden="true" />
        ) : isAuthenticated && user ? (
          <div ref={profileMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpenProfile((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-1 pr-2.5 transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              aria-expanded={menuOpenProfile}
              aria-haspopup="menu"
              aria-label="Account menu"
            >
              <span
                className="flex size-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground"
                aria-hidden="true"
              >
                {getInitials(user.full_name)}
              </span>
              <span className="hidden flex-col text-left leading-tight sm:flex">
                <span className="max-w-32 truncate text-sm font-semibold text-foreground">{user.full_name}</span>
                {subtitle ? (
                  <span className="max-w-32 truncate text-xs text-muted-foreground">{subtitle}</span>
                ) : null}
              </span>
              <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
            </button>

            {menuOpenProfile ? (
              <div
                role="menu"
                aria-label="User actions"
                className="absolute right-0 z-50 mt-2 w-52 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
              >
                <div className="border-b border-border px-2.5 py-2">
                  <p className="truncate text-sm font-semibold">{user.full_name}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                </div>
                <Link
                  href="/profile"
                  role="menuitem"
                  onClick={() => setMenuOpenProfile(false)}
                  className="mt-1 flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-muted"
                >
                  <User className="size-4 text-primary" aria-hidden="true" />
                  Profile & farm settings
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpenProfile(false)
                    logout()
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-destructive transition-colors hover:bg-destructive/10"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
            >
              <LogIn className="size-4 text-primary" aria-hidden="true" />
              <span>Sign in</span>
            </Link>
            <Link
              href="/register"
              className="hidden h-10 items-center rounded-xl bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:inline-flex"
            >
              Register
            </Link>
          </div>
        )}
      </div>
    </header>
  )
}

'use client'

import { Bell, MapPin, Menu, Search } from 'lucide-react'

interface TopbarProps {
  onMenuClick: () => void
  menuOpen: boolean
}

export function Topbar({ onMenuClick, menuOpen }: TopbarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur md:px-8">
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

      <form role="search" className="relative hidden max-w-sm flex-1 md:block" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="global-search" className="sr-only">
          Search crops, diseases or markets
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          id="global-search"
          type="search"
          placeholder="Search crops, diseases, markets…"
          className="h-10 w-full rounded-xl border border-input bg-card pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
        />
      </form>

      <div className="ml-auto flex items-center gap-2 md:gap-3">
        <span className="hidden items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-sm text-muted-foreground sm:flex">
          <MapPin className="size-4 text-primary" aria-hidden="true" />
          Nashik, MH
        </span>
        <button
          type="button"
          className="relative flex size-10 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-muted"
          aria-label="Notifications, 2 unread"
        >
          <Bell className="size-5" />
          <span className="absolute top-2 right-2.5 size-2 rounded-full bg-destructive ring-2 ring-card" aria-hidden="true" />
        </button>
        <div className="flex items-center gap-2.5">
          <span
            className="flex size-10 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground"
            aria-hidden="true"
          >
            RP
          </span>
          <span className="hidden flex-col leading-tight sm:flex">
            <span className="text-sm font-semibold">Ramesh Patil</span>
            <span className="text-xs text-muted-foreground">Green Valley Farm</span>
          </span>
        </div>
      </div>
    </header>
  )
}

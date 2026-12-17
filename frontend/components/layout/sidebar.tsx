'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Leaf, X } from 'lucide-react'
import { navItems } from './nav-items'
import { cn } from '@/lib/utils'

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname()

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between gap-2 px-5">
        <Link href="/" className="flex items-center gap-2.5" aria-label="AgriSense home">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Leaf className="size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-base font-bold tracking-tight">AgriSense</span>
            <span className="text-xs text-muted-foreground">AI Farm Assistant</span>
          </span>
        </Link>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
            aria-label="Close navigation"
          >
            <X className="size-5" />
          </button>
        ) : null}
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">Menu</p>
        <ul className="flex flex-col gap-1">
          {navItems.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
            const Icon = item.icon
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                  )}
                >
                  <Icon className="size-[18px]" aria-hidden="true" />
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="m-3 flex flex-col gap-2 rounded-2xl bg-secondary p-4">
        <p className="text-sm font-semibold text-secondary-foreground">Kisan Helpline</p>
        <p className="text-xs leading-relaxed text-secondary-foreground/80">
          Talk to an agronomy expert, free of charge, 6am–10pm.
        </p>
        <a
          href="tel:18001801551"
          className="mt-1 inline-flex h-9 items-center justify-center rounded-lg bg-card text-sm font-semibold text-primary transition-colors hover:bg-card/80"
        >
          1800-180-1551
        </a>
      </div>
    </div>
  )
}

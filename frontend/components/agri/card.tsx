import { cn } from '@/lib/utils'

export function Card({ className, ...props }: React.ComponentProps<'section'>) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgba(16,40,24,0.04),0_4px_16px_-6px_rgba(16,40,24,0.08)] transition-colors duration-200 dark:shadow-[0_1px_2px_rgba(0,0,0,0.35),0_8px_24px_-8px_rgba(0,0,0,0.45)]',
        className,
      )}
      {...props}
    />
  )
}

interface CardHeaderProps {
  title: string
  description?: string
  action?: React.ReactNode
  icon?: React.ReactNode
  className?: string
}

export function CardHeader({ title, description, action, icon, className }: CardHeaderProps) {
  return (
    <header className={cn('flex items-start justify-between gap-4 p-5 pb-0', className)}>
      <div className="flex items-start gap-3">
        {icon ? (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
            {icon}
          </span>
        ) : null}
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold text-balance">{title}</h2>
          {description ? <p className="text-sm text-muted-foreground text-pretty">{description}</p> : null}
        </div>
      </div>
      {action}
    </header>
  )
}

export function CardBody({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('p-5', className)} {...props} />
}

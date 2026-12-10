import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  body: string
  action?: ReactNode
}

export function EmptyState({ icon: Icon, title, body, action }: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-panel)] px-6 py-16 text-center">
      <Icon className="mx-auto mb-4 text-[var(--studio-accent)]" size={36} aria-hidden />
      <h3 className="text-xl font-semibold">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-[var(--studio-muted)]">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

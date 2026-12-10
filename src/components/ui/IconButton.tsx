import type { LucideIcon } from 'lucide-react'

type IconButtonProps = {
  icon: LucideIcon
  label: string
  onClick?: () => void
  className?: string
}

export function IconButton({ icon: Icon, label, onClick, className = '' }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`hit-target inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 py-2 text-sm text-[var(--studio-text)] hover:border-[var(--studio-accent)] ${className}`}
    >
      <Icon size={18} aria-hidden />
      <span>{label}</span>
    </button>
  )
}

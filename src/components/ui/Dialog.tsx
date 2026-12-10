import type { ReactNode } from 'react'

type DialogProps = {
  open: boolean
  title: string
  children: ReactNode
  onClose: () => void
  confirmLabel?: string
  onConfirm?: () => void
  tone?: 'default' | 'danger'
}

export function Dialog({
  open,
  title,
  children,
  onClose,
  confirmLabel,
  onConfirm,
  tone = 'default',
}: DialogProps) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-dialog-title"
      onClick={onClose}
    >
      <div
        className="studio-panel w-full max-w-md rounded-xl p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="studio-dialog-title" className="text-lg font-semibold">
          {title}
        </h2>
        <div className="mt-3 text-sm leading-relaxed text-[var(--studio-muted)]">{children}</div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" className="hit-target studio-button-secondary" onClick={onClose}>
            {onConfirm ? 'Cancel' : 'Close'}
          </button>
          {onConfirm && confirmLabel && (
            <button
              type="button"
              className={`hit-target ${tone === 'danger' ? 'studio-button-danger' : 'studio-button-primary'}`}
              onClick={onConfirm}
            >
              {confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

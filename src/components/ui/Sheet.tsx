import type { ReactNode } from 'react'

type SheetProps = {
  open: boolean
  title: string
  children: ReactNode
  onClose: () => void
}

export function Sheet({ open, title, children, onClose }: SheetProps) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" role="presentation" onClick={onClose}>
      <aside
        className="studio-panel flex h-full w-full max-w-md flex-col p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="studio-sheet-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="studio-sheet-title" className="text-lg font-semibold">
            {title}
          </h2>
          <button type="button" className="hit-target studio-button-secondary" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto text-sm leading-relaxed text-[var(--studio-muted)]">
          {children}
        </div>
      </aside>
    </div>
  )
}

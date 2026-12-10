'use client'

import { useEffect } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  title: React.ReactNode
  subtitle?: React.ReactNode
  onClose: () => void
  children: React.ReactNode
  footer?: React.ReactNode
  /** Ancho máximo en px. */
  width?: number
  /** Contenido extra a la derecha del título (selects, botones). */
  headerExtra?: React.ReactNode
}

export function Modal({ title, subtitle, onClose, children, footer, width = 560, headerExtra }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto p-4" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div
        className="kibah-modal-solid relative my-6 flex w-full flex-col rounded-[var(--radius-lg)] border border-border-primary shadow-2xl"
        style={{ maxWidth: width }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-primary px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-text-primary">{title}</h2>
            {subtitle && <div className="mt-0.5 text-xs text-text-secondary">{subtitle}</div>}
          </div>
          <div className="flex items-center gap-2">
            {headerExtra}
            <button onClick={onClose} className="kibah-icon-btn" aria-label="Cerrar">
              <X className="h-5 w-5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
        <div className="flex-1 p-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-border-primary px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

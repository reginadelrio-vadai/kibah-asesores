'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { CAPTACION_TAG } from '@/lib/utils/constants'

interface Props {
  tags: string[]
  onChange: (tags: string[]) => void
  disabled?: boolean
}

const esCaptacion = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim() === CAPTACION_TAG

/** Tags del contacto en Whaapy: quitar con la X, agregar con Enter o el botón. */
export function TagsEditor({ tags, onChange, disabled }: Props) {
  const [nuevo, setNuevo] = useState('')

  const agregar = () => {
    const t = nuevo.trim()
    if (t && !tags.some((x) => x.toLowerCase() === t.toLowerCase())) onChange([...tags, t])
    setNuevo('')
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {tags.length === 0 && <span className="text-sm text-text-tertiary">Sin tags</span>}
      {tags.map((t) => (
        <span
          key={t}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${esCaptacion(t) ? 'bg-orange/15 text-orange' : 'bg-slate-500/15 text-text-secondary'}`}
          title={esCaptacion(t) ? 'Sin este tag el contacto deja de contar como captación' : undefined}
        >
          {t}
          <button type="button" onClick={() => onChange(tags.filter((x) => x !== t))} disabled={disabled} aria-label={`Quitar ${t}`} className="hover:text-red-500">
            <X className="h-3 w-3" strokeWidth={1.5} />
          </button>
        </span>
      ))}
      <span className="inline-flex items-center gap-1">
        <input
          className="kibah-input !h-8 !w-36 text-xs"
          placeholder="Nuevo tag"
          value={nuevo}
          disabled={disabled}
          maxLength={60}
          onChange={(e) => setNuevo(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregar() } }}
        />
        <button type="button" className="kibah-icon-btn" onClick={agregar} disabled={disabled || !nuevo.trim()} aria-label="Agregar tag">
          <Plus className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </span>
    </div>
  )
}

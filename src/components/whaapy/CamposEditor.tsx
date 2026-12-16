'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'

interface Props {
  campos: Record<string, string>
  onChange: (campos: Record<string, string>) => void
  disabled?: boolean
}

const etiqueta = (k: string) => k.replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase())

/** Campos personalizados del contacto en Whaapy: editar los que hay y agregar nuevos. */
export function CamposEditor({ campos, onChange, disabled }: Props) {
  const [clave, setClave] = useState('')
  const claves = Object.keys(campos)

  const agregar = () => {
    const k = clave.trim().toLowerCase().replace(/\s+/g, '_')
    if (k && !(k in campos)) onChange({ ...campos, [k]: '' })
    setClave('')
  }

  return (
    <div className="space-y-3">
      {claves.length === 0 && <p className="text-sm text-text-tertiary">Este contacto no tiene campos personalizados.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {claves.map((k) => (
          <label key={k} className="block">
            <span className="kibah-label" title={k}>{etiqueta(k)}</span>
            <input className="kibah-input" value={campos[k]} disabled={disabled} maxLength={2000} onChange={(e) => onChange({ ...campos, [k]: e.target.value })} />
          </label>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <input
          className="kibah-input !h-9 !w-56"
          placeholder="Nombre del campo nuevo"
          value={clave}
          disabled={disabled}
          maxLength={80}
          onChange={(e) => setClave(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregar() } }}
        />
        <button type="button" className="kibah-btn-secondary" onClick={agregar} disabled={disabled || !clave.trim()}>
          <Plus className="h-4 w-4" strokeWidth={1.5} />
          Agregar campo
        </button>
      </div>
    </div>
  )
}

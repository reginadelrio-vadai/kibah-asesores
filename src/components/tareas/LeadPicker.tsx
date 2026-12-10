'use client'

import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { apiFetch } from '@/lib/utils/api-client'
import type { LeadListItem } from '@/types/leads'

interface LeadPickerProps {
  value: { id: string; nombre: string } | null
  onChange: (v: { id: string; nombre: string } | null) => void
}

/** Buscador de leads (opcional) para ligar una actividad de Mi Día. */
export function LeadPicker({ value, onChange }: LeadPickerProps) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<LeadListItem[]>([])

  useEffect(() => {
    if (q.trim().length < 2) return
    const t = setTimeout(() => {
      apiFetch<{ data: LeadListItem[] }>(`/api/leads?vista=lista&q=${encodeURIComponent(q.trim())}`)
        .then((r) => setResults(r.data.slice(0, 6)))
        .catch(() => setResults([]))
    }, 300)
    return () => clearTimeout(t)
  }, [q])

  if (value) {
    return (
      <div>
        <label className="kibah-label">Lead</label>
        <div className="flex items-center justify-between rounded-lg border border-border-primary px-3 py-2 text-sm text-text-primary">
          {value.nombre}
          <button type="button" className="kibah-icon-btn" onClick={() => onChange(null)} aria-label="Quitar lead">
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="relative">
      <label className="kibah-label">Lead (opcional)</label>
      <input className="kibah-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o teléfono" />
      {q.trim().length >= 2 && results.length > 0 && (
        <div className="kibah-modal-solid absolute z-10 mt-1 w-full rounded-lg border border-border-primary shadow-lg">
          {results.map((l) => (
            <button
              key={l.id}
              type="button"
              className="block w-full px-3 py-2 text-left text-sm text-text-primary hover:bg-bg-secondary"
              onClick={() => { onChange({ id: l.id, nombre: l.nombre }); setQ(''); setResults([]) }}
            >
              {l.nombre} <span className="text-xs text-text-tertiary">{l.telefono ?? ''}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

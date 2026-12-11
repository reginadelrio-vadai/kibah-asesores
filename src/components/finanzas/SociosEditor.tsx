'use client'

import { Plus, Trash2 } from 'lucide-react'
import type { Socio } from '@/types/finanzas'

interface Props {
  socios: Socio[]
  onChange: (socios: Socio[]) => void
  /** Restante de Kibah en MXN, para mostrar cuánto le toca a cada socio. */
  montoKibah?: number
  formatMonto?: (n: number) => string
}

/** Lista editable de socios (nombre + %) que se reparten lo que le queda a Kibah. */
export function SociosEditor({ socios, onChange, montoKibah, formatMonto }: Props) {
  const suma = Math.round(socios.reduce((a, s) => a + (Number(s.pct) || 0), 0) * 100) / 100
  const set = (i: number, patch: Partial<Socio>) => onChange(socios.map((s, j) => (j === i ? { ...s, ...patch } : s)))

  return (
    <div className="space-y-2">
      {socios.map((s, i) => (
        <div key={i} className="flex items-center gap-2">
          <input className="kibah-input flex-1" value={s.nombre} placeholder="Socio" onChange={(e) => set(i, { nombre: e.target.value })} aria-label="Nombre del socio" />
          <div className="relative w-24">
            <input
              className="kibah-input pr-6 text-right"
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={Number.isFinite(s.pct) ? s.pct : 0}
              onChange={(e) => set(i, { pct: Number(e.target.value) })}
              aria-label={`Porcentaje de ${s.nombre || 'socio'}`}
            />
            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-text-tertiary">%</span>
          </div>
          {montoKibah !== undefined && formatMonto && (
            <span className="w-28 text-right text-xs font-medium text-text-secondary">{formatMonto((montoKibah * (Number(s.pct) || 0)) / 100)}</span>
          )}
          <button type="button" className="kibah-icon-btn text-text-tertiary hover:text-red-500" onClick={() => onChange(socios.filter((_, j) => j !== i))} aria-label="Quitar socio">
            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      ))}
      <div className="flex items-center justify-between">
        <button type="button" className="inline-flex items-center gap-1 text-xs font-medium text-orange hover:underline" onClick={() => onChange([...socios, { nombre: '', pct: 0 }])}>
          <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />Agregar socio
        </button>
        <span className={`text-xs font-semibold ${suma === 100 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>Suma {suma}%</span>
      </div>
    </div>
  )
}

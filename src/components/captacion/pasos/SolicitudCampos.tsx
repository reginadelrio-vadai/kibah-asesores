'use client'

import { CheckSquare, Square } from 'lucide-react'
import { CAPTACION_ADICIONALES } from '@/lib/utils/constants-captacion'
import type { InfoForm } from './info-form'

interface Props {
  f: InfoForm
  set: (k: keyof InfoForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void
  setAdicionales: (v: string[]) => void
}

const NUM: { k: keyof InfoForm; label: string }[] = [
  { k: 'superficie_construida', label: 'Superficie construida (m²)' },
  { k: 'm2_habitables', label: 'm² habitables' },
  { k: 'm2_balcon', label: 'm² balcón' },
  { k: 'm2_terraza', label: 'm² terraza' },
  { k: 'recamaras', label: 'Recámaras' },
  { k: 'banos', label: 'Baños' },
  { k: 'estacionamientos', label: 'Estacionamientos' },
  { k: 'bodegas', label: 'Bodegas' },
  { k: 'niveles', label: 'Niveles' },
  { k: 'antiguedad_anos', label: 'Años de antigüedad' },
]

/** Características y adicionales de la "Solicitud de información" de Kibah. */
export function SolicitudCampos({ f, set, setAdicionales }: Props) {
  const toggle = (a: string) => setAdicionales(f.adicionales.includes(a) ? f.adicionales.filter((x) => x !== a) : [...f.adicionales, a])
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {NUM.map(({ k, label }) => (
          <div key={k}><label className="kibah-label">{label}</label><input className="kibah-input" inputMode="decimal" value={f[k] as string} onChange={set(k)} /></div>
        ))}
        <div><label className="kibah-label">Orientación</label><input className="kibah-input" value={f.orientacion} onChange={set('orientacion')} placeholder="Norte, interior…" /></div>
        <div>
          <label className="kibah-label">Cuarto de servicio</label>
          <select className="kibah-input" value={f.cuarto_servicio} onChange={set('cuarto_servicio')}>
            <option value="">—</option><option value="si">Sí</option><option value="no">No</option>
          </select>
        </div>
      </div>
      <div className="mt-4">
        <span className="kibah-label">Adicionales</span>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
          {CAPTACION_ADICIONALES.map((a) => {
            const on = f.adicionales.includes(a)
            const Icon = on ? CheckSquare : Square
            return (
              <button key={a} type="button" onClick={() => toggle(a)} className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${on ? 'border-orange bg-orange/5 text-text-primary' : 'border-border-primary text-text-secondary hover:border-orange'}`}>
                <Icon className={`h-3.5 w-3.5 flex-shrink-0 ${on ? 'text-orange' : ''}`} strokeWidth={1.5} />{a}
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}

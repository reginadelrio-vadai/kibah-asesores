'use client'

import { useState } from 'react'
import { CheckSquare, Loader2, Save, Square } from 'lucide-react'
import { CAPTACION_CHECKLIST_SESION } from '@/lib/utils/constants'
import type { CaptacionTabProps } from '../types'

/** Paso 7: sesión de fotos y video (fecha, hora y checklist). */
export function GrabacionTab(props: CaptacionTabProps) {
  return <GrabacionForm key={props.detalle.captacion.updated_at} {...props} />
}

function GrabacionForm({ detalle, guardar }: CaptacionTabProps) {
  const c = detalle.captacion
  const [fecha, setFecha] = useState(c.sesion_fecha ?? '')
  const [hora, setHora] = useState((c.sesion_hora ?? '').slice(0, 5))
  const [checklist, setChecklist] = useState<Record<string, boolean>>(c.sesion_checklist ?? {})
  const [saving, setSaving] = useState(false)

  const hechos = CAPTACION_CHECKLIST_SESION.filter((i) => checklist[i]).length

  const guardarForm = async () => {
    setSaving(true)
    await guardar({ sesion_fecha: fecha || null, sesion_hora: hora || null, sesion_checklist: checklist }, 'Sesión de grabación guardada')
    setSaving(false)
  }

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-border-primary p-4">
        <h3 className="mb-3 text-sm font-semibold text-text-primary">Fecha y hora de la sesión</h3>
        <div className="flex flex-wrap gap-3">
          <div className="w-48"><label className="kibah-label">Fecha</label><input className="kibah-input" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></div>
          <div className="w-36"><label className="kibah-label">Hora</label><input className="kibah-input" type="time" value={hora} onChange={(e) => setHora(e.target.value)} /></div>
        </div>
      </section>

      <section className="rounded-xl border border-border-primary p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-text-primary">Checklist de la sesión</h3>
          <span className="text-xs text-text-secondary">{hechos} de {CAPTACION_CHECKLIST_SESION.length}</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {CAPTACION_CHECKLIST_SESION.map((item) => {
            const on = !!checklist[item]
            const Icon = on ? CheckSquare : Square
            return (
              <button key={item} type="button" onClick={() => setChecklist((p) => ({ ...p, [item]: !on }))} className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${on ? 'border-emerald-500/50 bg-emerald-500/5 text-text-primary' : 'border-border-primary text-text-secondary hover:border-orange'}`}>
                <Icon className={`h-4 w-4 flex-shrink-0 ${on ? 'text-emerald-500' : ''}`} strokeWidth={1.5} />{item}
              </button>
            )
          })}
        </div>
      </section>

      <div className="flex justify-end">
        <button className="kibah-btn-primary" disabled={saving} onClick={guardarForm}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Save className="h-4 w-4" strokeWidth={1.5} />}Guardar
        </button>
      </div>
    </div>
  )
}

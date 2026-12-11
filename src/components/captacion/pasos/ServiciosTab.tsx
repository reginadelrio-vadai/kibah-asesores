'use client'

import { useState } from 'react'
import { Award, Briefcase, CheckSquare, Loader2, Save, Square } from 'lucide-react'
import { formatMXN } from '@/lib/utils/fechas'
import { CAPTACION_MODALIDADES, CAPTACION_SERVICIOS } from '@/lib/utils/constants'
import { numOrNull, type CaptacionTabProps } from '../types'

const MODALIDADES = [
  { id: CAPTACION_MODALIDADES.EXCLUSIVA, label: 'Exclusiva', texto: 'Kibah es la única inmobiliaria que comercializa la propiedad.', icon: Award },
  { id: CAPTACION_MODALIDADES.CARTERA, label: 'Propiedad en cartera', texto: 'Se comercializa sin exclusividad; el propietario puede trabajar con otros.', icon: Briefcase },
]

/** Pasos 3 (servicios que ofrece Kibah) y 4 (modalidad y % de comisión). */
export function ServiciosTab(props: CaptacionTabProps) {
  return <ServiciosForm key={props.detalle.captacion.updated_at} {...props} />
}

function ServiciosForm({ detalle, guardar }: CaptacionTabProps) {
  const c = detalle.captacion
  const [servicios, setServicios] = useState<string[]>(c.servicios ?? [])
  const [modalidad, setModalidad] = useState(c.modalidad ?? '')
  const [pct, setPct] = useState(c.pct_comision !== null ? String(c.pct_comision) : '')
  const [saving, setSaving] = useState(false)

  const toggle = (s: string) => setServicios((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]))
  const pctNum = numOrNull(pct)
  const comisionEstimada = c.precio_esperado && pctNum ? (c.precio_esperado * pctNum) / 100 : null

  const guardarForm = async () => {
    if (pctNum !== null && (pctNum < 0 || pctNum > 100)) return
    setSaving(true)
    await guardar({ servicios, modalidad: modalidad || null, pct_comision: pctNum }, 'Servicios y modalidad guardados')
    setSaving(false)
  }

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-border-primary p-4">
        <h3 className="mb-3 text-sm font-semibold text-text-primary">Paso 3 · Servicios incluidos</h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CAPTACION_SERVICIOS.map((s) => {
            const on = servicios.includes(s)
            const Icon = on ? CheckSquare : Square
            return (
              <button key={s} type="button" onClick={() => toggle(s)} className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${on ? 'border-orange bg-orange/5 text-text-primary' : 'border-border-primary text-text-secondary hover:border-orange'}`}>
                <Icon className={`h-4 w-4 flex-shrink-0 ${on ? 'text-orange' : ''}`} strokeWidth={1.5} />{s}
              </button>
            )
          })}
        </div>
      </section>

      <section className="rounded-xl border border-border-primary p-4">
        <h3 className="mb-3 text-sm font-semibold text-text-primary">Paso 4 · Modalidad y comisión</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {MODALIDADES.map((m) => {
            const on = modalidad === m.id
            return (
              <button key={m.id} type="button" onClick={() => setModalidad(m.id)} className={`rounded-xl border p-4 text-left transition-colors ${on ? 'border-orange bg-orange/5' : 'border-border-primary hover:border-orange'}`}>
                <div className="flex items-center gap-2 text-sm font-semibold text-text-primary"><m.icon className={`h-4 w-4 ${on ? 'text-orange' : 'text-text-tertiary'}`} strokeWidth={1.5} />{m.label}</div>
                <p className="mt-1 text-xs text-text-secondary">{m.texto}</p>
              </button>
            )
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <div className="w-40">
            <label className="kibah-label">% de comisión</label>
            <input className="kibah-input" inputMode="decimal" value={pct} onChange={(e) => setPct(e.target.value)} placeholder="5" />
          </div>
          {comisionEstimada !== null && (
            <div className="text-sm text-text-secondary">
              Comisión estimada sobre {formatMXN(c.precio_esperado)}: <span className="font-semibold text-text-primary">{formatMXN(comisionEstimada)}</span>
            </div>
          )}
          {pctNum !== null && (pctNum < 0 || pctNum > 100) && <span className="text-xs text-red-500">Debe estar entre 0 y 100</span>}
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

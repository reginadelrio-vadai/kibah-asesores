'use client'

import { useState } from 'react'
import { CheckCircle2, CheckSquare, ExternalLink, Loader2, Save, Square } from 'lucide-react'
import { formatFechaHora } from '@/lib/utils/fechas'
import { CAPTACION_CHECKLIST_ALTA, CAPTACION_ESTATUS, CAPTACION_PORTALES } from '@/lib/utils/constants'
import type { CaptacionTabProps } from '../types'

/** Pasos 9 (alta) y 10 (publicación en portales). */
export function PublicacionTab(props: CaptacionTabProps) {
  return <PublicacionForm key={props.detalle.captacion.updated_at} {...props} />
}

function PublicacionForm({ detalle, guardar }: CaptacionTabProps) {
  const c = detalle.captacion
  const [alta, setAlta] = useState<Record<string, boolean>>(c.alta_checklist ?? {})
  const [pubs, setPubs] = useState<Record<string, string>>(c.publicaciones ?? {})
  const [saving, setSaving] = useState(false)
  const publicada = c.estatus === CAPTACION_ESTATUS.PUBLICADA

  const altaHechos = CAPTACION_CHECKLIST_ALTA.filter((i) => alta[i]).length
  const enPortales = CAPTACION_PORTALES.filter((p) => pubs[p] !== undefined).length

  const guardarForm = async (extra: Record<string, unknown> = {}, ok = 'Alta y publicación guardadas') => {
    setSaving(true)
    await guardar({ alta_checklist: alta, publicaciones: pubs, ...extra }, ok)
    setSaving(false)
  }

  const togglePortal = (p: string) =>
    setPubs((prev) => {
      const next = { ...prev }
      if (next[p] !== undefined) delete next[p]
      else next[p] = ''
      return next
    })

  return (
    <div className="space-y-5">
      {publicada && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/5 px-4 py-3 text-sm text-text-primary">
          <CheckCircle2 className="h-5 w-5 text-emerald-500" strokeWidth={1.5} />
          Publicada{c.publicada_at ? ` el ${formatFechaHora(c.publicada_at)}` : ''}
        </div>
      )}

      <section className="rounded-xl border border-border-primary p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-text-primary">Paso 9 · Alta</h3>
          <span className="text-xs text-text-secondary">{altaHechos} de {CAPTACION_CHECKLIST_ALTA.length}</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {CAPTACION_CHECKLIST_ALTA.map((item) => {
            const on = !!alta[item]
            const Icon = on ? CheckSquare : Square
            return (
              <button key={item} type="button" onClick={() => setAlta((p) => ({ ...p, [item]: !on }))} className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${on ? 'border-emerald-500/50 bg-emerald-500/5 text-text-primary' : 'border-border-primary text-text-secondary hover:border-orange'}`}>
                <Icon className={`h-4 w-4 flex-shrink-0 ${on ? 'text-emerald-500' : ''}`} strokeWidth={1.5} />{item}
              </button>
            )
          })}
        </div>
      </section>

      <section className="rounded-xl border border-border-primary p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-text-primary">Paso 10 · Publicación</h3>
          <span className="text-xs text-text-secondary">{enPortales} portal{enPortales === 1 ? '' : 'es'}</span>
        </div>
        <div className="space-y-2">
          {CAPTACION_PORTALES.map((p) => {
            const on = pubs[p] !== undefined
            const Icon = on ? CheckSquare : Square
            return (
              <div key={p} className={`flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 ${on ? 'border-orange/50' : 'border-border-primary'}`}>
                <button type="button" onClick={() => togglePortal(p)} className="flex w-44 items-center gap-2 text-left text-sm text-text-primary">
                  <Icon className={`h-4 w-4 flex-shrink-0 ${on ? 'text-orange' : 'text-text-tertiary'}`} strokeWidth={1.5} />{p}
                </button>
                {on && (
                  <>
                    <input className="kibah-input !h-8 min-w-[200px] flex-1 !text-xs" value={pubs[p]} onChange={(e) => setPubs((prev) => ({ ...prev, [p]: e.target.value }))} placeholder="Link del anuncio (opcional)" />
                    {pubs[p] && /^https?:\/\//.test(pubs[p]) && (
                      <a className="kibah-icon-btn" href={pubs[p]} target="_blank" rel="noopener noreferrer" aria-label={`Abrir anuncio en ${p}`}><ExternalLink className="h-4 w-4" strokeWidth={1.5} /></a>
                    )}
                  </>
                )}
              </div>
            )
          })}
        </div>
      </section>

      <div className="flex flex-wrap justify-end gap-2">
        <button className="kibah-btn-secondary" disabled={saving} onClick={() => guardarForm()}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Save className="h-4 w-4" strokeWidth={1.5} />}Guardar
        </button>
        {!publicada && (
          <button className="kibah-btn-primary" disabled={saving || enPortales === 0} title={enPortales === 0 ? 'Marca al menos un portal' : undefined} onClick={() => guardarForm({ estatus: CAPTACION_ESTATUS.PUBLICADA, paso: Math.max(c.paso, 10) }, 'Captación marcada como publicada')}>
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />Marcar como publicada
          </button>
        )}
      </div>
    </div>
  )
}

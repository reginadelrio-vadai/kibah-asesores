'use client'

import { useState } from 'react'
import { FileClock, Loader2, Save } from 'lucide-react'
import type { CaptacionTabProps } from '../types'
import { DocumentosLista } from './DocumentosLista'

const CONTRATO = 'contrato_corretaje'

/** Paso 6: contrato de corretaje. La generación queda pendiente hasta tener la plantilla. */
export function ContratoTab(props: CaptacionTabProps) {
  const { detalle, guardar, onChanged, toast } = props
  const { captacion: c, documentos } = detalle
  const [fecha, setFecha] = useState(c.contrato_firmado_at ?? '')
  const [saving, setSaving] = useState(false)

  const guardarFecha = async () => {
    setSaving(true)
    await guardar({ contrato_firmado_at: fecha || null }, fecha ? 'Fecha de firma guardada' : 'Fecha de firma borrada')
    setSaving(false)
  }

  return (
    <div className="space-y-5">
      <div className="flex gap-3 rounded-xl border border-dashed border-amber-500/50 bg-amber-500/5 p-4">
        <FileClock className="h-5 w-5 flex-shrink-0 text-amber-600 dark:text-amber-400" strokeWidth={1.5} />
        <div>
          <div className="text-sm font-semibold text-text-primary">Plantilla pendiente</div>
          <p className="mt-0.5 text-xs text-text-secondary">
            La generación automática del contrato de corretaje se activa cuando se cargue la plantilla oficial de Kibah.
            Mientras tanto, sube aquí el contrato firmado y registra la fecha de firma.
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-border-primary p-4">
        <h3 className="mb-3 text-sm font-semibold text-text-primary">Fecha de firma</h3>
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-48"><input className="kibah-input" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} aria-label="Fecha de firma" /></div>
          <button className="kibah-btn-primary" disabled={saving || fecha === (c.contrato_firmado_at ?? '')} onClick={guardarFecha}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Save className="h-4 w-4" strokeWidth={1.5} />}Guardar
          </button>
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-sm font-semibold text-text-primary">Contrato firmado</h3>
        <DocumentosLista
          captacionId={c.id}
          documentos={documentos.filter((d) => d.categoria === CONTRATO)}
          categorias={[CONTRATO]}
          onChanged={onChanged}
          toast={toast}
          vacio="Todavía no se sube el contrato de corretaje firmado."
        />
      </section>
    </div>
  )
}

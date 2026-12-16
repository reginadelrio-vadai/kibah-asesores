'use client'

import { useEffect, useState } from 'react'
import { CalendarPlus, Loader2 } from 'lucide-react'
import { apiFetch } from '@/lib/utils/api-client'
import { CITA_ESTATUS } from '@/lib/utils/constants'
import { CitaForm } from '@/components/citas/CitaForm'
import { CitaItem } from '@/components/citas/CitaItem'
import type { CitaListItem } from '@/types/citas'
import type { FichaTabProps } from './types'

/** Pestaña Citas del lead: agendar, marcar realizada / no asistió / cancelada, editar y borrar. */
export function CitasTab({ detalle, onChanged, toast }: FichaTabProps) {
  const leadId = detalle.lead.id
  const [citas, setCitas] = useState<CitaListItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [form, setForm] = useState<'nueva' | string | null>(null)

  useEffect(() => {
    let vivo = true
    apiFetch<{ data: CitaListItem[] }>(`/api/leads/${leadId}/citas`)
      .then((r) => { if (vivo) { setCitas(r.data); setError(null) } })
      .catch((e: Error) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [leadId, version])

  // onChanged recarga la ficha: el encabezado muestra la etapa nueva si la cita movió al lead.
  const listo = async (msg: string, tipo: 'success' | 'warning' = 'success') => {
    setForm(null)
    setVersion((v) => v + 1)
    await onChanged(msg, tipo)
  }
  const falla = (msg: string) => toast(msg, 'error')
  const desarrollos = detalle.desarrollos.map((d) => ({ id: d.desarrollo_id, nombre: d.nombre_kibah }))
  const editando = citas?.find((c) => c.id === form)

  const cuenta = (s: string) => citas?.filter((c) => c.estatus === s).length ?? 0

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-text-secondary">
          {citas ? `${citas.length} citas · ${cuenta(CITA_ESTATUS.REALIZADA)} realizadas · ${cuenta(CITA_ESTATUS.AGENDADA)} agendadas · ${cuenta(CITA_ESTATUS.NO_ASISTIO)} no asistió` : ' '}
        </p>
        {form === null && (
          <button className="kibah-btn-primary" onClick={() => setForm('nueva')}>
            <CalendarPlus className="h-4 w-4" strokeWidth={1.5} />Agendar cita
          </button>
        )}
      </div>

      {form === 'nueva' && <CitaForm leadId={leadId} desarrollos={desarrollos} onSaved={listo} onError={falla} onCancel={() => setForm(null)} />}
      {editando && <CitaForm key={editando.id} leadId={leadId} desarrollos={desarrollos} cita={editando} onSaved={listo} onError={falla} onCancel={() => setForm(null)} />}

      {error && <p className="kibah-error">{error}</p>}
      {!citas && !error && <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>}
      {citas?.length === 0 && form === null && <p className="rounded-lg border border-dashed border-border-primary p-6 text-center text-sm text-text-secondary">Este lead no tiene citas.</p>}
      <ul className="space-y-2">
        {citas?.filter((c) => c.id !== form).map((c) => (
          <CitaItem key={c.id} cita={c} onEditar={() => setForm(c.id)} onChanged={listo} onError={falla} />
        ))}
      </ul>
    </div>
  )
}

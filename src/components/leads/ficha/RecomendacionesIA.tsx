'use client'

import { useEffect, useState } from 'react'
import { Link2, Loader2, RefreshCw, Sparkles } from 'lucide-react'
import { Pill } from '@/components/ui/Pill'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { formatFechaHora, formatMXN } from '@/lib/utils/fechas'
import { firmaPerfil } from '@/lib/utils/recomendaciones'
import { LEAD_DESARROLLO_ORIGEN } from '@/lib/utils/constants'
import type { LeadListItem, Recomendacion, RecomendacionesGuardadas } from '@/types/leads'
import { DesarrolloCard } from './DesarrolloCard'
import type { ToastFn } from './types'

interface Props {
  lead: LeadListItem
  ligados: Set<number>
  onLigado: (msg: string) => Promise<void>
  onVerUnidades: (id: number, nombre: string | null) => void
  toast: ToastFn
}

/**
 * La IA cruza el formulario de presupuesto con el inventario y recomienda desarrollos (padres).
 * El resultado se guarda en el lead: al volver a abrir la ficha se muestra sin llamar a la IA (no gasta tokens).
 */
export function RecomendacionesIA({ lead, ligados, onLigado, onVerUnidades, toast }: Props) {
  const [loading, setLoading] = useState(false)
  const [res, setRes] = useState<RecomendacionesGuardadas | null>(null)
  const [cargadas, setCargadas] = useState<string | null>(null)
  const [ligando, setLigando] = useState<number | null>(null)

  // Recomendaciones guardadas del lead (sin IA).
  useEffect(() => {
    let vivo = true
    apiFetch<{ data: RecomendacionesGuardadas | null }>(`/api/leads/${lead.id}/recomendaciones`)
      .then((r) => { if (vivo) setRes(r.data) })
      .catch(() => {})
      .finally(() => { if (vivo) setCargadas(lead.id) })
    return () => { vivo = false }
  }, [lead.id])

  const leyendo = cargadas !== lead.id
  const desactualizadas = !!res && res.perfil !== firmaPerfil(lead)

  /** forzar: vuelve a llamar a la IA aunque haya recomendaciones guardadas con el mismo formulario. */
  const buscar = async (forzar: boolean) => {
    setLoading(true)
    try {
      const r = await apiFetch<{ data: RecomendacionesGuardadas }>(`/api/leads/${lead.id}/recomendaciones`, { method: 'POST', body: jsonBody({ forzar }) })
      setRes(r.data)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo buscar', 'error')
    } finally {
      setLoading(false)
    }
  }

  const ligar = async (r: Recomendacion) => {
    setLigando(r.desarrollo_id)
    try {
      await apiFetch(`/api/leads/${lead.id}/desarrollos`, {
        method: 'POST',
        body: jsonBody({ desarrollo_id: r.desarrollo_id, origen: LEAD_DESARROLLO_ORIGEN.IA, razon: r.razones.join(' · ') }),
      })
      await onLigado(`${r.nombre_kibah ?? 'Desarrollo'} ligado al lead`)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo ligar', 'error')
    } finally {
      setLigando(null)
    }
  }

  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-4 dark:border-violet-500/30 dark:bg-violet-500/5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-sm font-semibold text-violet-700 dark:text-violet-300">
            <Sparkles className="h-4 w-4" strokeWidth={1.5} /> Propiedades recomendadas por IA
          </div>
          <p className="mt-0.5 text-xs text-text-secondary">
            Cruza su presupuesto ({formatMXN(lead.presupuesto)}){lead.zona ? `, zona ${lead.zona}` : ''}{lead.motivo ? `, ${lead.motivo.toLowerCase()}` : ''} con los desarrollos del inventario.
          </p>
        </div>
        <button className="kibah-btn-primary !bg-violet-600 hover:!bg-violet-700" onClick={() => buscar(!!res && !desactualizadas)} disabled={loading || leyendo || !lead.presupuesto}>
          {loading || leyendo ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : res ? <RefreshCw className="h-4 w-4" strokeWidth={1.5} /> : <Sparkles className="h-4 w-4" strokeWidth={1.5} />}
          {loading ? 'Analizando…' : !res ? 'Recomendar desarrollos' : desactualizadas ? 'Actualizar recomendaciones' : 'Volver a buscar'}
        </button>
      </div>
      {res?.guardadas_at && (
        <p className="mt-2 text-xs text-text-tertiary">
          Guardadas el {formatFechaHora(res.guardadas_at)}.
          {desactualizadas ? <span className="text-amber-600"> El formulario cambió desde entonces: actualízalas para que la IA use los datos nuevos.</span> : ' Se muestran sin volver a consultar a la IA.'}
        </p>
      )}
      {!lead.presupuesto && <p className="mt-2 text-xs text-amber-600">Captura el presupuesto en el formulario para usar la recomendación.</p>}

      {res && res.data.length === 0 && (
        <p className="mt-3 rounded-lg border border-dashed border-border-primary p-4 text-center text-sm text-text-secondary">
          No hay desarrollos con unidades cerca de su presupuesto. Sugiere ampliar el rango con el cliente.
        </p>
      )}
      {res && res.data.length > 0 && (
        <>
          {res.fuente === 'reglas' && <p className="mt-2 text-xs text-text-tertiary">La IA no respondió; se muestran por coincidencia de precio y zona.</p>}
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {res.data.map((r) => (
              <DesarrolloCard
                key={r.desarrollo_id}
                nombre={r.nombre_kibah}
                colonia={r.colonia}
                alcaldia={r.alcaldia}
                precioMin={r.precio_min}
                precioMax={r.precio_max}
                imagen={r.imagen_principal}
                footer={
                  <>
                    <button className="kibah-btn-secondary !py-1 text-xs" onClick={() => onVerUnidades(r.desarrollo_id, r.nombre_kibah)}>Ver unidades</button>
                    <button className="kibah-btn-primary !py-1 text-xs" disabled={ligados.has(r.desarrollo_id) || ligando === r.desarrollo_id} onClick={() => ligar(r)}>
                      <Link2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      {ligados.has(r.desarrollo_id) ? 'Ligado' : 'Ligar al lead'}
                    </button>
                  </>
                }
              >
                <div className="mt-1"><Pill color="violet">{r.score}% de coincidencia</Pill></div>
                <ul className="mt-1 space-y-0.5 text-[11px] text-text-secondary">
                  {r.razones.map((t) => <li key={t}>• {t}</li>)}
                </ul>
              </DesarrolloCard>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

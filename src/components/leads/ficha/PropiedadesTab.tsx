'use client'

import { useEffect, useMemo, useState } from 'react'
import { Search, Sparkles, Trash2 } from 'lucide-react'
import { Pill } from '@/components/ui/Pill'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { LEAD_DESARROLLO_ORIGEN } from '@/lib/utils/constants'
import type { LeadDesarrollo } from '@/types/leads'
import { DesarrolloCard } from './DesarrolloCard'
import { DesarrolloUnidades } from './DesarrolloUnidades'
import { PerfilForm } from './PerfilForm'
import { RecomendacionesIA } from './RecomendacionesIA'
import type { FichaTabProps } from './types'

type Resultado = Pick<LeadDesarrollo, 'nombre_kibah' | 'colonia' | 'alcaldia' | 'precio_min' | 'precio_max' | 'imagen_principal'> & { id: number }

export function PropiedadesTab({ detalle, onChanged, toast }: FichaTabProps) {
  const { lead, desarrollos } = detalle
  const [viendo, setViendo] = useState<{ id: number; nombre: string | null } | null>(null)
  const [q, setQ] = useState('')
  const [resultados, setResultados] = useState<Resultado[]>([])
  const ligados = useMemo(() => new Set(desarrollos.map((d) => d.desarrollo_id)), [desarrollos])

  useEffect(() => {
    if (q.trim().length < 2) return
    const t = setTimeout(() => {
      apiFetch<{ data: Resultado[] }>(`/api/leads/desarrollos/buscar?q=${encodeURIComponent(q.trim())}`)
        .then((r) => setResultados(r.data))
        .catch(() => setResultados([]))
    }, 300)
    return () => clearTimeout(t)
  }, [q])

  const ligar = async (id: number, nombre: string | null) => {
    try {
      await apiFetch(`/api/leads/${lead.id}/desarrollos`, { method: 'POST', body: jsonBody({ desarrollo_id: id, origen: LEAD_DESARROLLO_ORIGEN.MANUAL }) })
      setQ('')
      setResultados([])
      await onChanged(`${nombre ?? 'Desarrollo'} ligado al lead`)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo ligar', 'error')
    }
  }

  const quitar = async (id: number) => {
    try {
      await apiFetch(`/api/leads/${lead.id}/desarrollos?desarrollo_id=${id}`, { method: 'DELETE' })
      await onChanged('Desarrollo quitado')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo quitar', 'error')
    }
  }

  if (viendo) {
    return (
      <DesarrolloUnidades
        lead={lead}
        desarrolloId={viendo.id}
        nombre={viendo.nombre}
        onBack={() => setViendo(null)}
        onPdfGuardado={(msg) => onChanged(msg)}
        toast={toast}
      />
    )
  }

  return (
    <div className="space-y-4">
      <PerfilForm key={lead.updated_at} lead={lead} onSaved={() => onChanged()} toast={toast} />
      <RecomendacionesIA lead={lead} ligados={ligados} onLigado={(m) => onChanged(m)} onVerUnidades={(id, nombre) => setViendo({ id, nombre })} toast={toast} />

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-semibold text-text-primary">Desarrollos ligados ({desarrollos.length})</div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" strokeWidth={1.5} />
            <input className="kibah-input !pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ligar otro desarrollo…" />
            {q.trim().length >= 2 && resultados.length > 0 && (
              <div className="kibah-modal-solid absolute right-0 z-10 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-border-primary shadow-lg">
                {resultados.map((r) => (
                  <button key={r.id} disabled={ligados.has(r.id)} className="block w-full px-3 py-2 text-left text-sm text-text-primary hover:bg-bg-secondary disabled:opacity-50" onClick={() => ligar(r.id, r.nombre_kibah)}>
                    {r.nombre_kibah} <span className="text-xs capitalize text-text-tertiary">{r.colonia ?? r.alcaldia ?? ''}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        {desarrollos.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border-primary p-6 text-center text-sm text-text-secondary">
            Aún no hay desarrollos ligados. Usa la recomendación de IA o búscalos arriba.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {desarrollos.map((d) => (
              <DesarrolloCard
                key={d.desarrollo_id}
                nombre={d.nombre_kibah}
                colonia={d.colonia}
                alcaldia={d.alcaldia}
                precioMin={d.precio_min}
                precioMax={d.precio_max}
                imagen={d.imagen_principal}
                footer={
                  <>
                    <button className="kibah-icon-btn text-text-tertiary hover:text-red-500" onClick={() => quitar(d.desarrollo_id)} aria-label="Quitar"><Trash2 className="h-4 w-4" strokeWidth={1.5} /></button>
                    <button className="kibah-btn-primary !py-1 text-xs" onClick={() => setViendo({ id: d.desarrollo_id, nombre: d.nombre_kibah })}>Ver unidades y PDF</button>
                  </>
                }
              >
                {d.origen === LEAD_DESARROLLO_ORIGEN.IA && <div className="mt-1"><Pill color="violet" icon={Sparkles}>Sugerido por IA</Pill></div>}
                {d.razon && <p className="mt-1 line-clamp-2 text-[11px] text-text-secondary">{d.razon}</p>}
              </DesarrolloCard>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

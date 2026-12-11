'use client'

import { useState } from 'react'
import { Banknote, CalendarCheck, HandCoins, Loader2, Plus, Search, Users } from 'lucide-react'
import { Kpi } from '@/components/ui/Kpi'
import { useFinanzasOperaciones } from '@/hooks/useFinanzasOperaciones'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { formatMXN } from '@/lib/utils/fechas'
import { OPERACION_ESTATUS_LABELS } from '@/lib/utils/constants'
import type { FinanzasCatalogos, Operacion } from '@/types/finanzas'
import type { ToastType } from '@/components/ui/Toast'
import { OperacionCard } from './OperacionCard'
import { OperacionModal } from './OperacionModal'

interface Props {
  catalogos: FinanzasCatalogos
  toast: (msg: string, type?: ToastType) => void
}

/** Pestaña 1: comisión por operación, con KPIs, cobro y reparto. */
export function OperacionesTab({ catalogos, toast }: Props) {
  const [estatus, setEstatus] = useState('')
  const [q, setQ] = useState('')
  const [modal, setModal] = useState<{ op: Operacion | null } | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const { ops, resumen, loading, loadingMore, error, hasMore, mas, reload } = useFinanzasOperaciones(estatus, q)

  const accion = async (op: Operacion, a: 'cobrada' | 'reparto_pagado', valor: boolean) => {
    setBusy(op.id)
    try {
      await apiFetch(`/api/finanzas/operaciones/${op.id}`, { method: 'POST', body: jsonBody({ accion: a, valor }) })
      toast(a === 'cobrada' ? (valor ? 'Cobrada: se registró el ingreso en el flujo' : 'Regresó a por cobrar') : (valor ? 'Reparto pagado: se registró el gasto' : 'Reparto marcado como pendiente'))
      reload()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo actualizar', 'error')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div>
      {resumen && (
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi label="Por cobrar (apartados)" value={formatMXN(resumen.porCobrar)} sub={`${resumen.operacionesPendientes} operaciones`} icon={HandCoins} tone="orange" />
          <Kpi label="Restante Kibah por cobrar" value={formatMXN(resumen.porCobrarKibah)} icon={Banknote} tone="navy" />
          <Kpi label="Cobrado este mes" value={formatMXN(resumen.cobradoMes)} icon={CalendarCheck} tone="green" />
          <Kpi label="Reparto por pagar al equipo" value={formatMXN(resumen.repartoPorPagar)} sub={`${resumen.operaciones} operaciones activas`} icon={Users} tone="violet" />
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" strokeWidth={1.5} />
          <input className="kibah-input !w-64 pl-8" placeholder="Cliente, propiedad o unidad…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="kibah-input !w-44" value={estatus} onChange={(e) => setEstatus(e.target.value)} aria-label="Estatus">
          <option value="">Todas</option>
          {Object.entries(OPERACION_ESTATUS_LABELS).map(([id, l]) => <option key={id} value={id}>{l}</option>)}
        </select>
        <div className="flex-1" />
        <button className="kibah-btn-primary" onClick={() => setModal({ op: null })}><Plus className="h-4 w-4" strokeWidth={1.5} />Nueva operación</button>
      </div>

      {error && <p className="kibah-error mb-3">{error}</p>}
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>
      ) : ops.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-primary p-10 text-center text-sm text-text-secondary">
          Aún no hay operaciones. Se crean solas cuando un lead pasa a Apartado, o regístralas con “Nueva operación”.
        </p>
      ) : (
        <div className="space-y-3">
          {ops.map((op) => (
            <OperacionCard key={op.id} op={op} busy={busy === op.id} onEdit={() => setModal({ op })} onAccion={(a, v) => accion(op, a, v)} />
          ))}
        </div>
      )}
      {hasMore && !loading && (
        <div className="mt-4 flex justify-center">
          <button className="kibah-btn-secondary" onClick={mas} disabled={loadingMore}>{loadingMore && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}Cargar más</button>
        </div>
      )}
      {modal && (
        <OperacionModal
          op={modal.op}
          catalogos={catalogos}
          onClose={() => setModal(null)}
          onSaved={(m) => { setModal(null); toast(m); reload() }}
          onError={(m) => toast(m, 'error')}
        />
      )}
    </div>
  )
}

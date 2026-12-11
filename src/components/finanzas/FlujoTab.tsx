'use client'

import { useCallback, useEffect, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Clock, Loader2, Pencil, Plus, Scale, Trash2 } from 'lucide-react'
import { Kpi } from '@/components/ui/Kpi'
import { Pill } from '@/components/ui/Pill'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import type { ToastType } from '@/components/ui/Toast'
import { apiFetch } from '@/lib/utils/api-client'
import { formatMXN, hoyLocal } from '@/lib/utils/fechas'
import { MOVIMIENTO_ESTATUS, MOVIMIENTO_TIPOS } from '@/lib/utils/constants'
import type { Movimiento, MovimientosTotales } from '@/types/finanzas'
import { MesNav } from './MesNav'
import { MovimientoModal } from './MovimientoModal'
import { formatFecha } from './fecha'

interface Resp {
  data: Movimiento[]
  totales: MovimientosTotales | null
  pagination: { next_cursor: string | null }
}

/** Pestaña 2: flujo de efectivo (ingresos y gastos) por mes. */
export function FlujoTab({ toast }: { toast: (msg: string, type?: ToastType) => void }) {
  const [mes, setMes] = useState(() => hoyLocal().slice(0, 7))
  const [tipo, setTipo] = useState('')
  const [movs, setMovs] = useState<Movimiento[]>([])
  const [totales, setTotales] = useState<MovimientosTotales | null>(null)
  const [cursor, setCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [modal, setModal] = useState<{ mov: Movimiento | null; tipo: string } | null>(null)
  const [borrar, setBorrar] = useState<Movimiento | null>(null)

  const qs = `mes=${mes}&tipo=${tipo}`
  useEffect(() => {
    let vivo = true
    apiFetch<Resp>(`/api/finanzas/movimientos?${qs}`)
      .then((r) => { if (vivo) { setMovs(r.data); setTotales(r.totales); setCursor(r.pagination.next_cursor); setError(null) } })
      .catch((e: Error) => { if (vivo) setError(e.message) })
      .finally(() => { if (vivo) setLoading(false) })
    return () => { vivo = false }
  }, [qs, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const mas = async () => {
    if (!cursor) return
    try {
      const r = await apiFetch<Resp>(`/api/finanzas/movimientos?${qs}&cursor=${cursor}`)
      setMovs((p) => [...p, ...r.data])
      setCursor(r.pagination.next_cursor)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo cargar', 'error')
    }
  }

  const confirmarBorrar = async () => {
    if (!borrar) return
    try {
      await apiFetch(`/api/finanzas/movimientos/${borrar.id}`, { method: 'DELETE' })
      toast('Movimiento borrado')
      reload()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo borrar', 'error')
    } finally {
      setBorrar(null)
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <MesNav mes={mes} onChange={setMes} />
        <select className="kibah-input !w-40" value={tipo} onChange={(e) => setTipo(e.target.value)} aria-label="Tipo">
          <option value="">Ingresos y gastos</option>
          <option value={MOVIMIENTO_TIPOS.INGRESO}>Solo ingresos</option>
          <option value={MOVIMIENTO_TIPOS.GASTO}>Solo gastos</option>
        </select>
        <div className="flex-1" />
        <button className="kibah-btn-secondary" onClick={() => setModal({ mov: null, tipo: MOVIMIENTO_TIPOS.GASTO })}><Plus className="h-4 w-4" strokeWidth={1.5} />Gasto</button>
        <button className="kibah-btn-primary" onClick={() => setModal({ mov: null, tipo: MOVIMIENTO_TIPOS.INGRESO })}><Plus className="h-4 w-4" strokeWidth={1.5} />Ingreso</button>
      </div>

      {totales && (
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi label="Ingresos del mes" value={formatMXN(totales.ingresos)} icon={ArrowUpRight} tone="green" />
          <Kpi label="Gastos del mes" value={formatMXN(totales.gastos)} icon={ArrowDownRight} tone="red" />
          <Kpi label="Neto" value={formatMXN(totales.neto)} icon={Scale} tone={totales.neto >= 0 ? 'navy' : 'red'} />
          <Kpi label="Programado (neto)" value={formatMXN(totales.programados)} sub="Aún no realizado" icon={Clock} tone="violet" />
        </div>
      )}

      {error && <p className="kibah-error mb-3">{error}</p>}
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>
      ) : movs.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-primary p-10 text-center text-sm text-text-secondary">Sin movimientos en este mes.</p>
      ) : (
        <div className="kibah-card kibah-card-flat overflow-x-auto p-0">
          <table className="kibah-table">
            <thead><tr><th>Fecha</th><th>Concepto</th><th>Categoría</th><th>Estatus</th><th className="text-right">Monto</th><th /></tr></thead>
            <tbody>
              {movs.map((m) => {
                const ingreso = m.tipo === MOVIMIENTO_TIPOS.INGRESO
                return (
                  <tr key={m.id}>
                    <td className="whitespace-nowrap text-xs">{formatFecha(m.fecha)}</td>
                    <td><div className="text-sm text-text-primary">{m.concepto}</div>{m.notas && <div className="text-[11px] text-text-tertiary">{m.notas}</div>}</td>
                    <td className="text-xs text-text-secondary">{m.categoria ?? '—'}</td>
                    <td>{m.estatus === MOVIMIENTO_ESTATUS.PROGRAMADO ? <Pill color="violet">Programado</Pill> : <Pill color="slate">Realizado</Pill>}</td>
                    <td className={`whitespace-nowrap text-right font-semibold tabular-nums ${ingreso ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                      {ingreso ? '+' : '−'}{formatMXN(m.monto)}
                    </td>
                    <td className="whitespace-nowrap text-right">
                      <button className="kibah-icon-btn" onClick={() => setModal({ mov: m, tipo: m.tipo })} aria-label="Editar"><Pencil className="h-4 w-4" strokeWidth={1.5} /></button>
                      <button className="kibah-icon-btn text-text-tertiary hover:text-red-500" onClick={() => setBorrar(m)} aria-label="Borrar"><Trash2 className="h-4 w-4" strokeWidth={1.5} /></button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {cursor && !loading && <div className="mt-4 flex justify-center"><button className="kibah-btn-secondary" onClick={mas}>Cargar más</button></div>}

      {modal && (
        <MovimientoModal
          mov={modal.mov}
          tipoInicial={modal.tipo}
          onClose={() => setModal(null)}
          onSaved={(msg) => { setModal(null); toast(msg); reload() }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}
      {borrar && (
        <ConfirmDialog title="Borrar movimiento" message={`¿Borrar "${borrar.concepto}"?`} confirmLabel="Borrar" variant="danger" onConfirm={confirmarBorrar} onCancel={() => setBorrar(null)} />
      )}
    </div>
  )
}

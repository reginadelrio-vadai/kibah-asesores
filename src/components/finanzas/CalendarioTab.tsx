'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Loader2, Scale } from 'lucide-react'
import { Kpi } from '@/components/ui/Kpi'
import { apiFetch } from '@/lib/utils/api-client'
import { formatMXN, hoyLocal } from '@/lib/utils/fechas'
import type { CalendarioEvento, CalendarioMes } from '@/types/finanzas'
import { MesNav } from './MesNav'
import { formatFecha } from './fecha'

/** Pestaña 3: qué se cobra y qué se paga en el mes, según la fecha estimada de cobro/entrega. */
export function CalendarioTab() {
  const [mes, setMes] = useState(() => hoyLocal().slice(0, 7))
  const [data, setData] = useState<CalendarioMes | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    apiFetch<{ data: CalendarioMes }>(`/api/finanzas/calendario?mes=${mes}`)
      .then((r) => { if (vivo) { setData(r.data); setError(null) } })
      .catch((e: Error) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [mes])

  const porDia = useMemo(() => {
    const m = new Map<string, CalendarioEvento[]>()
    for (const e of data?.mes === mes ? data.eventos : []) m.set(e.fecha, [...(m.get(e.fecha) ?? []), e])
    return [...m.entries()]
  }, [data, mes])

  const cargando = !data || data.mes !== mes

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2">
        <MesNav mes={mes} onChange={setMes} />
      </div>
      {error && <p className="kibah-error mb-3">{error}</p>}
      {cargando && !error ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>
      ) : data && (
        <>
          <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Kpi label="Por cobrar" value={formatMXN(data.porCobrar)} icon={ArrowUpRight} tone="green" />
            <Kpi label="Por pagar" value={formatMXN(data.porPagar)} icon={ArrowDownRight} tone="red" />
            <Kpi label="Neto del mes" value={formatMXN(data.neto)} icon={Scale} tone={data.neto >= 0 ? 'navy' : 'red'} />
          </div>
          {porDia.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border-primary p-10 text-center text-sm text-text-secondary">Sin cobros ni pagos programados en este mes.</p>
          ) : (
            <div className="space-y-4">
              {porDia.map(([fecha, eventos]) => (
                <section key={fecha}>
                  <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-text-tertiary">{formatFecha(fecha)}</h3>
                  <div className="space-y-1.5">
                    {eventos.map((e) => (
                      <div key={e.id} className="flex items-center gap-3 rounded-xl border border-border-primary px-3 py-2.5">
                        {e.tipo === 'cobro'
                          ? <ArrowUpRight className="h-4 w-4 flex-shrink-0 text-emerald-500" strokeWidth={1.5} />
                          : <ArrowDownRight className="h-4 w-4 flex-shrink-0 text-red-500" strokeWidth={1.5} />}
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm text-text-primary">{e.concepto}</div>
                          {e.detalle && <div className="truncate text-[11px] text-text-tertiary">{e.detalle}</div>}
                        </div>
                        <span className={`whitespace-nowrap text-sm font-semibold tabular-nums ${e.tipo === 'cobro' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                          {e.tipo === 'cobro' ? '+' : '−'}{formatMXN(e.monto)}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
          {data.sinFecha.length > 0 && (
            <div className="mt-6 rounded-xl border border-amber-300/60 bg-amber-50/50 p-3 dark:border-amber-500/30 dark:bg-amber-500/5">
              <div className="mb-1 text-sm font-semibold text-text-primary">Por cobrar sin fecha estimada ({data.sinFecha.length})</div>
              <p className="mb-2 text-xs text-text-secondary">Ponles fecha de cobro o de entrega en la pestaña de operaciones para verlas en el calendario.</p>
              <ul className="space-y-1">
                {data.sinFecha.map((s) => (
                  <li key={s.id} className="flex justify-between text-xs"><span className="text-text-secondary">{s.cliente}</span><span className="font-medium tabular-nums text-text-primary">{formatMXN(s.comision)}</span></li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  )
}

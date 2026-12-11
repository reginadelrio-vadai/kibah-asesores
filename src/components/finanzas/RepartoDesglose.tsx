import { formatMXN } from '@/lib/utils/fechas'
import type { RepartoMontos } from '@/types/finanzas'

interface Props {
  montos: RepartoMontos
  pcts: { asesor: number; director: number; captacion: number }
  nombres?: { asesor?: string | null; director?: string | null; captacion?: string | null }
}

/** Comisión → asesor, director comercial, captación y restante Kibah con sus socios. */
export function RepartoDesglose({ montos, pcts, nombres = {} }: Props) {
  const fila = (label: string, pct: number | null, monto: number, quien?: string | null, fuerte = false) => (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <span className={`text-xs ${fuerte ? 'font-semibold text-text-primary' : 'text-text-secondary'}`}>
        {label}{pct !== null && <span className="text-text-tertiary"> · {pct}%</span>}
        {quien && <span className="text-text-tertiary"> · {quien}</span>}
      </span>
      <span className={`text-xs tabular-nums ${fuerte ? 'font-bold text-text-primary' : 'font-medium text-text-primary'}`}>{formatMXN(monto)}</span>
    </div>
  )
  return (
    <div className="divide-y divide-border-primary">
      {fila('Comisión total', null, montos.comision, null, true)}
      <div>
        {fila('Asesor', pcts.asesor, montos.asesor, nombres.asesor)}
        {fila('Director comercial', pcts.director, montos.director, nombres.director)}
        {fila('Captación', pcts.captacion, montos.captacion, nombres.captacion)}
      </div>
      <div>
        {fila('Restante Kibah', null, montos.kibah, null, true)}
        {montos.socios.map((s) => (
          <div key={s.nombre} className="pl-3">{fila(s.nombre, s.pct, s.monto)}</div>
        ))}
      </div>
    </div>
  )
}

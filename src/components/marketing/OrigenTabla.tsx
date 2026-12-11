import type { FilaOrigen } from '@/types/marketing'
import { fmtEntero, fmtMoneda, fmtPct } from './format'

/** Embudo del CRM agrupado por origen del lead (Whaapy, Meta, Referido...). */
export function OrigenTabla({ filas }: { filas: FilaOrigen[] }) {
  return (
    <div className="kibah-card kibah-card-flat overflow-x-auto">
      <table className="kibah-table w-full">
        <thead>
          <tr>
            <th className="text-left">Origen</th>
            <th className="text-right">Leads</th>
            <th className="text-right">Citas</th>
            <th className="text-right">Apartados</th>
            <th className="text-right">Conversión</th>
            <th className="text-right">Comisión</th>
          </tr>
        </thead>
        <tbody>
          {filas.length === 0 && (
            <tr><td colSpan={6} className="text-center text-text-secondary">Sin leads en este periodo.</td></tr>
          )}
          {filas.map((o) => (
            <tr key={o.origen}>
              <td className="font-medium">{o.origen}</td>
              <td className="text-right">{fmtEntero(o.leads)}</td>
              <td className="text-right">{fmtEntero(o.citas)}</td>
              <td className="text-right">{fmtEntero(o.apartados)}</td>
              <td className="text-right">{fmtPct(o.leads > 0 ? o.apartados / o.leads : null)}</td>
              <td className="text-right font-semibold">{o.comision > 0 ? fmtMoneda(o.comision) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

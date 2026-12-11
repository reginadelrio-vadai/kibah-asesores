import { Pill } from '@/components/ui/Pill'
import type { FilaCampania } from '@/types/marketing'
import { costoPor, fmtEntero, fmtMoneda, fmtPct } from './format'

const FUENTE: Record<FilaCampania['fuente'], { label: string; color: 'blue' | 'amber' | 'slate' }> = {
  meta: { label: 'Meta', color: 'blue' },
  crm: { label: 'Solo CRM', color: 'amber' },
  organico: { label: 'Orgánico', color: 'slate' },
}

/** Una fila por campaña: inversión de Meta contra leads, citas, apartados y comisión del CRM. */
export function CampaniasTabla({ filas }: { filas: FilaCampania[] }) {
  if (filas.length === 0) {
    return <p className="rounded-xl border border-dashed border-border-primary p-8 text-center text-sm text-text-secondary">Sin campañas ni leads en este periodo.</p>
  }
  return (
    <div className="kibah-card kibah-card-flat overflow-x-auto">
      <table className="kibah-table w-full">
        <thead>
          <tr>
            <th className="text-left">Campaña</th>
            <th className="text-right">Inversión</th>
            <th className="text-right">Clics / CTR</th>
            <th className="text-right">Leads Meta</th>
            <th className="text-right">Leads CRM</th>
            <th className="text-right">Costo / lead</th>
            <th className="text-right">Citas</th>
            <th className="text-right">Apartados</th>
            <th className="text-right">Costo / apartado</th>
            <th className="text-right">Comisión</th>
            <th className="text-right">ROI</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => {
            const leads = Math.max(f.leads_meta, f.leads_crm)
            const roi = f.inversion > 0 ? (f.comision - f.inversion) / f.inversion : null
            return (
              <tr key={`${f.fuente}-${f.campaign_id ?? f.campana}`}>
                <td className="max-w-[260px]">
                  <div className="truncate font-medium" title={f.campana}>{f.campana}</div>
                  <Pill color={FUENTE[f.fuente].color}>{FUENTE[f.fuente].label}</Pill>
                </td>
                <td className="text-right">{f.fuente === 'meta' ? fmtMoneda(f.inversion) : '—'}</td>
                <td className="text-right">{f.fuente === 'meta' ? `${fmtEntero(f.clics)} · ${f.ctr.toFixed(2)}%` : '—'}</td>
                <td className="text-right">{f.fuente === 'meta' ? fmtEntero(f.leads_meta) : '—'}</td>
                <td className="text-right">{fmtEntero(f.leads_crm)}</td>
                <td className="text-right">{fmtMoneda(costoPor(f.inversion, leads))}</td>
                <td className="text-right">{fmtEntero(f.citas)}</td>
                <td className="text-right">{fmtEntero(f.apartados)}</td>
                <td className="text-right">{fmtMoneda(costoPor(f.inversion, f.apartados))}</td>
                <td className="text-right font-semibold">{f.comision > 0 ? fmtMoneda(f.comision) : '—'}</td>
                <td className={`text-right font-semibold ${roi !== null && roi < 0 ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'}`}>{fmtPct(roi)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

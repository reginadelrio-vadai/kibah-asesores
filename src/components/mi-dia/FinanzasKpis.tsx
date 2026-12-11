import { HandCoins, TrendingUp, Wallet } from 'lucide-react'
import { Kpi } from '@/components/ui/Kpi'
import { formatMXN } from '@/lib/utils/fechas'
import type { MiDiaFinanzas } from '@/types/finanzas'

interface Props {
  f: MiDiaFinanzas
  /** true = "Todo el equipo": se muestra la comisión total de Kibah, no la parte del asesor. */
  equipo: boolean
}

/** Comisiones por cobrar, cobradas en el mes y valor del pipeline abierto. */
export function FinanzasKpis({ f, equipo }: Props) {
  return (
    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Kpi
        label={equipo ? 'Comisiones por cobrar (Kibah)' : 'Mis comisiones por cobrar'}
        value={formatMXN(f.porCobrar)}
        sub={`${f.operacionesPendientes} operación${f.operacionesPendientes === 1 ? '' : 'es'} en apartado`}
        icon={HandCoins}
        tone="orange"
      />
      <Kpi label="Cobrado este mes" value={formatMXN(f.cobradasMes)} icon={Wallet} tone="green" />
      <Kpi
        label="Valor en pipeline"
        value={formatMXN(f.pipelineValor)}
        sub={`${f.pipelineLeads} leads abiertos`}
        icon={TrendingUp}
        tone="violet"
      />
    </div>
  )
}

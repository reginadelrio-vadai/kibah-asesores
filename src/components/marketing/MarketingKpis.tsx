import { BadgeDollarSign, CalendarCheck, Megaphone, PiggyBank, TrendingUp, Users } from 'lucide-react'
import { Kpi } from '@/components/ui/Kpi'
import type { MarketingTotales } from '@/types/marketing'
import { fmtEntero, fmtMoneda, fmtPct } from './format'

export function MarketingKpis({ t }: { t: MarketingTotales }) {
  return (
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
      <Kpi label="Inversión" value={fmtMoneda(t.inversion)} icon={Megaphone} tone="navy" />
      <Kpi label="Leads" value={fmtEntero(t.leads_crm)} sub={`${fmtEntero(t.leads_meta)} según Meta · ${fmtMoneda(t.costo_lead)} c/u`} icon={Users} tone="violet" />
      <Kpi label="Citas" value={fmtEntero(t.citas)} sub={`${fmtMoneda(t.costo_cita)} por cita`} icon={CalendarCheck} tone="orange" />
      <Kpi label="Apartados" value={fmtEntero(t.apartados)} sub={`${fmtMoneda(t.costo_apartado)} por apartado`} icon={PiggyBank} tone="green" />
      <Kpi label="Comisión generada" value={fmtMoneda(t.comision)} icon={BadgeDollarSign} tone="green" />
      <Kpi label="ROI de la pauta" value={fmtPct(t.roi)} sub="(comisión − inversión) / inversión" icon={TrendingUp} tone={t.roi !== null && t.roi < 0 ? 'red' : 'green'} />
    </div>
  )
}

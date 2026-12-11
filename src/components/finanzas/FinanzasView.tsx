'use client'

import { useState } from 'react'
import { CalendarRange, HandCoins, Loader2, Wallet } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Tabs, type TabItem } from '@/components/ui/Tabs'
import { useToast } from '@/hooks/useToast'
import { useFinanzasCatalogos } from '@/hooks/useFinanzasCatalogos'
import { FINANZAS_TABS } from '@/lib/utils/constants-finanzas'
import { OperacionesTab } from './OperacionesTab'
import { FlujoTab } from './FlujoTab'
import { CalendarioTab } from './CalendarioTab'

type TabId = (typeof FINANZAS_TABS)[keyof typeof FINANZAS_TABS]

const TABS: TabItem<TabId>[] = [
  { id: FINANZAS_TABS.OPERACIONES, label: 'Comisión por operación', icon: HandCoins },
  { id: FINANZAS_TABS.FLUJO, label: 'Flujo de efectivo', icon: Wallet },
  { id: FINANZAS_TABS.CALENDARIO, label: 'Calendario de cobros y pagos', icon: CalendarRange },
]

export function FinanzasView() {
  const [tab, setTab] = useState<TabId>(FINANZAS_TABS.OPERACIONES)
  const { catalogos, error } = useFinanzasCatalogos()
  const { show, node } = useToast()

  return (
    <div>
      <PageHeader title="Finanzas" subtitle="Comisiones por operación, flujo de efectivo y calendario de cobros y pagos." />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      <div className="pt-5">
        {error && <p className="kibah-error">{error}</p>}
        {tab === FINANZAS_TABS.OPERACIONES && (catalogos
          ? <OperacionesTab catalogos={catalogos} toast={show} />
          : !error && <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>)}
        {tab === FINANZAS_TABS.FLUJO && <FlujoTab toast={show} />}
        {tab === FINANZAS_TABS.CALENDARIO && <CalendarioTab />}
      </div>
      {node}
    </div>
  )
}

'use client'

import { BadgeCheck, Crown, FileClock, Loader2, Tag, Timer } from 'lucide-react'
import { Kpi } from '@/components/ui/Kpi'
import { CAPTACION_ACTIVIDAD_DIAS } from '@/lib/utils/constants'
import type { CaptacionResumen as Resumen } from '@/types/captacion'

interface Props {
  resumen: Resumen | null
  error: string | null
  onActividad: () => void
}

/** Indicadores de arriba de Captación (como Mi Día). */
export function CaptacionResumen({ resumen: r, error, onActividad }: Props) {
  if (error) return <p className="kibah-error mb-4">{error}</p>
  if (!r) return <div className="mb-5 flex h-[92px] items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-orange" strokeWidth={1.5} /></div>
  return (
    <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <Kpi label="En proceso" value={r.enProceso} sub="Aún no listas para comercializar" icon={Timer} tone="navy" />
      <Kpi label="Exclusivas" value={r.exclusivas} sub="Modalidad exclusiva" icon={Crown} tone="orange" />
      <Kpi label="Esperando documentos" value={r.esperandoDocumentos} sub="En etapa de documentación" icon={FileClock} tone="red" />
      <Kpi label="Listas para comercializar" value={r.listas} icon={BadgeCheck} tone="green" />
      <button type="button" onClick={onActividad} className="rounded-2xl text-left transition-shadow hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange">
        <Kpi label="Actividad Whaapy" value={r.etiquetadosRecientes} sub={`Etiquetados en ${CAPTACION_ACTIVIDAD_DIAS} días · ver historial`} icon={Tag} tone="violet" />
      </button>
    </div>
  )
}

'use client'

import { MapPin } from 'lucide-react'
import { Pill } from '@/components/ui/Pill'
import { formatMXNCorto } from '@/lib/utils/fechas'
import { CAPTACION_ESTATUS, CAPTACION_MODALIDADES } from '@/lib/utils/constants'
import { CAPTACION_ESTATUS_LABELS } from '@/lib/utils/constants-captacion'
import type { CaptacionListItem } from '@/types/captacion'
import { PasoBarra } from './PasoProgreso'

interface Props {
  captacion: CaptacionListItem
  mostrarAsesor: boolean
  onOpen: (id: string) => void
}

export function CaptacionCard({ captacion: c, mostrarAsesor, onOpen }: Props) {
  const ubicacion = [c.calle, c.colonia].filter(Boolean).join(', ')
  return (
    <button
      type="button"
      onClick={() => onOpen(c.id)}
      className="kibah-card kibah-card-flat block w-full cursor-pointer p-3 text-left transition-shadow hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-text-primary">{c.propietario}</div>
          <div className="truncate text-[11px] text-text-tertiary">{c.telefono ?? c.email ?? '—'}</div>
        </div>
        {c.precio_esperado ? <span className="text-xs font-bold text-text-primary">{formatMXNCorto(c.precio_esperado)}</span> : null}
      </div>
      {ubicacion && (
        <div className="mt-1.5 flex items-center gap-1 truncate text-[11px] text-text-secondary">
          <MapPin className="h-3 w-3 flex-shrink-0" strokeWidth={1.5} />{ubicacion}
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-1">
        {c.tipo_propiedad && <Pill>{c.tipo_propiedad}</Pill>}
        {c.operacion && <Pill color="blue">{c.operacion === 'venta' ? 'Venta' : 'Renta'}</Pill>}
        {c.modalidad === CAPTACION_MODALIDADES.EXCLUSIVA && <Pill color="orange">Exclusiva</Pill>}
        {c.estatus !== CAPTACION_ESTATUS.ACTIVA && (
          <Pill color={c.estatus === CAPTACION_ESTATUS.PUBLICADA ? 'green' : 'red'}>{CAPTACION_ESTATUS_LABELS[c.estatus] ?? c.estatus}</Pill>
        )}
      </div>
      <div className="mt-2.5"><PasoBarra paso={c.paso} /></div>
      {mostrarAsesor && <div className="mt-2 truncate text-[11px] text-text-secondary">{c.asesor_nombre ?? 'Sin asignar'}</div>}
    </button>
  )
}

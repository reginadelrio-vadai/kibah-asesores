import { Building2 } from 'lucide-react'
import { formatMXNCorto } from '@/lib/utils/fechas'

interface DesarrolloCardProps {
  nombre: string | null
  colonia: string | null
  alcaldia: string | null
  precioMin: number | null
  precioMax: number | null
  imagen: string | null
  children?: React.ReactNode
  footer?: React.ReactNode
}

export function DesarrolloCard({ nombre, colonia, alcaldia, precioMin, precioMax, imagen, children, footer }: DesarrolloCardProps) {
  const rango = precioMin || precioMax
    ? `${formatMXNCorto(precioMin ?? precioMax)}${precioMax && precioMax !== precioMin ? ` – ${formatMXNCorto(precioMax)}` : ''}`
    : 'Sin precio'
  return (
    <div className="overflow-hidden rounded-xl border border-border-primary">
      <div className="flex gap-3 p-3">
        <div className="h-16 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-bg-secondary">
          {imagen
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={imagen} alt="" className="h-full w-full object-cover" loading="lazy" />
            : <div className="flex h-full items-center justify-center"><Building2 className="h-6 w-6 text-text-tertiary" strokeWidth={1.5} /></div>}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-text-primary">{nombre ?? 'Sin nombre'}</div>
          <div className="truncate text-xs capitalize text-text-secondary">{[colonia, alcaldia].filter(Boolean).join(' · ') || '—'}</div>
          <div className="mt-0.5 text-xs font-semibold text-text-primary">{rango}</div>
          {children}
        </div>
      </div>
      {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-border-primary bg-bg-secondary/40 px-3 py-2">{footer}</div>}
    </div>
  )
}

import { Bath, BedDouble, Car, ExternalLink, MapPin, Ruler, Sparkles } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { displayValue, formatM2, formatPrice } from '@/lib/utils/format'
import { formatMXN } from '@/lib/utils/fechas'
import type { Captacion, FichaPropiedad } from '@/types/captacion'

function Spec({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border-primary px-3 py-2">
      <div className="flex items-center gap-1.5 text-[11px] text-text-tertiary"><Icon className="h-3.5 w-3.5" strokeWidth={1.5} />{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-text-primary">{value}</div>
    </div>
  )
}

/** Ficha comercial de la propiedad ligada (datos de base_kibah). */
export function FichaComercial({ p }: { p: FichaPropiedad }) {
  return (
    <article className="kibah-card kibah-card-flat overflow-hidden">
      {p.imagen_principal && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.imagen_principal} alt={p.nombre_kibah ?? 'Propiedad'} className="h-48 w-full object-cover" />
      )}
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-text-primary">{displayValue(p.nombre_kibah)}{p.unidad ? ` · ${p.unidad}` : ''}</h3>
            <div className="mt-0.5 flex items-center gap-1 text-xs text-text-secondary">
              <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} />{[p.direccion, p.colonia, p.alcaldia].filter(Boolean).join(', ') || '—'}
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-bold text-orange">{formatPrice(p.precio_unidad)}</div>
            <div className="text-[11px] text-text-tertiary">{p.id_propiedad}{p.disponibilidad ? ` · ${p.disponibilidad}` : ''}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Spec icon={Ruler} label="m² totales" value={formatM2(p.m2_totales)} />
          <Spec icon={BedDouble} label="Recámaras" value={displayValue(p.num_recamaras)} />
          <Spec icon={Bath} label="Baños" value={displayValue(p.num_banos)} />
          <Spec icon={Car} label="Estacionamiento" value={displayValue(p.estacionamiento)} />
        </div>
        {p.amenidades && (
          <div>
            <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-text-primary"><Sparkles className="h-3.5 w-3.5 text-orange" strokeWidth={1.5} />Amenidades</div>
            <p className="whitespace-pre-line text-xs text-text-secondary">{p.amenidades}</p>
          </div>
        )}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-secondary">
          {p.m2_habitables && <span>Habitables: {formatM2(p.m2_habitables)}</span>}
          {p.bodega && <span>Bodega: {p.bodega}</span>}
          {p.tipo_entrega && <span>Entrega: {p.tipo_entrega}</span>}
          {p.link_drive && (
            <a className="inline-flex items-center gap-1 text-orange hover:underline" href={p.link_drive} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-3 w-3" strokeWidth={1.5} />Fotos y archivos (Drive)
            </a>
          )}
        </div>
      </div>
    </article>
  )
}

/** Resumen de lo capturado en la captación, junto a la ficha. */
export function FichaCaptacion({ c }: { c: Captacion }) {
  const filas: [string, string][] = [
    ['Propietario', c.propietario],
    ['Teléfono', displayValue(c.telefono)],
    ['Ubicación', [c.calle, c.colonia, c.alcaldia].filter(Boolean).join(', ') || '—'],
    ['Tipo', displayValue(c.tipo_propiedad)],
    ['Operación', displayValue(c.operacion)],
    ['Situación', displayValue(c.situacion)],
    ['Precio esperado', c.precio_esperado ? formatMXN(c.precio_esperado) : '—'],
    ['Modalidad', displayValue(c.modalidad)],
    ['Comisión', c.pct_comision !== null ? `${c.pct_comision}%` : '—'],
  ]
  return (
    <aside className="h-fit rounded-xl border border-border-primary p-4">
      <div className="mb-3 text-sm font-semibold text-text-primary">Datos de la captación</div>
      <dl className="space-y-2">
        {filas.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 text-xs">
            <dt className="text-text-tertiary">{k}</dt>
            <dd className="text-right font-medium capitalize text-text-primary">{v}</dd>
          </div>
        ))}
      </dl>
      {c.caracteristicas && (
        <div className="mt-3 border-t border-border-primary pt-3">
          <div className="mb-1 text-[11px] text-text-tertiary">Características</div>
          <p className="whitespace-pre-line text-xs text-text-secondary">{c.caracteristicas}</p>
        </div>
      )}
    </aside>
  )
}

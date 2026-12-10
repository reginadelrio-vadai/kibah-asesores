'use client'

import { hasFullAccess } from '@/lib/utils/roles'
import { Bed, Bath, Ruler, Pencil, Trash2, FilePlus, FileCheck, Layers } from 'lucide-react'
import type { Property, UserRole } from '@/types'
import { formatPrice, displayValue } from '@/lib/utils/format'
import { capitalize } from '@/lib/utils/format'

function disponibilidadBadge(value: string | null | undefined): string {
  if (!value) return ''
  const v = value.toLowerCase()
  if (v.includes('dispon')) return 'kibah-badge kibah-badge-disponible'
  if (v.includes('apart')) return 'kibah-badge kibah-badge-apartado'
  if (v.includes('rent')) return 'kibah-badge kibah-badge-rentado'
  return 'kibah-badge kibah-badge-disponible'
}

function preventaBadge(value: string | null | undefined): string {
  if (!value) return ''
  const v = value.toLowerCase()
  if (v.includes('inmediata')) return 'kibah-badge kibah-badge-entrega'
  return 'kibah-badge kibah-badge-preventa'
}

interface PropertyCardProps {
  property: Property
  onClick: (property: Property) => void
  role?: UserRole
  onEdit?: (property: Property) => void
  onDelete?: (property: Property) => void
  visibleColumnNames?: Set<string>
  pdfSelected?: boolean
  onTogglePdf?: (property: Property) => void
}

export function PropertyCard({ property, onClick, role, onEdit, onDelete, visibleColumnNames, pdfSelected, onTogglePdf }: PropertyCardProps) {
  const isAdmin = hasFullAccess(role)
  const show = (col: string) => isAdmin || !visibleColumnNames || visibleColumnNames.has(col)

  return (
    <button
      onClick={() => onClick(property)}
      className="kibah-card w-full text-left group p-5 cursor-pointer"
    >
      {/* Admin actions */}
      {/* Actions row — PDF + admin buttons on one line */}
      {(onEdit || onDelete || onTogglePdf) && (
        <div className="flex items-center justify-end gap-1 mb-2">
          {onTogglePdf && (
            <button
              onClick={(e) => { e.stopPropagation(); onTogglePdf(property) }}
              className={`p-1.5 rounded-[var(--radius-sm)] transition-colors cursor-pointer
                ${pdfSelected ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10' : 'text-text-tertiary hover:text-orange hover:bg-orange/10'}`}
              title={pdfSelected ? 'En PDF' : 'Agregar al PDF'}
            >
              {pdfSelected ? <FileCheck className="w-4 h-4" strokeWidth={1.5} /> : <FilePlus className="w-4 h-4" strokeWidth={1.5} />}
            </button>
          )}
          {/* Cada botón aparece solo si el rol tiene ese permiso (el padre pasa o no el handler). */}
          {(onEdit || onDelete) && (
            <>
              {onEdit && <button
                onClick={(e) => { e.stopPropagation(); onEdit(property) }}
                className="p-1.5 rounded-[var(--radius-sm)] text-text-secondary hover:text-orange hover:bg-orange/10 transition-colors cursor-pointer"
                title="Editar"
              >
                <Pencil className="w-4 h-4" strokeWidth={1.5} />
              </button>}
              {onDelete && <button
                onClick={(e) => { e.stopPropagation(); onDelete(property) }}
                className="p-1.5 rounded-[var(--radius-sm)] text-text-secondary hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                title="Eliminar"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.5} />
              </button>}
            </>
          )}
        </div>
      )}

      {/* Badges */}
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        {show('disponibilidad') && property.disponibilidad && (
          <span className={disponibilidadBadge(property.disponibilidad)}>
            {property.disponibilidad}
          </span>
        )}
        {show('tipo_preventa') && property.tipo_preventa && (
          <span className={preventaBadge(property.tipo_preventa)}>
            {capitalize(property.tipo_preventa)}
          </span>
        )}
      </div>

      {/* Title: el desarrollo (padre) al que pertenece la unidad */}
      {show('nombre_kibah') && (
        <>
          <p className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-orange mb-0.5">
            <Layers className="w-3 h-3" strokeWidth={1.5} /> Desarrollo
          </p>
          <h3 className="kibah-card-title mb-0.5 line-clamp-1">
            {displayValue(property.nombre_kibah || property.nombre_desarrollador)}
          </h3>
        </>
      )}
      {(() => {
        const unidad = show('unidad') && property.unidad ? `Unidad ${property.unidad}` : null
        // Torre / nombre comercial, si no es el mismo texto que el título.
        const torre = show('nombre_desarrollador') && property.nombre_desarrollador && property.nombre_kibah
          && property.nombre_desarrollador.trim().toLowerCase() !== property.nombre_kibah.trim().toLowerCase()
          ? property.nombre_desarrollador : null
        const parts = [unidad, torre].filter(Boolean)
        return parts.length > 0 ? (
          <p className="text-[12px] text-text-tertiary mb-1 line-clamp-1">{parts.join(' · ')}</p>
        ) : null
      })()}
      {(show('colonia') || show('alcaldia')) && (
        <p className="kibah-card-location mb-3">
          {show('colonia') ? displayValue(property.colonia) : ''}
          {show('alcaldia') && property.alcaldia ? `, ${property.alcaldia}` : ''}
        </p>
      )}

      {/* Price */}
      {show('precio_unidad') && (
        <p className="kibah-card-price mb-4">
          {formatPrice(property.precio_unidad)}
        </p>
      )}

      {/* Features */}
      <div className="flex items-center gap-4">
        {show('num_recamaras') && property.num_recamaras && (
          <span className="kibah-card-spec">
            <Bed className="w-[14px] h-[14px]" strokeWidth={1.5} />
            {property.num_recamaras}
          </span>
        )}
        {show('num_banos') && property.num_banos && (
          <span className="kibah-card-spec">
            <Bath className="w-[14px] h-[14px]" strokeWidth={1.5} />
            {property.num_banos}
          </span>
        )}
        {show('m2_totales') && property.m2_totales && (
          <span className="kibah-card-spec">
            <Ruler className="w-[14px] h-[14px]" strokeWidth={1.5} />
            {property.m2_totales} m²
          </span>
        )}
      </div>
    </button>
  )
}

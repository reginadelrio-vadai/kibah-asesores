'use client'

import { Search, User, Users } from 'lucide-react'
import { LEAD_ESTADOS, LEAD_ESTADO_LABELS, LEAD_FILTROS, LEAD_FILTRO_LABELS } from '@/lib/utils/constants'
import type { LeadEstado } from '@/types/leads'
import { FILTROS_VACIOS, type LeadsFiltrosState } from '@/hooks/useLeadsBoard'
import type { LeadsCatalogos } from '@/hooks/useLeadsCatalogos'
import { RangoFechas } from './RangoFechas'

const seg = (on: boolean) =>
  `flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${on ? 'bg-orange text-white' : 'text-text-secondary hover:text-text-primary'}`

interface Props {
  filtros: LeadsFiltrosState
  onChange: (f: LeadsFiltrosState) => void
  catalogos: LeadsCatalogos
}

export function LeadsFiltros({ filtros, onChange, catalogos }: Props) {
  const chips = Object.values(LEAD_FILTROS).filter((c) => c !== LEAD_FILTROS.SIN_ASIGNAR || catalogos.isAdmin)
  const conFechas = [filtros.creadoDesde, filtros.creadoHasta, filtros.actividadDesde, filtros.actividadHasta, filtros.mensajeDesde, filtros.mensajeHasta].some(Boolean)
  const mios = !!filtros.asesor && filtros.asesor === catalogos.userId
  const toggle = (c: string) =>
    onChange({ ...filtros, chips: filtros.chips.includes(c) ? filtros.chips.filter((x) => x !== c) : [...filtros.chips, c] })

  return (
    <div className="mb-4 space-y-3">
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" strokeWidth={1.5} />
          <input className="kibah-input !pl-9" value={filtros.q} onChange={(e) => onChange({ ...filtros, q: e.target.value })} placeholder="Buscar por nombre, teléfono o email" />
        </div>
        <select className="kibah-input !w-52" value={filtros.etapa} onChange={(e) => onChange({ ...filtros, etapa: e.target.value })} aria-label="Etapa">
          <option value="">Todas las etapas</option>
          {catalogos.etapas.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
        </select>
        <select
          className={`kibah-input !w-52 ${filtros.estado !== LEAD_ESTADOS.ACTIVOS ? '!border-orange' : ''}`}
          value={filtros.estado}
          onChange={(e) => onChange({ ...filtros, estado: e.target.value as LeadEstado })}
          aria-label="Estado"
        >
          {Object.values(LEAD_ESTADOS).map((s) => <option key={s} value={s}>{LEAD_ESTADO_LABELS[s]}</option>)}
        </select>
        {catalogos.isAdmin && (
          <>
            <div className="flex rounded-lg border border-border-primary p-0.5" role="group" aria-label="De quién">
              <button type="button" className={seg(!filtros.asesor)} onClick={() => onChange({ ...filtros, asesor: '' })}>
                <Users className="h-4 w-4" strokeWidth={1.5} />Todos
              </button>
              <button type="button" className={seg(mios)} onClick={() => onChange({ ...filtros, asesor: catalogos.userId })}>
                <User className="h-4 w-4" strokeWidth={1.5} />Mis leads
              </button>
            </div>
            <select
              className={`kibah-input !w-48 ${filtros.asesor && !mios ? '!border-orange' : ''}`}
              value={filtros.asesor}
              onChange={(e) => onChange({ ...filtros, asesor: e.target.value })}
              aria-label="Asesor"
            >
              <option value="">Todos los asesores</option>
              {catalogos.asesores.map((a) => <option key={a.id} value={a.id}>{a.id === catalogos.userId ? `${a.nombre} (yo)` : a.nombre}</option>)}
            </select>
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <RangoFechas
          etiqueta="Creado"
          desde={filtros.creadoDesde}
          hasta={filtros.creadoHasta}
          onChange={(creadoDesde, creadoHasta) => onChange({ ...filtros, creadoDesde, creadoHasta })}
        />
        <RangoFechas
          etiqueta="Última actividad del asesor"
          desde={filtros.actividadDesde}
          hasta={filtros.actividadHasta}
          onChange={(actividadDesde, actividadHasta) => onChange({ ...filtros, actividadDesde, actividadHasta })}
        />
        <RangoFechas
          etiqueta="Último mensaje del cliente"
          desde={filtros.mensajeDesde}
          hasta={filtros.mensajeHasta}
          onChange={(mensajeDesde, mensajeHasta) => onChange({ ...filtros, mensajeDesde, mensajeHasta })}
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {chips.map((c) => {
          const on = filtros.chips.includes(c)
          return (
            <button
              key={c}
              type="button"
              onClick={() => toggle(c)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${on ? 'border-orange bg-orange text-white' : 'border-border-primary text-text-secondary hover:border-orange hover:text-text-primary'}`}
            >
              {LEAD_FILTRO_LABELS[c]}
            </button>
          )
        })}
        {(filtros.chips.length > 0 || filtros.q || filtros.etapa || filtros.asesor || conFechas || filtros.estado !== LEAD_ESTADOS.ACTIVOS) && (
          <button className="px-2 text-xs text-text-tertiary hover:text-text-primary" onClick={() => onChange(FILTROS_VACIOS)}>
            Limpiar filtros
          </button>
        )}
      </div>
    </div>
  )
}

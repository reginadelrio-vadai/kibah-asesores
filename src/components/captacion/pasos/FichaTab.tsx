'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { FileDown, FileSpreadsheet, Link2, Loader2, PlusCircle, Search, Unlink } from 'lucide-react'
import { apiFetch } from '@/lib/utils/api-client'
import { UNIDADES_SEARCH_DEBOUNCE_MS } from '@/lib/utils/constants'
import { displayValue, formatPrice } from '@/lib/utils/format'
import type { FichaPropiedad } from '@/types/captacion'
import type { CaptacionTabProps } from '../types'
import { FichaComercial, FichaCaptacion } from './FichaComercial'
import { formPropiedadDesdeCaptacion } from '@/lib/utils/captacion-propiedad'
import { CAPTACION_PDFS } from '@/lib/utils/constants-captacion'
import { descargarArchivo } from './descargas'

// El formulario de Propiedades solo se descarga si alguien da de alta desde aquí.
const PropertyForm = dynamic(() => import('@/components/properties/PropertyForm').then((m) => m.PropertyForm))

interface Props extends CaptacionTabProps {
  /** Dirección/Gerencia: pueden dar de alta la propiedad en el inventario desde la captación. */
  puedeDarAlta: boolean
}

/** Paso 8: ficha comercial ligada a la propiedad de base_kibah (existente o dada de alta aquí). */
export function FichaTab({ detalle, guardar, toast, puedeDarAlta }: Props) {
  const c = detalle.captacion
  const [ficha, setFicha] = useState<FichaPropiedad | null>(null)
  const [cargando, setCargando] = useState(!!c.id_propiedad)
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [resultados, setResultados] = useState<FichaPropiedad[] | null>(null)
  const [buscando, setBuscando] = useState(false)
  const [dandoAlta, setDandoAlta] = useState(false)
  const [bajandoTemplate, setBajandoTemplate] = useState(false)

  useEffect(() => {
    if (!c.id_propiedad) return
    let vivo = true
    apiFetch<{ data: FichaPropiedad | null }>(`/api/captaciones/${c.id}/ficha`)
      .then((r) => { if (vivo) { setFicha(r.data); setError(null) } })
      .catch((e: Error) => { if (vivo) setError(e.message) })
      .finally(() => { if (vivo) setCargando(false) })
    return () => { vivo = false }
  }, [c.id, c.id_propiedad])

  useEffect(() => {
    const term = q.trim()
    if (term.length < 2) return
    let vivo = true
    const t = setTimeout(() => {
      setBuscando(true)
      apiFetch<{ data: FichaPropiedad[] }>(`/api/captaciones/propiedades?q=${encodeURIComponent(term)}`)
        .then((r) => { if (vivo) setResultados(r.data) })
        .catch((e: Error) => { if (vivo) setError(e.message) })
        .finally(() => { if (vivo) setBuscando(false) })
    }, UNIDADES_SEARCH_DEBOUNCE_MS)
    return () => { vivo = false; clearTimeout(t) }
  }, [q])

  const ligar = async (p: FichaPropiedad) => {
    if (await guardar({ id_propiedad: p.id_propiedad }, 'Propiedad ligada a la ficha comercial')) {
      setFicha(p)
      setQ('')
      setResultados(null)
    }
  }

  const desligar = async () => {
    if (await guardar({ id_propiedad: null }, 'Propiedad desligada')) setFicha(null)
  }

  const ligada = c.id_propiedad ? ficha : null

  const template = async () => {
    setBajandoTemplate(true)
    try {
      await descargarArchivo(`/api/captaciones/${c.id}/template-carga`, `Carga-propiedad-folio-${c.folio}.xlsx`)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo generar el template', 'error')
    } finally {
      setBajandoTemplate(false)
    }
  }

  /** Recién creada en Propiedades: se liga sola a la captación. */
  const creada = async (p?: { id_propiedad?: string | null }) => {
    if (!p?.id_propiedad) return
    setCargando(true)
    if (!(await guardar({ id_propiedad: p.id_propiedad }, 'Propiedad dada de alta y ligada'))) setCargando(false)
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        {error && <p className="kibah-error">{error}</p>}
        {c.id_propiedad && cargando && <div className="flex justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-orange" strokeWidth={1.5} /></div>}
        {c.id_propiedad && !cargando && !ligada && (
          <p className="rounded-xl border border-dashed border-border-primary p-6 text-center text-sm text-text-secondary">
            La propiedad {c.id_propiedad} ya no existe en el inventario. Liga otra.
          </p>
        )}
        {ligada && (
          <>
            <FichaComercial p={ligada} />
            <div className="flex justify-end">
              <button className="kibah-btn-secondary" onClick={desligar}><Unlink className="h-4 w-4" strokeWidth={1.5} />Desligar propiedad</button>
            </div>
          </>
        )}

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-primary p-4">
          <div>
            <h3 className="text-sm font-semibold text-text-primary">Integración de información</h3>
            <p className="text-xs text-text-secondary">Requisitos de Kibah para dar de alta una propiedad y el template de carga con lo capturado en esta captación.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a className="kibah-btn-secondary" href={CAPTACION_PDFS.REQUISITOS} target="_blank" rel="noopener noreferrer" download>
              <FileDown className="h-4 w-4" strokeWidth={1.5} />Requisitos (PDF)
            </a>
            <button className="kibah-btn-secondary" disabled={bajandoTemplate} onClick={template}>
              {bajandoTemplate ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <FileSpreadsheet className="h-4 w-4" strokeWidth={1.5} />}Template de carga (Excel)
            </button>
          </div>
        </section>

        {!c.id_propiedad && (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-primary p-4">
            <div>
              <h3 className="text-sm font-semibold text-text-primary">¿Aún no está en el inventario?</h3>
              <p className="text-xs text-text-secondary">
                {puedeDarAlta
                  ? 'Dala de alta en Propiedades con los datos de esta captación; se liga sola al guardar.'
                  : 'Pide a Dirección o Gerencia que la den de alta desde esta pestaña, o lígala abajo si ya existe.'}
              </p>
            </div>
            {puedeDarAlta && (
              <button className="kibah-btn-primary" onClick={() => setDandoAlta(true)}><PlusCircle className="h-4 w-4" strokeWidth={1.5} />Dar de alta en Propiedades</button>
            )}
          </section>
        )}

        <section className="rounded-xl border border-border-primary p-4">
          <h3 className="mb-1 text-sm font-semibold text-text-primary">{c.id_propiedad ? 'Cambiar propiedad' : 'Ligar la propiedad del inventario'}</h3>
          <p className="mb-3 text-xs text-text-secondary">Busca la propiedad ya dada de alta en Propiedades (por Nombre Kibah, ID, colonia o dirección).</p>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" strokeWidth={1.5} />
            <input className="kibah-input !pl-9" value={q} onChange={(e) => { setQ(e.target.value); if (e.target.value.trim().length < 2) setResultados(null) }} placeholder="Buscar propiedad…" />
            {buscando && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-text-tertiary" strokeWidth={1.5} />}
          </div>
          {resultados && resultados.length === 0 && <p className="mt-3 text-xs text-text-secondary">Sin resultados.</p>}
          {resultados && resultados.length > 0 && (
            <div className="mt-3 max-h-72 space-y-1.5 overflow-y-auto">
              {resultados.map((p) => (
                <button key={p.id} type="button" onClick={() => ligar(p)} className="flex w-full items-center gap-3 rounded-lg border border-border-primary px-3 py-2 text-left hover:border-orange">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-text-primary">{displayValue(p.nombre_kibah)}{p.unidad ? ` · ${p.unidad}` : ''}</div>
                    <div className="truncate text-[11px] text-text-tertiary">{p.id_propiedad} · {displayValue(p.colonia)} · {formatPrice(p.precio_unidad)}</div>
                  </div>
                  <Link2 className="h-4 w-4 flex-shrink-0 text-orange" strokeWidth={1.5} />
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      <FichaCaptacion c={c} />

      {dandoAlta && (
        <PropertyForm
          prefill={formPropiedadDesdeCaptacion(c)}
          onClose={() => setDandoAlta(false)}
          onSuccess={creada}
          onToast={(m, t) => toast(m, t)}
        />
      )}
    </div>
  )
}

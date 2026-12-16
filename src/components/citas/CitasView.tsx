'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pill } from '@/components/ui/Pill'
import { RangoFechas } from '@/components/leads/RangoFechas'
import { useLeadsCatalogos } from '@/hooks/useLeadsCatalogos'
import { apiFetch } from '@/lib/utils/api-client'
import { formatFechaHora, hoyLocal } from '@/lib/utils/fechas'
import { CITA_ESTATUS_LABELS, CITA_ESTATUS_VALORES, ROUTES } from '@/lib/utils/constants'
import type { CitaListItem, CitasResumen } from '@/types/citas'
import { CitasResumenPanel } from './CitasResumenPanel'
import { CITA_COLOR } from './citaColores'

interface Respuesta { data: CitaListItem[]; resumen: CitasResumen | null; pagination: { next_cursor: string | null } }

const inicioMes = () => `${hoyLocal().slice(0, 8)}01`

/** Análisis de citas: cuántas tuvo cada asesor en el periodo y la lista para revisarlas. */
export function CitasView() {
  const { catalogos, error: errCat } = useLeadsCatalogos()
  const [f, setF] = useState({ desde: inicioMes(), hasta: hoyLocal(), asesor: '', estatus: '' })
  const [res, setRes] = useState<{ clave: string; resumen: CitasResumen | null; lista: CitaListItem[]; cursor: string | null } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [masCargando, setMasCargando] = useState(false)

  const qs = (cursor?: string | null) => {
    const p = new URLSearchParams()
    for (const [k, v] of Object.entries(f)) if (v) p.set(k, v)
    if (cursor) p.set('cursor', cursor)
    return p.toString()
  }
  const clave = qs()

  useEffect(() => {
    let vivo = true
    apiFetch<Respuesta>(`/api/citas?${clave}`)
      .then((r) => { if (vivo) { setRes({ clave, resumen: r.resumen, lista: r.data, cursor: r.pagination.next_cursor }); setError(null) } })
      .catch((e: Error) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [clave])

  const verMas = async () => {
    if (!res?.cursor) return
    setMasCargando(true)
    try {
      const r = await apiFetch<Respuesta>(`/api/citas?${qs(res.cursor)}`)
      setRes((p) => p && { ...p, lista: [...p.lista, ...r.data], cursor: r.pagination.next_cursor })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar más citas')
    } finally {
      setMasCargando(false)
    }
  }

  if (errCat) return <p className="kibah-error">{errCat}</p>
  const cargando = !res || res.clave !== clave

  return (
    <div className="space-y-5">
      <PageHeader title="Citas" subtitle={catalogos?.isAdmin ? 'Citas de todos los asesores, por fecha de la cita' : 'Tus citas, por fecha de la cita'} />
      <div className="flex flex-wrap items-center gap-3">
        <RangoFechas etiqueta="Fecha" desde={f.desde} hasta={f.hasta} onChange={(desde, hasta) => setF((p) => ({ ...p, desde, hasta }))} />
        {catalogos?.isAdmin && (
          <select className="kibah-input !w-52" value={f.asesor} onChange={(e) => setF((p) => ({ ...p, asesor: e.target.value }))} aria-label="Asesor">
            <option value="">Todos los asesores</option>
            {catalogos.asesores.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
          </select>
        )}
        <select className="kibah-input !w-44" value={f.estatus} onChange={(e) => setF((p) => ({ ...p, estatus: e.target.value }))} aria-label="Estatus (lista)">
          <option value="">Lista: todos los estatus</option>
          {CITA_ESTATUS_VALORES.map((s) => <option key={s} value={s}>{CITA_ESTATUS_LABELS[s]}</option>)}
        </select>
        {cargando && !error && <Loader2 className="h-4 w-4 animate-spin text-text-tertiary" strokeWidth={1.5} />}
      </div>

      {error && <p className="kibah-error">{error}</p>}
      {!res && !error && <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>}
      {res?.resumen && <CitasResumenPanel resumen={res.resumen} porAsesor={!!catalogos?.isAdmin} />}

      {res && (
        <div className="kibah-card overflow-x-auto p-0">
          <table className="kibah-table w-full">
            <thead><tr><th>Fecha</th><th>Lead</th><th>Asesor</th><th>Modalidad</th><th>Desarrollo / lugar</th><th>Estatus</th></tr></thead>
            <tbody>
              {res.lista.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-sm text-text-tertiary">Sin citas con estos filtros.</td></tr>}
              {res.lista.map((c) => (
                <tr key={c.id}>
                  <td className="whitespace-nowrap">{formatFechaHora(c.fecha_at)}</td>
                  <td><Link className="font-medium text-orange hover:underline" href={`${ROUTES.LEADS}?lead=${c.lead_id}&tab=citas`}>{c.lead_nombre ?? 'Lead'}</Link></td>
                  <td>{c.asesor_nombre ?? '—'}</td>
                  <td>{c.modalidad}</td>
                  <td>{[c.desarrollo_nombre, c.lugar].filter(Boolean).join(' · ') || '—'}</td>
                  <td><Pill color={CITA_COLOR[c.estatus]}>{CITA_ESTATUS_LABELS[c.estatus]}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table>
          {res.cursor && (
            <div className="flex justify-center p-3">
              <button className="kibah-btn-secondary" onClick={verMas} disabled={masCargando}>
                {masCargando && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}Ver más
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

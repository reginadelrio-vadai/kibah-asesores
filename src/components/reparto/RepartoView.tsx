'use client'

import { useState } from 'react'
import { Loader2, Pencil, Search } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pill } from '@/components/ui/Pill'
import { useToast } from '@/hooks/useToast'
import { useReparto } from '@/hooks/useReparto'
import { pctKibah } from '@/lib/utils/comisiones'
import type { RepartoFila } from '@/types/finanzas'
import { RepartoModal } from './RepartoModal'

const pct = (n: number | null | undefined) => (n === null || n === undefined ? '—' : `${n}%`)

/** Tabla editable del reparto de comisiones por desarrollo (padre). */
export function RepartoView() {
  const [q, setQ] = useState('')
  const [editando, setEditando] = useState<RepartoFila | null>(null)
  const { filas, loading, loadingMore, error, hasMore, mas, actualizar } = useReparto(q)
  const { show, node } = useToast()

  return (
    <div>
      <PageHeader
        title="Reparto de comisiones"
        subtitle="Por desarrollo: % de comisión, cuánto se lleva el asesor, el director comercial y captación, y cómo se reparte lo que le queda a Kibah."
        actions={
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" strokeWidth={1.5} />
            <input className="kibah-input !w-64 pl-8" placeholder="Buscar desarrollo…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        }
      />
      {error && <p className="kibah-error mb-3">{error}</p>}
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>
      ) : filas.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-primary p-10 text-center text-sm text-text-secondary">No hay desarrollos que coincidan.</p>
      ) : (
        <div className="kibah-card kibah-card-flat overflow-x-auto p-0">
          <table className="kibah-table">
            <thead>
              <tr>
                <th>Propiedad</th>
                <th>Desarrollador</th>
                <th className="text-right">Comisión</th>
                <th className="text-right">Asesor</th>
                <th className="text-right">Director</th>
                <th className="text-right">Captación</th>
                <th className="text-right">Kibah</th>
                <th>Socios</th>
                <th>Esquema de cobro</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.desarrollo_id} className="cursor-pointer" onClick={() => setEditando(f)}>
                  <td>
                    <div className="font-medium text-text-primary">{f.nombre_kibah ?? `#${f.desarrollo_id}`}</div>
                    {!f.configurado && <Pill color="slate" className="mt-1">Por default</Pill>}
                  </td>
                  <td className="text-text-secondary">{f.nombre_desarrollador ?? '—'}</td>
                  <td className="text-right font-semibold">
                    {pct(f.pct_comision ?? f.pct_comision_desarrollo)}
                    {f.pct_comision !== null && <div className="text-[10px] font-normal text-orange">ajustada</div>}
                  </td>
                  <td className="text-right">{pct(f.pct_asesor)}</td>
                  <td className="text-right">{pct(f.pct_director)}</td>
                  <td className="text-right">{pct(f.pct_captacion)}</td>
                  <td className="text-right font-semibold">{pct(pctKibah(f))}</td>
                  <td className="text-xs text-text-secondary">{f.socios.map((s) => `${s.nombre} ${s.pct}%`).join(' · ')}</td>
                  <td className="max-w-[200px] truncate text-xs text-text-secondary">{f.esquema_cobro ?? '—'}</td>
                  <td>
                    <button className="kibah-icon-btn" onClick={(e) => { e.stopPropagation(); setEditando(f) }} aria-label="Editar reparto">
                      <Pencil className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {hasMore && !loading && (
        <div className="mt-4 flex justify-center">
          <button className="kibah-btn-secondary" onClick={mas} disabled={loadingMore}>
            {loadingMore && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}Cargar más
          </button>
        </div>
      )}
      {editando && (
        <RepartoModal
          fila={editando}
          onClose={() => setEditando(null)}
          onSaved={(fila, msg) => { actualizar(fila); setEditando(null); show(msg) }}
          onError={(m) => show(m, 'error')}
        />
      )}
      {node}
    </div>
  )
}

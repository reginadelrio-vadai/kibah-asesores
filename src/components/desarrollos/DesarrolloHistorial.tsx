'use client'

import { useState } from 'react'
import { AlertCircle, ChevronDown, FileUp, History, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import type { HistorialAccion, HistorialEntrada } from '@/types/historial'
import { useDesarrolloHistorial } from '@/hooks/useDesarrolloHistorial'
import { HISTORIAL_ACCION } from '@/lib/utils/constants'

interface DesarrolloHistorialProps {
  desarrolloId: number
  /** Cambia cuando se edita, borra o importa una unidad, para recargar si la sección está abierta. */
  version: number
}

const ACCION_UI: Record<HistorialAccion, { verbo: string; icon: typeof Pencil; color: string }> = {
  [HISTORIAL_ACCION.CREAR]: { verbo: 'creó', icon: Plus, color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10' },
  [HISTORIAL_ACCION.EDITAR]: { verbo: 'editó', icon: Pencil, color: 'text-orange bg-orange/10' },
  [HISTORIAL_ACCION.ELIMINAR]: { verbo: 'eliminó', icon: Trash2, color: 'text-red-500 bg-red-500/10' },
  [HISTORIAL_ACCION.IMPORTAR_PDF]: { verbo: 'subió unidades por PDF', icon: FileUp, color: 'text-blue-600 dark:text-blue-400 bg-blue-500/10' },
}

const FECHA = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
})

function sujeto(e: HistorialEntrada): string {
  if (e.accion === HISTORIAL_ACCION.IMPORTAR_PDF) return e.torre ? `· ${e.torre}` : ''
  const unidad = e.unidad ? `la unidad ${e.unidad}` : 'una unidad'
  return e.torre ? `${unidad} · ${e.torre}` : unidad
}

function Entrada({ e }: { e: HistorialEntrada }) {
  const ui = ACCION_UI[e.accion]
  const Icon = ui.icon
  const cambios = Object.entries(e.cambios ?? {})
  return (
    <li className="flex gap-3 py-3">
      <span className={`flex items-center justify-center w-7 h-7 rounded-full shrink-0 ${ui.color}`}>
        <Icon className="w-3.5 h-3.5" strokeWidth={1.5} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-text-primary">
          <span className="font-semibold">{e.usuario_nombre || e.usuario_email || 'Usuario desconocido'}</span>{' '}
          {ui.verbo} {sujeto(e)}
        </p>
        <p className="text-xs text-text-tertiary mt-0.5">{FECHA.format(new Date(e.created_at))}</p>
        {e.resumen && <p className="text-xs text-text-secondary mt-1.5">{e.resumen}</p>}
        {cambios.length > 0 && (
          <dl className="mt-1.5 space-y-1">
            {cambios.map(([columna, c]) => (
              <div key={columna} className="text-xs text-text-secondary break-words">
                <dt className="inline font-medium text-text-primary">{columna}: </dt>
                <dd className="inline">
                  <span className="line-through text-text-tertiary">{c.antes ?? 'vacío'}</span>
                  {' → '}
                  <span>{c.despues ?? 'vacío'}</span>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </li>
  )
}

/** Sección "Historial de cambios" del detalle de un desarrollo. Empieza cerrada y carga al abrirla. */
export function DesarrolloHistorial({ desarrolloId, version }: DesarrolloHistorialProps) {
  const [open, setOpen] = useState(false)
  const { entradas, loading, loadingMore, error, hasMore, loadMore, retry } = useDesarrolloHistorial(desarrolloId, open, version)

  return (
    <div className="py-4">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-tertiary hover:text-text-secondary transition-colors cursor-pointer"
      >
        <History className="w-3.5 h-3.5" strokeWidth={1.5} />
        Historial de cambios
        <ChevronDown className={`w-3.5 h-3.5 ml-auto transition-transform ${open ? 'rotate-180' : ''}`} strokeWidth={1.5} />
      </button>

      {open && (
        <div className="mt-2">
          {error ? (
            <div className="flex items-center gap-3 p-3 rounded-[var(--radius-sm)] bg-error/10 border border-error/20">
              <AlertCircle className="w-4 h-4 text-error flex-shrink-0" strokeWidth={1.5} />
              <p className="text-sm text-error flex-1">{error}</p>
              <button onClick={retry} className="text-sm font-medium text-error hover:underline cursor-pointer">Reintentar</button>
            </div>
          ) : loading ? (
            <div className="space-y-2" aria-hidden>
              {[0, 1, 2].map((i) => <div key={i} className="h-12 rounded-[var(--radius-sm)] bg-bg-tertiary animate-pulse" />)}
            </div>
          ) : entradas.length === 0 ? (
            <p className="text-sm text-text-secondary py-4 text-center">Todavía no hay cambios registrados</p>
          ) : (
            <>
              <ul className="divide-y divide-border-primary">
                {entradas.map((e) => <Entrada key={e.id} e={e} />)}
              </ul>
              {hasMore && (
                <div className="flex justify-center pt-3">
                  <button
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="inline-flex items-center gap-2 h-9 px-5 text-sm font-medium rounded-[var(--radius-sm)] bg-bg-tertiary text-text-primary hover:bg-border-primary disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {loadingMore && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />}
                    {loadingMore ? 'Cargando...' : 'Cargar más'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

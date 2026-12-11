'use client'

import { useEffect, useState } from 'react'
import { Loader2, Search, X } from 'lucide-react'
import { apiFetch } from '@/lib/utils/api-client'
import { UNIDADES_SEARCH_DEBOUNCE_MS } from '@/lib/utils/constants'

export interface OpcionBusqueda<T> {
  key: string
  label: string
  sub?: string | null
  item: T
}

interface Props<T> {
  label: string
  placeholder: string
  /** URL a la que se agrega el término (`...?q=`). */
  url: string
  mapear: (row: T) => OpcionBusqueda<T>
  seleccionado: string | null
  onSelect: (item: T | null) => void
}

/** Input con búsqueda en el servidor y lista de resultados (lead o desarrollo). */
export function BuscadorRemoto<T>({ label, placeholder, url, mapear, seleccionado, onSelect }: Props<T>) {
  const [q, setQ] = useState('')
  const [abierto, setAbierto] = useState(false)
  const [opciones, setOpciones] = useState<OpcionBusqueda<T>[]>([])
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    if (!abierto) return
    let vivo = true
    const t = setTimeout(() => {
      setCargando(true)
      apiFetch<{ data: T[] }>(`${url}${encodeURIComponent(q)}`)
        .then((r) => { if (vivo) setOpciones(r.data.map(mapear)) })
        .catch(() => { if (vivo) setOpciones([]) })
        .finally(() => { if (vivo) setCargando(false) })
    }, UNIDADES_SEARCH_DEBOUNCE_MS)
    return () => { vivo = false; clearTimeout(t) }
  }, [q, abierto, url, mapear])

  if (seleccionado) {
    return (
      <div>
        <label className="kibah-label">{label}</label>
        <div className="kibah-input flex items-center justify-between">
          <span className="truncate">{seleccionado}</span>
          <button type="button" className="text-text-tertiary hover:text-red-500" onClick={() => onSelect(null)} aria-label="Quitar"><X className="h-4 w-4" strokeWidth={1.5} /></button>
        </div>
      </div>
    )
  }

  return (
    <div className="relative">
      <label className="kibah-label">{label}</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" strokeWidth={1.5} />
        <input
          className="kibah-input pl-8"
          placeholder={placeholder}
          value={q}
          onFocus={() => setAbierto(true)}
          onBlur={() => setTimeout(() => setAbierto(false), 150)}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      {abierto && (
        <div className="kibah-modal-solid absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-border-primary shadow-lg">
          {cargando && <div className="flex justify-center py-3"><Loader2 className="h-4 w-4 animate-spin text-orange" strokeWidth={1.5} /></div>}
          {!cargando && opciones.length === 0 && <div className="px-3 py-2 text-xs text-text-tertiary">Sin resultados</div>}
          {!cargando && opciones.map((o) => (
            <button key={o.key} type="button" className="block w-full px-3 py-2 text-left hover:bg-bg-secondary" onMouseDown={(e) => e.preventDefault()} onClick={() => { onSelect(o.item); setAbierto(false); setQ('') }}>
              <div className="text-sm text-text-primary">{o.label}</div>
              {o.sub && <div className="text-[11px] text-text-tertiary">{o.sub}</div>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

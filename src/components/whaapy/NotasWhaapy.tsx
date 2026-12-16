'use client'

import { useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { formatFechaHora } from '@/lib/utils/fechas'
import { WHAAPY_NOTA_CRM_PREFIJO } from '@/lib/utils/constants'
import type { NotaWhaapy } from '@/types/whaapy-contacto'

interface Props {
  notas: NotaWhaapy[]
  /** Agrega la nota en Whaapy (y en el CRM si es un lead). Lanza Error si falla. */
  onAgregar: (texto: string) => Promise<void>
  disabled?: boolean
}

function origen(n: NotaWhaapy): string {
  if (n.texto.startsWith(WHAAPY_NOTA_CRM_PREFIJO)) return 'CRM'
  if (n.origen === 'whaapy') return 'Whaapy'
  return n.origen === 'api' ? 'Integración' : 'Whaapy'
}

/** Notas del contacto en Whaapy: lista (más recientes primero) y alta de una nueva. Whaapy no deja editarlas ni borrarlas. */
export function NotasWhaapy({ notas, onAgregar, disabled }: Props) {
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)

  const agregar = async () => {
    if (!texto.trim()) return
    setEnviando(true)
    try {
      await onAgregar(texto.trim())
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <textarea
          className="kibah-input min-h-[70px] flex-1 py-2"
          placeholder="Escribe una nota; se agrega en Whaapy con tu nombre"
          value={texto}
          maxLength={5000}
          disabled={disabled || enviando}
          onChange={(e) => setTexto(e.target.value)}
        />
        <button type="button" className="kibah-btn-primary self-start" onClick={agregar} disabled={disabled || enviando || !texto.trim()}>
          {enviando ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Plus className="h-4 w-4" strokeWidth={1.5} />}
          Agregar
        </button>
      </div>
      {notas.length === 0 && <p className="text-sm text-text-tertiary">Este contacto no tiene notas en Whaapy.</p>}
      <ul className="max-h-80 space-y-2 overflow-y-auto">
        {notas.map((n, i) => (
          <li key={n.id ?? `${n.fecha}-${i}`} className="rounded-lg border border-border-primary px-3 py-2">
            <p className="whitespace-pre-wrap text-sm text-text-primary">{n.texto}</p>
            <p className="mt-1 text-xs text-text-tertiary">
              {origen(n)}{n.fecha ? ` · ${formatFechaHora(n.fecha)}` : ''}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}

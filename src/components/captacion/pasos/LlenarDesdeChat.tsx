'use client'

import { useState } from 'react'
import { Loader2, Sparkles } from 'lucide-react'
import { apiFetch } from '@/lib/utils/api-client'
import { formatMXN } from '@/lib/utils/fechas'
import { CAPTACION_CAMPOS_IA, CAPTACION_CAMPOS_IA_NUMERICOS } from '@/lib/utils/constants-captacion'

const NUMERICOS: readonly string[] = CAPTACION_CAMPOS_IA_NUMERICOS
import type { Captacion, SugerenciaCampo } from '@/types/captacion'
import { numOrNull, type CaptacionTabProps } from '../types'

interface Fila { campo: string; valor: string; usar: boolean }

interface Props {
  captacion: Captacion
  guardar: CaptacionTabProps['guardar']
  toast: CaptacionTabProps['toast']
}

function actual(c: Captacion, campo: string): string {
  const v = (c as unknown as Record<string, unknown>)[campo]
  if (v === null || v === undefined || v === '') return '—'
  if (campo.startsWith('precio')) return formatMXN(Number(v))
  return String(v)
}

/** "Llenar desde chat": la IA lee el WhatsApp y propone valores editables antes de aplicarlos. */
export function LlenarDesdeChat({ captacion: c, guardar, toast }: Props) {
  const [filas, setFilas] = useState<Fila[] | null>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [aplicando, setAplicando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const leer = async () => {
    setLeyendo(true)
    setError(null)
    try {
      const r = await apiFetch<{ data: SugerenciaCampo[] }>(`/api/captaciones/${c.id}/llenar`, { method: 'POST' })
      setFilas(r.data.map((s) => {
        const vacio = actual(c, s.campo) === '—'
        return { campo: s.campo, valor: String(s.valor), usar: vacio }
      }))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo leer el chat')
    } finally {
      setLeyendo(false)
    }
  }

  const aplicar = async () => {
    const usar = (filas ?? []).filter((f) => f.usar && f.valor.trim())
    if (usar.length === 0) { toast('Marca al menos un campo para aplicar', 'warning'); return }
    const patch: Record<string, unknown> = {}
    for (const f of usar) patch[f.campo] = NUMERICOS.includes(f.campo) ? numOrNull(f.valor) : f.valor.trim()
    setAplicando(true)
    if (await guardar(patch, `${usar.length} campo${usar.length > 1 ? 's' : ''} llenado${usar.length > 1 ? 's' : ''} desde el chat`)) setFilas(null)
    setAplicando(false)
  }

  const editar = (i: number, cambios: Partial<Fila>) => setFilas((fs) => (fs ?? []).map((f, j) => (j === i ? { ...f, ...cambios } : f)))

  return (
    <aside className="h-fit rounded-xl border border-orange/40 bg-orange/[0.04] p-4">
      <div className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-text-primary">
        <Sparkles className="h-4 w-4 text-orange" strokeWidth={1.5} />Llenar desde chat
      </div>
      <p className="mb-3 text-xs text-text-secondary">La IA lee la conversación de WhatsApp con el propietario y te propone los datos. Revisa y edita antes de aplicar.</p>
      <button className="kibah-btn-primary w-full justify-center" disabled={leyendo || !c.telefono} onClick={leer}>
        {leyendo ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Sparkles className="h-4 w-4" strokeWidth={1.5} />}
        {leyendo ? 'Leyendo el chat…' : filas ? 'Volver a leer' : 'Llenar desde chat'}
      </button>
      {!c.telefono && <p className="mt-2 text-[11px] text-text-tertiary">Captura el teléfono del propietario para leer su chat.</p>}
      {error && <p className="kibah-error mt-3">{error}</p>}

      {filas && filas.length === 0 && <p className="mt-3 text-xs text-text-secondary">La IA no encontró datos para llenar en la conversación.</p>}
      {filas && filas.length > 0 && (
        <div className="mt-3 space-y-2.5">
          {filas.map((f, i) => (
            <div key={f.campo} className={`rounded-lg border p-2 ${f.usar ? 'border-orange/50 bg-bg-primary' : 'border-border-primary opacity-70'}`}>
              <label className="flex items-center gap-2 text-xs font-medium text-text-primary">
                <input type="checkbox" checked={f.usar} onChange={(e) => editar(i, { usar: e.target.checked })} />
                {CAPTACION_CAMPOS_IA[f.campo] ?? f.campo}
              </label>
              <div className="mt-1 text-[11px] text-text-tertiary">Actual: {actual(c, f.campo)}</div>
              {f.campo === 'caracteristicas' ? (
                <textarea className="kibah-input mt-1 !text-xs" rows={3} value={f.valor} onChange={(e) => editar(i, { valor: e.target.value, usar: true })} />
              ) : (
                <input className="kibah-input mt-1 !h-8 !text-xs" value={f.valor} onChange={(e) => editar(i, { valor: e.target.value, usar: true })} />
              )}
            </div>
          ))}
          <div className="flex gap-2">
            <button className="kibah-btn-secondary flex-1 justify-center" onClick={() => setFilas(null)}>Descartar</button>
            <button className="kibah-btn-primary flex-1 justify-center" disabled={aplicando} onClick={aplicar}>
              {aplicando && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}Aplicar
            </button>
          </div>
        </div>
      )}
    </aside>
  )
}

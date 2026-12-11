'use client'

import { useEffect, useMemo, useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { formatMXN } from '@/lib/utils/fechas'
import { descargarBlob, subirAlExpediente } from '@/lib/utils/expediente-upload'
import { CARTA_DIRECTORES } from '@/lib/utils/constants'
import type { CartaPropuestaData } from '@/components/carta-propuesta/generateCartaPdf'
import type { Property } from '@/types'
import type { FichaTabProps } from './types'

const n = (s: string) => (isNaN(Number(s)) ? 0 : Number(s))

/** Carta propuesta para una unidad de los desarrollos ligados; se guarda en el expediente. */
export function CotizacionTab({ detalle, onChanged, toast }: FichaTabProps) {
  const { lead, desarrollos } = detalle
  const [desarrolloId, setDesarrolloId] = useState<number | null>(desarrollos[0]?.desarrollo_id ?? null)
  const [unidades, setUnidades] = useState<Property[]>([])
  const [unidadId, setUnidadId] = useState<number | null>(null)
  const [f, setF] = useState({ director: '', apartado: '50000', pctEnganche: '30', pctPago: '0', mensualidades: '0' })
  const [generando, setGenerando] = useState(false)

  useEffect(() => {
    if (!desarrolloId) return
    let vivo = true
    apiFetch<{ data: Property[] }>(`/api/leads/desarrollos/${desarrolloId}/unidades`)
      .then((r) => { if (vivo) setUnidades(r.data) })
      .catch((e: Error) => toast(e.message, 'error'))
    return () => { vivo = false }
  }, [desarrolloId, toast])

  const unidad = unidades.find((u) => u.id === unidadId) ?? null
  const valor = unidad ? Number(unidad.precio_unidad) || 0 : 0

  const calc = useMemo(() => {
    const enganche = (valor * n(f.pctEnganche)) / 100
    const enMensualidades = (valor * n(f.pctPago)) / 100
    const monto = n(f.mensualidades) > 0 ? enMensualidades / n(f.mensualidades) : 0
    return { enganche, monto, escritura: Math.max(0, valor - enganche - enMensualidades) }
  }, [valor, f])

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }))

  const generar = async () => {
    if (!unidad || !f.director) return
    setGenerando(true)
    try {
      const data: CartaPropuestaData = {
        nombre_asesor: lead.asesor_nombre ?? '',
        director_ventas: f.director,
        nombre_cliente: lead.nombre,
        nombre_desarrollador: unidad.contacto_desarrollador ?? unidad.nombre_kibah ?? '',
        direccion: unidad.direccion ?? '',
        colonia: unidad.colonia ?? '',
        unidad: unidad.unidad ?? '',
        valor_departamento: valor,
        cantidad_apartado: n(f.apartado),
        enganche: calc.enganche,
        pct_enganche: n(f.pctEnganche),
        pct_pago: n(f.pctPago),
        mensualidades: n(f.mensualidades),
        monto_mensualidades: calc.monto,
        pago_escritura: calc.escritura,
      }
      const { generateCartaPdf } = await import('@/components/carta-propuesta/generateCartaPdf')
      const blob = await generateCartaPdf(data)
      const archivo = `Carta_Propuesta_${lead.nombre.replace(/[^a-zA-Z0-9]+/g, '_')}_${(unidad.unidad ?? '').replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`
      descargarBlob(blob, archivo)
      await subirAlExpediente(lead.id, blob, archivo, 'carta_propuesta', { ...data, id_propiedad: unidad.id_propiedad })
      // La unidad cotizada define el valor del cliente en el pipeline (y en Whaapy).
      if (valor > 0 && lead.valor !== valor) {
        await apiFetch(`/api/leads/${lead.id}`, { method: 'PATCH', body: jsonBody({ valor }) })
      }
      await onChanged('Carta propuesta guardada en el expediente; el valor del lead quedó en ' + formatMXN(valor))
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo generar la carta', 'error')
    } finally {
      setGenerando(false)
    }
  }

  if (desarrollos.length === 0) {
    return <p className="rounded-xl border border-dashed border-border-primary p-8 text-center text-sm text-text-secondary">Liga primero un desarrollo en la pestaña Propiedades para cotizar una de sus unidades.</p>
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="kibah-label">Desarrollo</label>
            <select className="kibah-input" value={desarrolloId ?? ''} onChange={(e) => { setDesarrolloId(Number(e.target.value)); setUnidadId(null); setUnidades([]) }}>
              {desarrollos.map((d) => <option key={d.desarrollo_id} value={d.desarrollo_id}>{d.nombre_kibah}</option>)}
            </select>
          </div>
          <div>
            <label className="kibah-label">Unidad disponible</label>
            <select className="kibah-input" value={unidadId ?? ''} onChange={(e) => setUnidadId(e.target.value ? Number(e.target.value) : null)}>
              <option value="">Elige una unidad</option>
              {unidades.map((u) => <option key={u.id} value={u.id}>{u.unidad} · {formatMXN(Number(u.precio_unidad) || null)}</option>)}
            </select>
          </div>
          <div>
            <label className="kibah-label">Director de ventas *</label>
            <select className="kibah-input" value={f.director} onChange={set('director')}>
              <option value="">Elige</option>
              {CARTA_DIRECTORES.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="kibah-label">Apartado (MXN)</label>
            <input className="kibah-input" inputMode="numeric" value={f.apartado} onChange={set('apartado')} />
          </div>
          <div>
            <label className="kibah-label">% de enganche</label>
            <input className="kibah-input" inputMode="decimal" value={f.pctEnganche} onChange={set('pctEnganche')} />
          </div>
          <div>
            <label className="kibah-label">% en mensualidades</label>
            <input className="kibah-input" inputMode="decimal" value={f.pctPago} onChange={set('pctPago')} />
          </div>
          <div>
            <label className="kibah-label">Número de mensualidades</label>
            <input className="kibah-input" inputMode="numeric" value={f.mensualidades} onChange={set('mensualidades')} />
          </div>
        </div>
        <p className="text-xs text-text-tertiary">Para casos especiales (montos a mano, Word editable) usa la página Carta Propuesta.</p>
      </div>

      <aside className="rounded-xl border border-border-primary p-4 text-sm">
        <div className="mb-2 font-semibold text-text-primary">Esquema de pago</div>
        <dl className="space-y-1.5 text-text-secondary">
          <div className="flex justify-between"><dt>Valor</dt><dd className="font-semibold text-text-primary">{formatMXN(valor || null)}</dd></div>
          <div className="flex justify-between"><dt>Apartado</dt><dd>{formatMXN(n(f.apartado))}</dd></div>
          <div className="flex justify-between"><dt>Enganche ({f.pctEnganche}%)</dt><dd>{formatMXN(calc.enganche)}</dd></div>
          <div className="flex justify-between"><dt>{f.mensualidades || 0} mensualidades</dt><dd>{formatMXN(calc.monto)}</dd></div>
          <div className="flex justify-between"><dt>A la escritura</dt><dd>{formatMXN(calc.escritura)}</dd></div>
        </dl>
        <button className="kibah-btn-primary mt-4 w-full" disabled={!unidad || !f.director || generando} onClick={generar}>
          {generando ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Download className="h-4 w-4" strokeWidth={1.5} />}
          Generar carta propuesta
        </button>
      </aside>
    </div>
  )
}

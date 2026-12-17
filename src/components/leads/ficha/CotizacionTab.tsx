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

/** Acepta "1,500,000" o "$1500000". */
const n = (s: string) => {
  const v = Number(s.replace(/[$,\s]/g, ''))
  return isNaN(v) ? 0 : v
}
const centavos = (v: number) => Math.round(v * 100) / 100
const pct2 = (v: number) => Math.round(v * 100) / 100

/** Carta propuesta para una unidad de los desarrollos ligados; se guarda en el expediente. */
export function CotizacionTab({ detalle, onChanged, toast }: FichaTabProps) {
  const { lead, desarrollos } = detalle
  const [desarrolloId, setDesarrolloId] = useState<number | null>(desarrollos[0]?.desarrollo_id ?? null)
  const [unidades, setUnidades] = useState<Property[]>([])
  const [unidadId, setUnidadId] = useState<number | null>(null)
  const [f, setF] = useState({ director: '', monto: '', apartado: '50000', enganche: '0', pctPago: '0', mensualidades: '0' })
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
  const valor = n(f.monto)

  /**
   * % enganche = enganche / monto. Total en mensualidades = monto × % de pagos; mensualidad = ese total / meses.
   * A la escritura = monto − total en mensualidades − enganche − apartado, así la suma siempre da el monto.
   */
  const calc = useMemo(() => {
    const apartado = n(f.apartado)
    const enganche = n(f.enganche)
    const meses = Math.floor(n(f.mensualidades))
    const pctEnganche = valor > 0 ? pct2((enganche / valor) * 100) : 0
    const totalMensualidades = centavos((valor * n(f.pctPago)) / 100)
    const mensualidad = meses > 0 ? centavos(totalMensualidades / meses) : 0
    const escritura = centavos(valor - totalMensualidades - enganche - apartado)
    const suma = centavos(apartado + enganche + totalMensualidades + escritura)
    return { apartado, enganche, meses, pctEnganche, totalMensualidades, mensualidad, escritura, suma }
  }, [valor, f])
  const invalido = valor <= 0 || calc.escritura < 0 || (n(f.pctPago) > 0 && calc.meses <= 0)

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }))

  const generar = async () => {
    if (!unidad || !f.director || invalido) return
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
        cantidad_apartado: calc.apartado,
        enganche: calc.enganche,
        pct_enganche: calc.pctEnganche,
        pct_pago: n(f.pctPago),
        mensualidades: calc.meses,
        monto_mensualidades: calc.mensualidad,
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
            <select
              className="kibah-input"
              value={unidadId ?? ''}
              onChange={(e) => {
                const id = e.target.value ? Number(e.target.value) : null
                setUnidadId(id)
                // El monto arranca con el precio de la unidad y se puede editar.
                const precio = Number(unidades.find((u) => u.id === id)?.precio_unidad) || 0
                setF((p) => ({ ...p, monto: precio ? String(precio) : '' }))
              }}
            >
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
            <label className="kibah-label">Monto del departamento (MXN)</label>
            <input className="kibah-input" inputMode="decimal" value={f.monto} onChange={set('monto')} placeholder="Elige una unidad o escríbelo" />
          </div>
          <div>
            <label className="kibah-label">Apartado (MXN)</label>
            <input className="kibah-input" inputMode="decimal" value={f.apartado} onChange={set('apartado')} />
          </div>
          <div>
            <label className="kibah-label">Enganche (MXN)</label>
            <input className="kibah-input" inputMode="decimal" value={f.enganche} onChange={set('enganche')} />
          </div>
          <div>
            <label className="kibah-label">% de enganche (automático)</label>
            <input className="kibah-input opacity-70" value={`${calc.pctEnganche}%`} readOnly tabIndex={-1} title="Enganche ÷ monto del departamento" />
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
          <div className="flex justify-between"><dt>Enganche ({calc.pctEnganche}%)</dt><dd>{formatMXN(calc.enganche)}</dd></div>
          <div className="flex justify-between"><dt>Total en mensualidades ({n(f.pctPago)}%)</dt><dd>{formatMXN(calc.totalMensualidades)}</dd></div>
          <div className="flex justify-between"><dt>{calc.meses} mensualidades de</dt><dd>{formatMXN(calc.mensualidad)}</dd></div>
          <div className="flex justify-between"><dt>A la escritura</dt><dd className={calc.escritura < 0 ? 'font-semibold text-red-500' : ''}>{formatMXN(calc.escritura)}</dd></div>
          <div className="flex justify-between border-t border-border-primary pt-1.5"><dt>Suma</dt><dd className="font-semibold text-text-primary">{formatMXN(calc.suma)}</dd></div>
        </dl>
        {valor > 0 && calc.escritura < 0 && <p className="mt-2 text-xs text-red-500">Apartado + enganche + mensualidades rebasan el monto: ajusta los valores.</p>}
        {n(f.pctPago) > 0 && calc.meses <= 0 && <p className="mt-2 text-xs text-red-500">Pon el número de mensualidades.</p>}
        <button className="kibah-btn-primary mt-4 w-full" disabled={!unidad || !f.director || invalido || generando} onClick={generar}>
          {generando ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Download className="h-4 w-4" strokeWidth={1.5} />}
          Generar carta propuesta
        </button>
      </aside>
    </div>
  )
}

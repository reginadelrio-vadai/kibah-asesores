'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, Download, Loader2 } from 'lucide-react'
import { apiFetch } from '@/lib/utils/api-client'
import { formatMXN } from '@/lib/utils/fechas'
import { descargarBlob, subirAlExpediente } from '@/lib/utils/expediente-upload'
import type { Property } from '@/types'
import type { LeadListItem } from '@/types/leads'
import type { ToastFn } from './types'

interface Props {
  lead: LeadListItem
  desarrolloId: number
  nombre: string | null
  onBack: () => void
  onPdfGuardado: (msg: string) => Promise<void>
  toast: ToastFn
}

interface Page { data: Property[]; pagination: { next_cursor: string | null } }

/** Unidades (hijas) del desarrollo: elegir y generar el PDF para el cliente. */
export function DesarrolloUnidades({ lead, desarrolloId, nombre, onBack, onPdfGuardado, toast }: Props) {
  const [unidades, setUnidades] = useState<Property[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [todas, setTodas] = useState(false)
  const [sel, setSel] = useState<Set<number>>(new Set())
  const [guardar, setGuardar] = useState(true)
  const [generando, setGenerando] = useState(false)

  useEffect(() => {
    let vivo = true
    apiFetch<Page>(`/api/leads/desarrollos/${desarrolloId}/unidades?disponibles=${todas ? '0' : '1'}`)
      .then((r) => { if (vivo) { setUnidades(r.data); setCursor(r.pagination.next_cursor); setLoading(false) } })
      .catch((e: Error) => { if (vivo) { toast(e.message, 'error'); setLoading(false) } })
    return () => { vivo = false }
  }, [desarrolloId, todas, toast])

  const masUnidades = async () => {
    if (!cursor) return
    const r = await apiFetch<Page>(`/api/leads/desarrollos/${desarrolloId}/unidades?disponibles=${todas ? '0' : '1'}&cursor=${cursor}`)
    setUnidades((p) => [...p, ...r.data])
    setCursor(r.pagination.next_cursor)
  }

  const toggle = (id: number) => setSel((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n })

  const generar = async () => {
    const elegidas = unidades.filter((u) => sel.has(u.id))
    if (elegidas.length === 0) return
    setGenerando(true)
    try {
      const nombres = [...new Set(elegidas.map((u) => u.nombre_kibah).filter((n): n is string => !!n))]
      const { images } = await apiFetch<{ images: Record<string, string> }>('/api/pdf/images', { method: 'POST', body: JSON.stringify({ nombres }) })
      const { generatePdf } = await import('@/components/pdf/generatePdf')
      const blob = await generatePdf(elegidas, images ?? {}, { asesorName: lead.asesor_nombre ?? undefined, clienteName: lead.nombre })
      const archivo = `Kibah-${(nombre ?? 'Propiedades').replace(/[^a-zA-Z0-9]+/g, '_')}-${lead.nombre.replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`
      descargarBlob(blob, archivo)
      if (guardar) {
        await subirAlExpediente(lead.id, blob, archivo, 'pdf_propiedades', { unidades: elegidas.map((u) => u.id_propiedad) })
        await onPdfGuardado('PDF descargado y guardado en el expediente')
      } else {
        toast('PDF descargado')
      }
      setSel(new Set())
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo generar el PDF', 'error')
    } finally {
      setGenerando(false)
    }
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <button className="kibah-btn-secondary" onClick={onBack}><ArrowLeft className="h-4 w-4" strokeWidth={1.5} />Volver</button>
        <div className="text-sm font-semibold text-text-primary">{nombre}</div>
        <label className="flex items-center gap-2 text-xs text-text-secondary">
          <input type="checkbox" checked={todas} onChange={(e) => { setLoading(true); setTodas(e.target.checked); setSel(new Set()) }} />
          Incluir no disponibles
        </label>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-orange" strokeWidth={1.5} /></div>
      ) : unidades.length === 0 ? (
        <p className="py-8 text-center text-sm text-text-secondary">Este desarrollo no tiene unidades {todas ? '' : 'disponibles '}cargadas.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border-primary">
          <table className="kibah-table w-full text-sm">
            <thead>
              <tr><th className="w-8" /><th>Unidad</th><th>Torre</th><th>Precio</th><th>m²</th><th>Rec</th><th>Baños</th><th>Estatus</th></tr>
            </thead>
            <tbody>
              {unidades.map((u) => (
                <tr key={u.id} className="cursor-pointer" onClick={() => toggle(u.id)}>
                  <td><input type="checkbox" checked={sel.has(u.id)} onChange={() => toggle(u.id)} onClick={(e) => e.stopPropagation()} /></td>
                  <td className="font-medium">{u.unidad ?? '—'}</td>
                  <td>{u.nombre_desarrollador ?? '—'}</td>
                  <td>{formatMXN(u.precio_unidad ? Number(u.precio_unidad) : null)}</td>
                  <td>{u.m2_totales ?? '—'}</td>
                  <td>{u.num_recamaras ?? '—'}</td>
                  <td>{u.num_banos ?? '—'}</td>
                  <td>{u.disponibilidad ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {cursor && <button className="kibah-btn-secondary mt-2 w-full" onClick={masUnidades}>Cargar más unidades</button>}

      <div className="sticky bottom-0 mt-3 flex flex-wrap items-center justify-end gap-3 border-t border-border-primary bg-[inherit] pt-3">
        <label className="flex items-center gap-2 text-xs text-text-secondary">
          <input type="checkbox" checked={guardar} onChange={(e) => setGuardar(e.target.checked)} />
          Guardar copia en el expediente
        </label>
        <button className="kibah-btn-primary" disabled={sel.size === 0 || generando} onClick={generar}>
          {generando ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Download className="h-4 w-4" strokeWidth={1.5} />}
          Generar PDF ({sel.size})
        </button>
      </div>
    </div>
  )
}

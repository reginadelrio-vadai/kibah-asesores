'use client'

import { useRef, useState } from 'react'
import { Download, FileText, Loader2, Trash2, Upload } from 'lucide-react'
import { Pill } from '@/components/ui/Pill'
import { apiFetch } from '@/lib/utils/api-client'
import { formatFechaHora } from '@/lib/utils/fechas'
import { CAPTACION_DOC_CATEGORIAS } from '@/lib/utils/constants'
import type { CaptacionDocumento } from '@/types/captacion'
import { subirDocumentoCaptacion } from '../subirDocumento'
import type { CaptacionTabProps } from '../types'

function tamano(bytes: number | null): string {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

interface Props {
  captacionId: string
  documentos: CaptacionDocumento[]
  /** Categorías que se pueden elegir al subir (la primera es la default). */
  categorias: string[]
  onChanged: CaptacionTabProps['onChanged']
  toast: CaptacionTabProps['toast']
  vacio: string
}

/** Subir (directo a Storage), descargar y borrar documentos de una captación. */
export function DocumentosLista({ captacionId, documentos, categorias, onChanged, toast, vacio }: Props) {
  const [categoria, setCategoria] = useState(categorias[0])
  const [subiendo, setSubiendo] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const subir = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setSubiendo(true)
    try {
      for (const f of Array.from(files)) await subirDocumentoCaptacion(captacionId, f, categoria)
      await onChanged(files.length === 1 ? 'Documento agregado' : `${files.length} documentos agregados`)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo subir', 'error')
    } finally {
      setSubiendo(false)
      if (input.current) input.current.value = ''
    }
  }

  const borrar = async (id: string) => {
    try {
      await apiFetch(`/api/captaciones/${captacionId}/documentos/${id}`, { method: 'DELETE' })
      await onChanged('Documento borrado')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo borrar', 'error')
    }
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end gap-2 rounded-xl border border-border-primary p-3">
        {categorias.length > 1 && (
          <div className="min-w-[200px] flex-1">
            <label className="kibah-label">Tipo de documento</label>
            <select className="kibah-input" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              {categorias.map((id) => <option key={id} value={id}>{CAPTACION_DOC_CATEGORIAS[id] ?? id}</option>)}
            </select>
          </div>
        )}
        <input ref={input} type="file" multiple className="hidden" onChange={(e) => subir(e.target.files)} />
        <button className="kibah-btn-primary" disabled={subiendo} onClick={() => input.current?.click()}>
          {subiendo ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Upload className="h-4 w-4" strokeWidth={1.5} />}
          {subiendo ? 'Subiendo…' : categorias.length > 1 ? 'Subir archivos' : `Subir ${CAPTACION_DOC_CATEGORIAS[categorias[0]]?.toLowerCase() ?? 'archivo'}`}
        </button>
      </div>

      {documentos.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-primary p-8 text-center text-sm text-text-secondary">{vacio}</p>
      ) : (
        <div className="space-y-2">
          {documentos.map((d) => (
            <div key={d.id} className="flex items-center gap-3 rounded-xl border border-border-primary px-3 py-2.5">
              <FileText className="h-5 w-5 flex-shrink-0 text-text-tertiary" strokeWidth={1.5} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-text-primary">{d.nombre}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-text-tertiary">
                  <Pill color="blue">{CAPTACION_DOC_CATEGORIAS[d.categoria] ?? d.categoria}</Pill>
                  <span>{tamano(d.size_bytes)}</span>
                  <span>· {formatFechaHora(d.created_at)}</span>
                </div>
              </div>
              <a className="kibah-icon-btn" href={`/api/captaciones/${captacionId}/documentos/${d.id}`} target="_blank" rel="noopener noreferrer" aria-label="Descargar">
                <Download className="h-4 w-4" strokeWidth={1.5} />
              </a>
              <button className="kibah-icon-btn text-text-tertiary hover:text-red-500" onClick={() => borrar(d.id)} aria-label="Borrar">
                <Trash2 className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

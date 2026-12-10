'use client'

import { useRef, useState } from 'react'
import { CheckCircle2, Circle, Download, FileText, Loader2, Trash2, Upload } from 'lucide-react'
import { Pill } from '@/components/ui/Pill'
import { apiFetch } from '@/lib/utils/api-client'
import { formatFechaHora } from '@/lib/utils/fechas'
import { subirAlExpediente } from '@/lib/utils/expediente-upload'
import { EXPEDIENTE_CATEGORIAS } from '@/lib/utils/constants'
import type { FichaTabProps } from './types'

const CATEGORIAS = Object.entries(EXPEDIENTE_CATEGORIAS)
/** Documentos que se esperan en un expediente completo (para el checklist). */
const CHECKLIST = ['ine', 'csf', 'domicilio', 'carta_propuesta', 'apartado', 'enganche', 'contrato']

function tamano(bytes: number | null): string {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** Archivos del cliente: subir (directo a Storage), descargar y borrar. */
export function ExpedienteTab({ detalle, onChanged, toast }: FichaTabProps) {
  const { lead, documentos } = detalle
  const [categoria, setCategoria] = useState('ine')
  const [subiendo, setSubiendo] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const tiene = new Set(documentos.map((d) => d.categoria))

  const subir = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setSubiendo(true)
    try {
      for (const f of Array.from(files)) await subirAlExpediente(lead.id, f, f.name, categoria)
      await onChanged(files.length === 1 ? 'Archivo agregado al expediente' : `${files.length} archivos agregados`)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo subir', 'error')
    } finally {
      setSubiendo(false)
      if (input.current) input.current.value = ''
    }
  }

  const borrar = async (id: string) => {
    try {
      await apiFetch(`/api/leads/${lead.id}/documentos/${id}`, { method: 'DELETE' })
      await onChanged('Archivo borrado')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo borrar', 'error')
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
      <section>
        <div className="mb-3 flex flex-wrap items-end gap-2 rounded-xl border border-border-primary p-3">
          <div className="min-w-[200px] flex-1">
            <label className="kibah-label">Tipo de documento</label>
            <select className="kibah-input" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              {CATEGORIAS.map(([id, n]) => <option key={id} value={id}>{n}</option>)}
            </select>
          </div>
          <input ref={input} type="file" multiple className="hidden" onChange={(e) => subir(e.target.files)} />
          <button className="kibah-btn-primary" disabled={subiendo} onClick={() => input.current?.click()}>
            {subiendo ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Upload className="h-4 w-4" strokeWidth={1.5} />}
            {subiendo ? 'Subiendo…' : 'Subir archivos'}
          </button>
        </div>

        {documentos.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border-primary p-8 text-center text-sm text-text-secondary">El expediente está vacío.</p>
        ) : (
          <div className="space-y-2">
            {documentos.map((d) => (
              <div key={d.id} className="flex items-center gap-3 rounded-xl border border-border-primary px-3 py-2.5">
                <FileText className="h-5 w-5 flex-shrink-0 text-text-tertiary" strokeWidth={1.5} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-text-primary">{d.nombre}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-text-tertiary">
                    <Pill color="blue">{EXPEDIENTE_CATEGORIAS[d.categoria] ?? d.categoria}</Pill>
                    <span>{tamano(d.size_bytes)}</span>
                    <span>· {formatFechaHora(d.created_at)}</span>
                  </div>
                </div>
                <a className="kibah-icon-btn" href={`/api/leads/${lead.id}/documentos/${d.id}`} target="_blank" rel="noopener noreferrer" aria-label="Descargar">
                  <Download className="h-4 w-4" strokeWidth={1.5} />
                </a>
                <button className="kibah-icon-btn text-text-tertiary hover:text-red-500" onClick={() => borrar(d.id)} aria-label="Borrar">
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <aside className="rounded-xl border border-border-primary p-3">
        <div className="mb-2 text-sm font-semibold text-text-primary">Checklist</div>
        <ul className="space-y-1.5">
          {CHECKLIST.map((c) => (
            <li key={c} className="flex items-center gap-2 text-xs text-text-secondary">
              {tiene.has(c)
                ? <CheckCircle2 className="h-4 w-4 text-emerald-500" strokeWidth={1.5} />
                : <Circle className="h-4 w-4 text-text-tertiary" strokeWidth={1.5} />}
              {EXPEDIENTE_CATEGORIAS[c]}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}

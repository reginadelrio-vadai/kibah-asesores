'use client'

import { CheckCircle2, Circle } from 'lucide-react'
import { CAPTACION_DOC_CATEGORIAS } from '@/lib/utils/constants'
import type { CaptacionTabProps } from '../types'
import { DocumentosLista } from './DocumentosLista'

/** El contrato de corretaje se sube en su propia pestaña (paso 6). */
const CONTRATO = 'contrato_corretaje'
const CATEGORIAS = Object.keys(CAPTACION_DOC_CATEGORIAS).filter((c) => c !== CONTRATO)
/** Documentos que se esperan del propietario (checklist). */
const CHECKLIST = ['escrituras', 'csf', 'ine', 'predial', 'agua']

/** Paso 5: escrituras, constancia de situación fiscal, INE, predial, agua… */
export function DocumentosTab({ detalle, onChanged, toast }: CaptacionTabProps) {
  const { captacion, documentos } = detalle
  const docs = documentos.filter((d) => d.categoria !== CONTRATO)
  const tiene = new Set(docs.map((d) => d.categoria))

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
      <DocumentosLista captacionId={captacion.id} documentos={docs} categorias={CATEGORIAS} onChanged={onChanged} toast={toast} vacio="Todavía no hay documentos del propietario." />
      <aside className="h-fit rounded-xl border border-border-primary p-3">
        <div className="mb-2 text-sm font-semibold text-text-primary">Checklist</div>
        <ul className="space-y-1.5">
          {CHECKLIST.map((c) => (
            <li key={c} className="flex items-center gap-2 text-xs text-text-secondary">
              {tiene.has(c)
                ? <CheckCircle2 className="h-4 w-4 text-emerald-500" strokeWidth={1.5} />
                : <Circle className="h-4 w-4 text-text-tertiary" strokeWidth={1.5} />}
              {CAPTACION_DOC_CATEGORIAS[c]}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}

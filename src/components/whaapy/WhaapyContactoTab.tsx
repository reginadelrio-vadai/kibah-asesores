'use client'

import { useState } from 'react'
import { Loader2, RefreshCw, Save } from 'lucide-react'
import { useWhaapyFicha } from '@/hooks/useWhaapyFicha'
import { formatFechaHora } from '@/lib/utils/fechas'
import type { WhaapyFicha, WhaapyFichaPatch } from '@/types/whaapy-contacto'
import { TagsEditor } from './TagsEditor'
import { CamposEditor } from './CamposEditor'
import { NotasWhaapy } from './NotasWhaapy'

type ToastFn = (msg: string, type?: 'success' | 'error' | 'warning') => void

interface Props {
  /** .../whaapy-contacto del lead o la captación. */
  apiUrl: string
  toast: ToastFn
  /** Nombre o correo cambiaron (también se guardan en el CRM): refrescar la ficha de atrás. */
  onChanged?: () => void
}

/** Pestaña "Datos Whaapy": todo lo que Whaapy tiene del contacto, editable; se guarda directo en Whaapy. */
export function WhaapyContactoTab({ apiUrl, toast, onChanged }: Props) {
  const { res, error, recargar, guardar } = useWhaapyFicha(apiUrl)
  const [version, setVersion] = useState(0)
  const [recargando, setRecargando] = useState(false)

  const refrescar = async () => {
    setRecargando(true)
    await recargar()
    setVersion((v) => v + 1)
    setRecargando(false)
  }

  if (error) return <p className="kibah-error">{error}</p>
  if (!res) return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>
  if (!res.configurado) return <p className="text-sm text-text-tertiary">Whaapy no está configurado en el servidor.</p>
  if (!res.ficha) return <p className="text-sm text-text-tertiary">{res.motivo ?? 'Sin contacto en Whaapy.'}</p>

  const guardarYAvisar = async (patch: WhaapyFichaPatch) => {
    await guardar(patch)
    setVersion((v) => v + 1)
    if (patch.nombre !== undefined || patch.email !== undefined) onChanged?.()
    toast('Guardado en Whaapy')
  }

  return (
    <FichaForm key={`${res.ficha.id}-${version}`} ficha={res.ficha} onGuardar={guardarYAvisar} onRecargar={refrescar} recargando={recargando} toast={toast} />
  )
}

type Texto = 'nombre' | 'email' | 'empresa' | 'direccion' | 'ciudad' | 'estado' | 'codigoPostal' | 'pais'
const CAMPOS: { k: Texto; label: string; max: number }[] = [
  { k: 'nombre', label: 'Nombre', max: 150 },
  { k: 'email', label: 'Correo', max: 150 },
  { k: 'empresa', label: 'Empresa', max: 150 },
  { k: 'direccion', label: 'Dirección', max: 300 },
  { k: 'ciudad', label: 'Ciudad', max: 100 },
  { k: 'estado', label: 'Estado', max: 100 },
  { k: 'codigoPostal', label: 'Código postal', max: 10 },
  { k: 'pais', label: 'País (2 letras)', max: 2 },
]

interface FormProps {
  ficha: WhaapyFicha
  onGuardar: (patch: WhaapyFichaPatch) => Promise<void>
  onRecargar: () => Promise<void>
  recargando: boolean
  toast: ToastFn
}

/** Se monta de nuevo (key) con cada versión de la ficha: el estado inicial sale de las props. */
function FichaForm({ ficha, onGuardar, onRecargar, recargando, toast }: FormProps) {
  const inicial = Object.fromEntries(CAMPOS.map((c) => [c.k, ficha[c.k] ?? ''])) as Record<Texto, string>
  const [f, setF] = useState(inicial)
  const [tags, setTags] = useState(ficha.tags)
  const [campos, setCampos] = useState(ficha.campos)
  const [saving, setSaving] = useState(false)

  const patch: WhaapyFichaPatch = {}
  for (const k of Object.keys(f) as Texto[]) if (f[k] !== inicial[k]) patch[k] = f[k]
  if (tags.join('\n') !== ficha.tags.join('\n')) patch.tags = tags
  const camposCambiados = Object.fromEntries(Object.entries(campos).filter(([k, v]) => v !== ficha.campos[k]))
  if (Object.keys(camposCambiados).length > 0) patch.campos = camposCambiados
  const hayCambios = Object.keys(patch).length > 0

  const enviar = async () => {
    setSaving(true)
    try {
      await onGuardar(patch)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo guardar en Whaapy', 'error')
      setSaving(false)
    }
  }

  const bloqueado = saving || recargando
  const info: [string, string | null][] = [
    ['Teléfono', ficha.telefono],
    ['Etapa en Whaapy', ficha.etapa],
    ['Asignado a', ficha.agente],
    ['Origen', ficha.origen],
    ['Alta en Whaapy', ficha.creadoAt ? formatFechaHora(ficha.creadoAt) : null],
    ['Último contacto', ficha.ultimoContactoAt ? formatFechaHora(ficha.ultimoContactoAt) : null],
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
          {info.map(([label, valor]) => (
            <div key={label}>
              <dt className="kibah-label">{label}</dt>
              <dd className="text-text-primary">{valor || '—'}</dd>
            </div>
          ))}
        </dl>
        <div className="flex gap-2">
          <button type="button" className="kibah-btn-secondary" onClick={onRecargar} disabled={bloqueado} title="Volver a leer de Whaapy">
            <RefreshCw className={`h-4 w-4 ${recargando ? 'animate-spin' : ''}`} strokeWidth={1.5} />
            Actualizar
          </button>
          <button type="button" className="kibah-btn-primary" onClick={enviar} disabled={bloqueado || !hayCambios}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Save className="h-4 w-4" strokeWidth={1.5} />}
            Guardar en Whaapy
          </button>
        </div>
      </div>

      <section className="rounded-xl border border-border-primary p-4">
        <h4 className="mb-3 text-sm font-semibold text-text-primary">Datos de contacto</h4>
        <div className="grid gap-3 sm:grid-cols-2">
          {CAMPOS.map(({ k, label, max }) => (
            <label key={k} className="block">
              <span className="kibah-label">{label}</span>
              <input className="kibah-input" value={f[k]} maxLength={max} disabled={bloqueado} onChange={(e) => setF((p) => ({ ...p, [k]: e.target.value }))} />
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-border-primary p-4">
        <h4 className="mb-3 text-sm font-semibold text-text-primary">Notas de Whaapy</h4>
        <NotasWhaapy notas={ficha.notas} disabled={bloqueado} onAgregar={(texto) => onGuardar({ nuevaNota: texto }).catch((e: unknown) => toast(e instanceof Error ? e.message : 'No se pudo agregar la nota', 'error'))} />
      </section>

      <section className="rounded-xl border border-border-primary p-4">
        <h4 className="mb-3 text-sm font-semibold text-text-primary">Tags</h4>
        <TagsEditor tags={tags} onChange={setTags} disabled={bloqueado} />
      </section>

      <section className="rounded-xl border border-border-primary p-4">
        <h4 className="mb-3 text-sm font-semibold text-text-primary">Campos personalizados</h4>
        <CamposEditor campos={campos} onChange={setCampos} disabled={bloqueado} />
      </section>
    </div>
  )
}

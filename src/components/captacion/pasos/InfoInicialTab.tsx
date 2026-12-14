'use client'

import { useState } from 'react'
import { Loader2, Save } from 'lucide-react'
import {
  CAPTACION_OPERACIONES,
  CAPTACION_ORIGENES,
  CAPTACION_SIN_NOMBRE,
  CAPTACION_SITUACIONES,
  CAPTACION_TIPOS_PROPIEDAD,
} from '@/lib/utils/constants'
import type { Captacion } from '@/types/captacion'
import { numOrNull, type CaptacionTabProps } from '../types'
import { LlenarDesdeChat } from './LlenarDesdeChat'

export type InfoForm = Record<'origen' | 'propietario' | 'telefono' | 'email' | 'colonia' | 'calle' | 'alcaldia' | 'precio_esperado' | 'tipo_propiedad' | 'operacion' | 'situacion' | 'caracteristicas', string>

function formDe(c: Captacion): InfoForm {
  return {
    origen: c.origen ?? '',
    // El placeholder "Sin nombre" no se muestra como si fuera un dato capturado.
    propietario: c.propietario === CAPTACION_SIN_NOMBRE ? '' : c.propietario,
    telefono: c.telefono ?? '',
    email: c.email ?? '',
    colonia: c.colonia ?? '',
    calle: c.calle ?? '',
    alcaldia: c.alcaldia ?? '',
    precio_esperado: c.precio_esperado ? String(c.precio_esperado) : '',
    tipo_propiedad: c.tipo_propiedad ?? '',
    operacion: c.operacion ?? '',
    situacion: c.situacion ?? '',
    caracteristicas: c.caracteristicas ?? '',
  }
}

/** Campos del formulario listos para la API (precio como número). */
export function infoPayload(f: InfoForm) {
  return { ...f, precio_esperado: numOrNull(f.precio_esperado) }
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Pestaña 1-2 de una captación ya creada: origen y primer contacto con el propietario. */
export function InfoInicialTab({ detalle, guardar, toast }: CaptacionTabProps) {
  const c = detalle.captacion
  // key: al guardar (o aplicar la IA) el formulario se vuelve a armar con los datos nuevos.
  return (
    <InfoInicialForm
      key={c.updated_at}
      inicial={formDe(c)}
      onGuardar={async (f) => { await guardar(infoPayload(f), 'Información guardada') }}
      lateral={<LlenarDesdeChat captacion={c} guardar={guardar} toast={toast} />}
    />
  )
}

interface FormProps {
  inicial: InfoForm
  onGuardar: (f: InfoForm) => Promise<void>
  /** Columna derecha ("Llenar desde chat"). */
  lateral: React.ReactNode
}

/** Formulario de la pestaña 1-2. Ningún campo es obligatorio. */
function InfoInicialForm({ inicial, onGuardar, lateral }: FormProps) {
  const [f, setF] = useState<InfoForm>(inicial)
  const [saving, setSaving] = useState(false)
  const set = (k: keyof InfoForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }))

  const guardarForm = async () => {
    setSaving(true)
    try {
      await onGuardar(f)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="space-y-5">
        <section className="rounded-xl border border-border-primary p-4">
          <h3 className="mb-3 text-sm font-semibold text-text-primary">Paso 1 · ¿De dónde llegó?</h3>
          <div className="flex flex-wrap gap-1.5">
            {CAPTACION_ORIGENES.map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => setF((p) => ({ ...p, origen: p.origen === o ? '' : o }))}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${f.origen === o ? 'border-orange bg-orange text-white' : 'border-border-primary text-text-secondary hover:border-orange hover:text-text-primary'}`}
              >
                {o}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-border-primary p-4">
          <h3 className="mb-3 text-sm font-semibold text-text-primary">Paso 2 · Primer contacto con el propietario</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><label className="kibah-label">Nombre</label><input className="kibah-input" value={f.propietario} onChange={set('propietario')} placeholder={CAPTACION_SIN_NOMBRE} /></div>
            <div><label className="kibah-label">Teléfono</label><input className="kibah-input" value={f.telefono} onChange={set('telefono')} placeholder="55 1234 5678" /></div>
            <div><label className="kibah-label">Email</label><input className="kibah-input" type="email" value={f.email} onChange={set('email')} /></div>
            <div><label className="kibah-label">Precio esperado (MXN)</label><input className="kibah-input" inputMode="numeric" value={f.precio_esperado} onChange={set('precio_esperado')} /></div>
            <div><label className="kibah-label">Calle</label><input className="kibah-input" value={f.calle} onChange={set('calle')} /></div>
            <div><label className="kibah-label">Colonia</label><input className="kibah-input" value={f.colonia} onChange={set('colonia')} /></div>
            <div><label className="kibah-label">Alcaldía / municipio</label><input className="kibah-input" value={f.alcaldia} onChange={set('alcaldia')} /></div>
            <div>
              <label className="kibah-label">Tipo de propiedad</label>
              <select className="kibah-input" value={f.tipo_propiedad} onChange={set('tipo_propiedad')}><option value="">—</option>{CAPTACION_TIPOS_PROPIEDAD.map((o) => <option key={o}>{o}</option>)}</select>
            </div>
            <div>
              <label className="kibah-label">Venta o renta</label>
              <select className="kibah-input" value={f.operacion} onChange={set('operacion')}><option value="">—</option>{CAPTACION_OPERACIONES.map((o) => <option key={o} value={o}>{capital(o)}</option>)}</select>
            </div>
            <div>
              <label className="kibah-label">Situación actual</label>
              <select className="kibah-input" value={f.situacion} onChange={set('situacion')}><option value="">—</option>{CAPTACION_SITUACIONES.map((o) => <option key={o} value={o}>{capital(o)}</option>)}</select>
            </div>
            <div className="sm:col-span-2">
              <label className="kibah-label">Características principales</label>
              <textarea className="kibah-input" rows={4} value={f.caracteristicas} onChange={set('caracteristicas')} placeholder="Recámaras, baños, m², estacionamientos, amenidades, estado de conservación…" />
            </div>
          </div>
          <div className="mt-3 flex justify-end">
            <button className="kibah-btn-primary" disabled={saving} onClick={guardarForm}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Save className="h-4 w-4" strokeWidth={1.5} />}Guardar
            </button>
          </div>
        </section>
      </div>

      {lateral}
    </div>
  )
}

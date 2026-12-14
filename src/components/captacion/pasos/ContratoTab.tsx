'use client'

import { useState } from 'react'
import { CheckSquare, FileText, Info, Loader2, Save, Square } from 'lucide-react'
import { CAPTACION_CHECKLIST_CONTRATO, CAPTACION_MODALIDADES, CAPTACION_OPERACIONES, CAPTACION_SIN_NOMBRE } from '@/lib/utils/constants'
import {
  CAPTACION_CONTRATO_TIPOS,
  CAPTACION_PERIODICIDADES,
  CAPTACION_TIPOS_PERSONA,
  CAPTACION_VIGENCIA_DEFAULT,
  CAPTACION_VIGENCIA_MIN_EXCLUSIVA,
  type CaptacionContratoTipo,
} from '@/lib/utils/constants-captacion'
import type { Captacion } from '@/types/captacion'
import type { CaptacionTabProps } from '../types'
import { DocumentosLista } from './DocumentosLista'
import { descargarContrato } from './descargas'

const CONTRATO = 'contrato_corretaje'
const { EXCLUSIVA, NO_EXCLUSIVA } = CAPTACION_CONTRATO_TIPOS
const RENTA = CAPTACION_OPERACIONES[1]

type Form = Record<'tipo_persona' | 'rfc_propietario' | 'domicilio_propietario' | 'representante' | 'datos_registrales' | 'cuenta_predial' | 'vigencia_meses' | 'periodicidad_informes', string>

function formDe(c: Captacion): Form {
  return {
    tipo_persona: c.tipo_persona ?? '',
    rfc_propietario: c.rfc_propietario ?? '',
    domicilio_propietario: c.domicilio_propietario ?? '',
    representante: c.representante ?? '',
    datos_registrales: c.datos_registrales ?? '',
    cuenta_predial: c.cuenta_predial ?? '',
    vigencia_meses: c.vigencia_meses != null ? String(c.vigencia_meses) : '',
    periodicidad_informes: c.periodicidad_informes ?? '',
  }
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Paso 6: datos del contrato de corretaje, generación en Word (plantillas de corretaje/6) y contrato firmado. */
export function ContratoTab(props: CaptacionTabProps) {
  return <ContratoForm key={props.detalle.captacion.updated_at} {...props} />
}

function ContratoForm({ detalle, guardar, onChanged, toast }: CaptacionTabProps) {
  const { captacion: c, documentos } = detalle
  const [f, setF] = useState<Form>(() => formDe(c))
  const [fecha, setFecha] = useState(c.contrato_firmado_at ?? '')
  const [pasos, setPasos] = useState<Record<string, boolean>>(c.contrato_checklist ?? {})
  const [saving, setSaving] = useState(false)
  const [generando, setGenerando] = useState<CaptacionContratoTipo | null>(null)
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }))

  const hechos = CAPTACION_CHECKLIST_CONTRATO.filter((p) => pasos[p]).length
  const body = (extra: Record<string, boolean> = {}) => ({ ...f, contrato_checklist: { ...pasos, ...extra }, vigencia_meses: f.vigencia_meses ? Math.round(Number(f.vigencia_meses)) || null : null, contrato_firmado_at: fecha || null })

  const guardarForm = async () => {
    setSaving(true)
    await guardar(body(), 'Datos del contrato guardados')
    setSaving(false)
  }

  /** Guarda lo capturado y descarga el contrato llenado. */
  const generar = async (tipo: CaptacionContratoTipo) => {
    setGenerando(tipo)
    try {
      // Generar el Word cuenta como el paso «Elaboración del contrato».
      const elaboracion = { [CAPTACION_CHECKLIST_CONTRATO[2]]: true }
      setPasos((p) => ({ ...p, ...elaboracion }))
      if (!(await guardar(body(elaboracion)))) return
      await descargarContrato(c.id, tipo)
      toast('Contrato generado: revísalo en Word antes de firmar')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo generar el contrato', 'error')
    } finally {
      setGenerando(null)
    }
  }

  const sugerido: CaptacionContratoTipo | null = c.modalidad === CAPTACION_MODALIDADES.EXCLUSIVA ? EXCLUSIVA : c.modalidad === CAPTACION_MODALIDADES.CARTERA ? NO_EXCLUSIVA : null
  const faltan = [
    c.propietario === CAPTACION_SIN_NOMBRE ? 'nombre del propietario' : null,
    !c.calle && !c.colonia ? 'dirección' : null,
    c.precio_esperado == null ? 'precio de venta' : null,
    sugerido !== NO_EXCLUSIVA && c.pct_comision == null ? '% de comisión' : null,
    sugerido !== NO_EXCLUSIVA && c.superficie_construida == null && c.m2_habitables == null ? 'superficie' : null,
  ].filter(Boolean)

  const boton = (tipo: CaptacionContratoTipo, label: string) => (
    <button className={tipo === sugerido || !sugerido ? 'kibah-btn-primary' : 'kibah-btn-secondary'} disabled={!!generando} onClick={() => generar(tipo)}>
      {generando === tipo ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <FileText className="h-4 w-4" strokeWidth={1.5} />}{label}
    </button>
  )

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-border-primary p-4">
        <div className="mb-1 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-text-primary">Paso 6 · Proceso del contrato</h3>
          <span className="text-xs text-text-secondary">{hechos} de {CAPTACION_CHECKLIST_CONTRATO.length}</span>
        </div>
        <p className="mb-3 text-xs text-text-secondary">Ninguna propiedad se considera incorporada a comercialización hasta cumplir los requisitos internos.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {CAPTACION_CHECKLIST_CONTRATO.map((item, i) => {
            const on = !!pasos[item]
            const Icon = on ? CheckSquare : Square
            return (
              <button key={item} type="button" onClick={() => setPasos((p) => ({ ...p, [item]: !on }))} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${on ? 'border-emerald-500/50 bg-emerald-500/5 text-text-primary' : 'border-border-primary text-text-secondary hover:border-orange'}`}>
                <Icon className={`h-4 w-4 flex-shrink-0 ${on ? 'text-emerald-500' : ''}`} strokeWidth={1.5} /><span className="text-text-tertiary">{i + 1}.</span>{item}
              </button>
            )
          })}
        </div>
      </section>

      <section className="rounded-xl border border-border-primary p-4">
        <h3 className="mb-3 text-sm font-semibold text-text-primary">Datos para el contrato</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="kibah-label">Persona</label>
            <select className="kibah-input" value={f.tipo_persona} onChange={set('tipo_persona')}><option value="">—</option>{CAPTACION_TIPOS_PERSONA.map((t) => <option key={t} value={t}>{capital(t)}</option>)}</select>
          </div>
          <div><label className="kibah-label">RFC del propietario</label><input className="kibah-input" value={f.rfc_propietario} onChange={set('rfc_propietario')} /></div>
          <div><label className="kibah-label">Representante (si aplica)</label><input className="kibah-input" value={f.representante} onChange={set('representante')} /></div>
          <div className="sm:col-span-2 lg:col-span-3"><label className="kibah-label">Domicilio del propietario</label><input className="kibah-input" value={f.domicilio_propietario} onChange={set('domicilio_propietario')} /></div>
          <div className="sm:col-span-2"><label className="kibah-label">Datos registrales (folio real / partida)</label><input className="kibah-input" value={f.datos_registrales} onChange={set('datos_registrales')} /></div>
          <div><label className="kibah-label">Cuenta predial</label><input className="kibah-input" value={f.cuenta_predial} onChange={set('cuenta_predial')} /></div>
          <div>
            <label className="kibah-label">Vigencia (meses)</label>
            <input className="kibah-input" inputMode="numeric" value={f.vigencia_meses} onChange={set('vigencia_meses')} placeholder={String(CAPTACION_VIGENCIA_DEFAULT)} />
            <p className="mt-1 text-[11px] text-text-tertiary">Exclusiva: mínimo {CAPTACION_VIGENCIA_MIN_EXCLUSIVA}. No exclusiva: {CAPTACION_VIGENCIA_DEFAULT} con renovación automática.</p>
          </div>
          <div>
            <label className="kibah-label">Informes al propietario</label>
            <select className="kibah-input" value={f.periodicidad_informes} onChange={set('periodicidad_informes')}><option value="">—</option>{CAPTACION_PERIODICIDADES.map((p) => <option key={p} value={p}>{capital(p)}</option>)}</select>
          </div>
          <div><label className="kibah-label">Fecha de firma</label><input className="kibah-input" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></div>
        </div>
        <div className="mt-3 flex justify-end">
          <button className="kibah-btn-secondary" disabled={saving || !!generando} onClick={guardarForm}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Save className="h-4 w-4" strokeWidth={1.5} />}Guardar
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-border-primary p-4">
        <h3 className="mb-1 text-sm font-semibold text-text-primary">Generar contrato de corretaje (Word)</h3>
        <p className="mb-3 text-xs text-text-secondary">
          Contratos de venta. Se llenan con los datos de esta captación (pestañas 1-2, 3-4 y los de arriba). Lo que falte queda entre corchetes para completarlo en Word.
        </p>
        {c.operacion === RENTA ? (
          <div className="flex gap-2 rounded-lg bg-amber-500/10 p-3 text-xs text-text-secondary">
            <Info className="h-4 w-4 flex-shrink-0 text-amber-600 dark:text-amber-400" strokeWidth={1.5} />
            <span>Para renta todavía no hay plantilla de contrato de corretaje. Sube aquí abajo el contrato firmado cuando lo tengas.</span>
          </div>
        ) : (
          <>
            {faltan.length > 0 && (
              <div className="mb-3 flex gap-2 rounded-lg bg-amber-500/10 p-3 text-xs text-text-secondary">
                <Info className="h-4 w-4 flex-shrink-0 text-amber-600 dark:text-amber-400" strokeWidth={1.5} />
                <span>Quedarán por completar: {faltan.join(', ')}.</span>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {boton(EXCLUSIVA, 'Contrato exclusiva')}
              {boton(NO_EXCLUSIVA, 'Contrato no exclusiva')}
            </div>
          </>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-sm font-semibold text-text-primary">Contrato firmado</h3>
        <DocumentosLista
          captacionId={c.id}
          documentos={documentos.filter((d) => d.categoria === CONTRATO)}
          categorias={[CONTRATO]}
          onChanged={onChanged}
          toast={toast}
          vacio="Todavía no se sube el contrato de corretaje firmado."
        />
      </section>
    </div>
  )
}

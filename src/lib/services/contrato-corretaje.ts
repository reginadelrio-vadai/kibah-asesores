import { readFile } from 'fs/promises'
import path from 'path'
import { patchDocument, PatchType, TextRun, type IPatch } from 'docx'
import { CAPTACION_SIN_NOMBRE } from '@/lib/utils/constants'
import { CAPTACION_CONTRATO_TIPOS, CAPTACION_VIGENCIA_DEFAULT, type CaptacionContratoTipo } from '@/lib/utils/constants-captacion'
import { pesosALetras } from '@/lib/utils/numero-letras'
import type { Captacion } from '@/types/captacion'

type ContratoTipo = CaptacionContratoTipo

/** Plantillas Word de corretaje/6 (venta). Se incluyen en el bundle vía next.config (outputFileTracingIncludes). */
const PLANTILLAS: Record<ContratoTipo, string> = {
  exclusiva: 'contrato-venta-exclusiva.docx',
  no_exclusiva: 'contrato-venta-no-exclusiva.docx',
}
export const PLANTILLAS_DIR = path.join(process.cwd(), 'src', 'lib', 'plantillas', 'corretaje')

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const pesos = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function direccionCompleta(c: Captacion): string {
  return [c.calle, c.colonia && `Col. ${c.colonia}`, c.alcaldia, c.estado, c.codigo_postal && `C.P. ${c.codigo_postal}`].filter(Boolean).join(', ')
}

/**
 * Valores por marcador de la plantilla (texto entre corchetes). Lo que no se capturó se deja
 * con su marcador para completarlo a mano en Word: en Captación nada es obligatorio.
 */
function valores(c: Captacion, tipo: ContratoTipo, hoy: Date): Record<string, string | null> {
  const nombre = c.propietario === CAPTACION_SIN_NOMBRE ? null : c.propietario
  const superficie = c.superficie_construida ?? c.m2_habitables
  const comun: Record<string, string | null> = {
    'física / moral': c.tipo_persona,
    'NOMBRE DEL REPRESENTANTE, EN SU CASO': c.representante,
    RFC: c.rfc_propietario,
    DOMICILIO: c.domicilio_propietario,
    PERIODICIDAD: c.periodicidad_informes,
    DÍA: String(hoy.getDate()),
    MES: MESES[hoy.getMonth()],
    AÑO: String(hoy.getFullYear()),
  }
  if (tipo === CAPTACION_CONTRATO_TIPOS.NO_EXCLUSIVA) {
    return {
      ...comun,
      'NOMBRE / RAZÓN SOCIAL DE LA PROPIETARIA': nombre,
      'NOMBRE / RAZÓN SOCIAL': nombre,
      'UBICACIÓN Y/O NÚMERO DE DEPARTAMENTO': direccionCompleta(c) || null,
    }
  }
  return {
    ...comun,
    'NOMBRE DEL PROPIETARIO': nombre,
    'DIRECCIÓN COMPLETA DEL INMUEBLE': direccionCompleta(c) || null,
    SUPERFICIE: superficie != null ? String(superficie) : null,
    'DATOS REGISTRALES': c.datos_registrales,
    'CUENTA PREDIAL': c.cuenta_predial,
    'PRECIO CON NÚMERO': c.precio_esperado != null ? pesos.format(c.precio_esperado) : null,
    'PRECIO CON LETRA': c.precio_esperado != null ? pesosALetras(c.precio_esperado) : null,
    'PORCENTAJE DE COMISIÓN, p. ej. 5': c.pct_comision != null ? String(c.pct_comision) : null,
    'NÚMERO, p. ej. 6': String(c.vigencia_meses ?? CAPTACION_VIGENCIA_DEFAULT),
  }
}

/** Llena la plantilla de venta (exclusiva o no exclusiva) y regresa el .docx. */
export async function generarContrato(c: Captacion, tipo: ContratoTipo, hoy = new Date()): Promise<Buffer> {
  const plantilla = await readFile(path.join(PLANTILLAS_DIR, PLANTILLAS[tipo]))
  const patches: Record<string, IPatch> = {}
  for (const [marcador, valor] of Object.entries(valores(c, tipo, hoy))) {
    if (valor) patches[marcador] = { type: PatchType.PARAGRAPH, children: [new TextRun(valor)] }
  }
  const out = await patchDocument({
    outputType: 'nodebuffer',
    data: plantilla,
    patches,
    keepOriginalStyles: true,
    placeholderDelimiters: { start: '[', end: ']' },
  })
  return out
}

export function nombreArchivoContrato(c: Captacion, tipo: ContratoTipo): string {
  const quien = (c.propietario === CAPTACION_SIN_NOMBRE ? `folio-${c.folio}` : c.propietario)
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '')
  return `Contrato-corretaje-${tipo === CAPTACION_CONTRATO_TIPOS.EXCLUSIVA ? 'exclusiva' : 'no-exclusiva'}-${quien}.docx`
}


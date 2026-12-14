import path from 'path'
import ExcelJS from 'exceljs'
import { PLANTILLAS_DIR } from '@/lib/services/contrato-corretaje'
import { propiedadDesdeCaptacion } from '@/lib/utils/captacion-propiedad'
import type { CaptacionListItem } from '@/types/captacion'

const TEMPLATE = 'template-carga-propiedades.xlsx'

/** Encabezado del template (corretaje/8, sin el "*") → campo de Propiedades. */
const COLUMNAS: Record<string, string> = {
  'Nombre Kibah': 'nombre_kibah',
  'Nombre Desarrollador': 'nombre_desarrollador',
  'Precio por unidad': 'precio_unidad',
  'M2 Totales': 'm2_totales',
  'Número de recámaras': 'num_recamaras',
  'Número de baños': 'num_banos',
  'Dirección': 'direccion',
  'Colonia': 'colonia',
  'Desarrollador/Propietario (Whats grupo)': 'contacto_desarrollador',
  'Entrega Inmediata/Preventa': 'tipo_preventa',
  'Disponibilidad': 'disponibilidad',
  'M2 Habitables': 'm2_habitables',
  'M2 Exteriores': 'm2_exteriores',
  'Lugares de estacionamiento': 'estacionamiento',
  'Bodega': 'bodega',
  'Amenidades': 'amenidades',
  'Alcaldía': 'alcaldia',
  'Tipo de Entrega': 'tipo_entrega',
  '% Comisión': 'pct_comision',
}
/** El template usa "Sí" con acento en su lista de Bodega. */
const BODEGA_TEMPLATE: Record<string, string> = { Si: 'Sí', No: 'No' }

/** Template de carga de propiedades con la captación ya escrita en la fila 2. */
export async function generarTemplateCarga(c: CaptacionListItem, hoy = new Date()): Promise<Buffer> {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(path.join(PLANTILLAS_DIR, TEMPLATE))
  const ws = wb.worksheets[0]
  const p = propiedadDesdeCaptacion(c)
  ws.getRow(1).eachCell((cell, col) => {
    const titulo = String(cell.value ?? '').replace(/\*/g, '').trim()
    let valor: string | number | Date | null = null
    if (titulo === 'Asesor Kibah') valor = c.asesor_nombre
    else if (titulo === 'Fecha de Actualización') valor = hoy
    else if (COLUMNAS[titulo]) {
      const v = p[COLUMNAS[titulo]]
      valor = COLUMNAS[titulo] === 'bodega' && typeof v === 'string' ? BODEGA_TEMPLATE[v] ?? v : v
    }
    if (valor !== null && valor !== '') ws.getRow(2).getCell(col).value = valor
  })
  return Buffer.from(await wb.xlsx.writeBuffer())
}

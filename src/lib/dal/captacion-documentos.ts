import { createAdminClient } from '@/lib/supabase/admin'
import { CRM_TABLES_013, EXPEDIENTE_BUCKET } from '@/lib/utils/constants'
import { CAPTACION_BUSCAR_PROPIEDADES_LIMIT } from '@/lib/utils/constants-captacion'
import { escapeIlike } from '@/lib/utils/ilike'
import { getDesarrolloImagesByNombresKibah } from '@/lib/dal/desarrollos'
import type { CaptacionDocumento, FichaPropiedad } from '@/types/captacion'

// Subida/descarga en Storage: mismas funciones del expediente de leads (mismo bucket).
export { createUploadUrl, existeEnStorage, getDownloadUrl } from '@/lib/dal/lead-documentos'

const TABLE = CRM_TABLES_013.CAPTACION_DOCUMENTOS
const DOCS_MAX = 100

/** Carpeta de una captación dentro del bucket del expediente. */
export const carpetaCaptacion = (id: string) => `captaciones/${id}/`

export async function getDocumentosByCaptacion(captacionId: string): Promise<CaptacionDocumento[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('captacion_id', captacionId)
    .order('created_at', { ascending: false })
    .limit(DOCS_MAX)
  if (error) throw new Error(error.message)
  return (data ?? []) as CaptacionDocumento[]
}

export async function getDocumentoCaptacion(id: string, captacionId: string): Promise<CaptacionDocumento | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('*').eq('id', id).eq('captacion_id', captacionId).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as CaptacionDocumento | null) ?? null
}

export async function createDocumentoCaptacion(data: Omit<CaptacionDocumento, 'id' | 'created_at'>): Promise<CaptacionDocumento> {
  const supabase = createAdminClient()
  const { data: row, error } = await supabase.from(TABLE).insert(data).select('*').single()
  if (error) throw new Error(error.message)
  return row as CaptacionDocumento
}

export async function deleteDocumentoCaptacion(doc: CaptacionDocumento): Promise<void> {
  const supabase = createAdminClient()
  await supabase.storage.from(EXPEDIENTE_BUCKET).remove([doc.storage_path])
  const { error } = await supabase.from(TABLE).delete().eq('id', doc.id)
  if (error) throw new Error(error.message)
}

// ── Ficha comercial: propiedades de base_kibah (vía propiedades_view) ──
const FICHA_COLS =
  'id, id_propiedad, nombre_kibah, unidad, precio_unidad, m2_totales, m2_habitables, num_recamaras, num_banos, estacionamiento, bodega, amenidades, direccion, colonia, alcaldia, disponibilidad, tipo_entrega, link_drive'

type FichaRow = Omit<FichaPropiedad, 'imagen_principal'>

async function conImagen(rows: FichaRow[]): Promise<FichaPropiedad[]> {
  const nombres = [...new Set(rows.map((r) => r.nombre_kibah).filter((v): v is string => !!v))]
  const imgs = await getDesarrolloImagesByNombresKibah(nombres)
  return rows.map((r) => ({ ...r, imagen_principal: r.nombre_kibah ? imgs[r.nombre_kibah] ?? null : null }))
}

export async function buscarPropiedades(texto: string): Promise<FichaPropiedad[]> {
  const term = escapeIlike(texto.replace(/[,()]/g, ' '))
  if (!term) return []
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('propiedades_view')
    .select(FICHA_COLS)
    .or(`nombre_kibah.ilike.%${term}%,id_propiedad.ilike.%${term}%,colonia.ilike.%${term}%,direccion.ilike.%${term}%,unidad.ilike.%${term}%`)
    .order('id', { ascending: false })
    .limit(CAPTACION_BUSCAR_PROPIEDADES_LIMIT)
  if (error) throw new Error(error.message)
  return conImagen((data ?? []) as FichaRow[])
}

export async function getPropiedadFicha(idPropiedad: string): Promise<FichaPropiedad | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from('propiedades_view').select(FICHA_COLS).eq('id_propiedad', idPropiedad).limit(1)
  if (error) throw new Error(error.message)
  const row = (data ?? [])[0] as FichaRow | undefined
  if (!row) return null
  return (await conImagen([row]))[0]
}

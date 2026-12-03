import { createAdminClient } from '@/lib/supabase/admin'
import type { HistorialActor, HistorialCambios, HistorialEntrada, HistorialNuevo } from '@/types/historial'
import { HISTORIAL_COLUMNAS_IGNORADAS, HISTORIAL_TABLE } from '@/lib/utils/constants'
import { escapeIlike } from '@/lib/utils/ilike'

/**
 * Historial de cambios de propiedades (sql/011). La tabla tiene RLS sin políticas:
 * solo se entra con la service role, y siempre después de verificar permisos en la ruta.
 */

const ENTRADA_COLUMNS =
  'id, propiedad_id, unidad, torre, accion, cambios, resumen, usuario_nombre, usuario_email, created_at'

/** Nombre y correo del usuario para dejarlos copiados en el historial. */
export async function getActor(userId: string): Promise<HistorialActor> {
  const supabase = createAdminClient()
  const { data } = await supabase.from('profiles').select('full_name, email').eq('id', userId).maybeSingle()
  const perfil = data as { full_name: string | null; email: string | null } | null
  return { id: userId, nombre: perfil?.full_name?.trim() || null, email: perfil?.email ?? null }
}

function texto(v: unknown): string | null {
  if (v === null || v === undefined) return null
  const s = String(v).trim()
  return s === '' ? null : s
}

function igual(a: string | null, b: string | null): boolean {
  if (a === b) return true
  if (a === null || b === null) return false
  // "2500000" y "2500000.00" son el mismo valor.
  const na = Number(a)
  const nb = Number(b)
  return !isNaN(na) && !isNaN(nb) && na === nb
}

/** Compara la fila anterior con lo que se mandó a guardar; solo devuelve lo que sí cambió. */
export function diffCambios(antes: Record<string, unknown>, nuevo: Record<string, unknown>): HistorialCambios {
  const ignoradas: readonly string[] = HISTORIAL_COLUMNAS_IGNORADAS
  const cambios: HistorialCambios = {}
  for (const [columna, valor] of Object.entries(nuevo)) {
    if (ignoradas.includes(columna)) continue
    const a = texto(antes[columna])
    const d = texto(valor)
    if (!igual(a, d)) cambios[columna] = { antes: a, despues: d }
  }
  return cambios
}

/** Datos de identificación de una fila de base_kibah para el historial. */
export function identidad(row: Record<string, unknown>): Pick<HistorialNuevo, 'propiedad_id' | 'id_propiedad' | 'nombre_kibah' | 'unidad' | 'torre'> {
  return {
    propiedad_id: typeof row.id === 'number' ? row.id : Number(row.id) || null,
    id_propiedad: texto(row.id_propiedad),
    nombre_kibah: texto(row['Nombre Kibah']),
    unidad: texto(row['Unidad']),
    torre: texto(row['Nombre Desarrollador']),
  }
}

/** Guarda una entrada y devuelve su id. Lanza error si no se pudo (ej. falta correr sql/011). */
export async function registrar(entrada: HistorialNuevo, actor: HistorialActor): Promise<number> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(HISTORIAL_TABLE)
    .insert({
      ...entrada,
      usuario_id: actor.id,
      usuario_nombre: actor.nombre,
      usuario_email: actor.email,
    })
    .select('id')
    .single()

  if (error) throw new Error(`No se pudo guardar el historial (¿falta correr sql/011-historial-propiedades.sql?): ${error.message}`)
  return (data as { id: number }).id
}

/** Quita una entrada que se registró antes de una operación que al final falló. */
export async function descartar(id: number): Promise<void> {
  const supabase = createAdminClient()
  const { error } = await supabase.from(HISTORIAL_TABLE).delete().eq('id', id)
  if (error) console.error('Error descartando entrada de historial:', error.message)
}

interface HistorialPage {
  data: HistorialEntrada[]
  nextCursor: string | null
}

/** Historial de las unidades de un desarrollo (misma liga por "Nombre Kibah"), de lo más nuevo a lo más viejo. */
export async function getHistorialByNombreKibah(
  nombreKibah: string,
  opts: { cursor?: string; perPage: number }
): Promise<HistorialPage> {
  const supabase = createAdminClient()

  let query = supabase
    .from(HISTORIAL_TABLE)
    .select(ENTRADA_COLUMNS)
    .ilike('nombre_kibah', escapeIlike(nombreKibah))
    .order('id', { ascending: false })
    .limit(opts.perPage + 1)

  if (opts.cursor) query = query.lt('id', opts.cursor)

  const { data, error } = await query
  if (error) throw new Error(error.message)

  const items = (data ?? []) as HistorialEntrada[]
  const hasMore = items.length > opts.perPage
  if (hasMore) items.pop()

  return { data: items, nextCursor: hasMore && items.length > 0 ? String(items[items.length - 1].id) : null }
}

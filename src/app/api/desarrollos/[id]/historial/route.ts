import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import * as desarrollosDal from '@/lib/dal/desarrollos'
import * as historialDal from '@/lib/dal/historial-propiedades'
import { requirePermission, isAuthError } from '@/lib/auth/permissions'
import { HISTORIAL_PER_PAGE, PERMISO_PROPIEDADES_EDIT } from '@/lib/utils/constants'

const querySchema = z.object({
  cursor: z.string().regex(/^\d+$/).optional(),
  per_page: z.coerce.number().int().min(1).max(50).default(HISTORIAL_PER_PAGE),
})

/** Historial de cambios de las unidades de un desarrollo: quién cambió qué. Solo lectura. */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Ver el desarrollo y poder editar propiedades: el historial muestra valores de todas las columnas
  // (también las ocultas por visibilidad), igual que el formulario de edición.
  const authDesarrollos = await requirePermission('desarrollos.view')
  if (isAuthError(authDesarrollos)) return authDesarrollos
  const authPropiedades = await requirePermission(PERMISO_PROPIEDADES_EDIT)
  if (isAuthError(authPropiedades)) return authPropiedades

  const { id } = await params
  const numId = parseInt(id, 10)
  if (isNaN(numId)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 })

  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.issues }, { status: 400 })
  }
  const { cursor, per_page } = parsed.data

  const desarrollo = await desarrollosDal.getDesarrolloById(numId)
  if (!desarrollo) return NextResponse.json({ error: 'Desarrollo no encontrado' }, { status: 404 })

  const nombreKibah = desarrollo.nombre_kibah?.trim()
  if (!nombreKibah) {
    return NextResponse.json({ data: [], pagination: { per_page, next_cursor: null, has_more: false } })
  }

  try {
    const page = await historialDal.getHistorialByNombreKibah(nombreKibah, { cursor, perPage: per_page })
    return NextResponse.json({
      data: page.data,
      pagination: { per_page, next_cursor: page.nextCursor, has_more: !!page.nextCursor },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al cargar el historial'
    console.error('Error fetching historial:', message)
    // Tabla faltante = no se ha corrido sql/011 en Supabase.
    if (/relation|schema cache|does not exist/i.test(message)) {
      return NextResponse.json({ error: 'Falta correr sql/011-historial-propiedades.sql en Supabase' }, { status: 500 })
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

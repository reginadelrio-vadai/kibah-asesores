import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { citasQuerySchema } from '@/lib/validations/citas'
import { getCitasPage, getCitasResumen, type CitasFiltros } from '@/lib/dal/lead-citas'
import { inicioFechaLocal } from '@/lib/utils/fechas'

/**
 * Citas para analizar: resumen (totales y por asesor) + lista paginada por cursor.
 * Dirección/Gerencia ven todas (y pueden filtrar por asesor); un asesor solo las suyas.
 * ?desde=&hasta= (YYYY-MM-DD, por fecha de la cita), ?estatus=, ?cursor= (solo la lista).
 */
export async function GET(request: NextRequest) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth
  const parsed = citasQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  if (!parsed.success) return NextResponse.json({ error: 'Filtros inválidos' }, { status: 400 })
  const { desde, hasta, asesor, estatus, cursor } = parsed.data

  const filtros: CitasFiltros = {
    soloAsesorId: auth.isAdmin ? undefined : auth.userId,
    asesorId: auth.isAdmin ? asesor : undefined,
    desde: desde ? inicioFechaLocal(desde).toISOString() : undefined,
    hasta: hasta ? inicioFechaLocal(hasta, 1).toISOString() : undefined,
  }
  try {
    const [page, resumen] = await Promise.all([
      getCitasPage({ ...filtros, estatus }, cursor),
      cursor ? Promise.resolve(null) : getCitasResumen(filtros),
    ])
    return NextResponse.json({ data: page.data, resumen, pagination: { next_cursor: page.nextCursor, has_more: !!page.nextCursor } })
  } catch (err) {
    return errorResponse(err)
  }
}

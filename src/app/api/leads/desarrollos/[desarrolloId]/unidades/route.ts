import { NextRequest, NextResponse } from 'next/server'
import { requirePermission, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { getDesarrolloById } from '@/lib/dal/desarrollos'
import { getUnidadesParaPdf } from '@/lib/dal/desarrollo-unidades'

type Ctx = { params: Promise<{ desarrolloId: string }> }

/** Unidades (hijas) de un desarrollo con todas sus columnas, para elegirlas y generar el PDF. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const auth = await requirePermission('propiedades.view')
  if (isAuthError(auth)) return auth

  const { desarrolloId } = await params
  const id = Number(desarrolloId)
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: 'Desarrollo inválido' }, { status: 400 })
  const cursor = request.nextUrl.searchParams.get('cursor')
  const soloDisponibles = request.nextUrl.searchParams.get('disponibles') !== '0'

  try {
    const desarrollo = await getDesarrolloById(id)
    if (!desarrollo) return NextResponse.json({ error: 'Desarrollo no encontrado' }, { status: 404 })
    if (!desarrollo.nombre_kibah?.trim()) return NextResponse.json({ data: [], pagination: { next_cursor: null, has_more: false } })
    const page = await getUnidadesParaPdf(desarrollo.nombre_kibah, { cursor: cursor && /^\d+$/.test(cursor) ? cursor : undefined, soloDisponibles })
    return NextResponse.json({ data: page.data, pagination: { next_cursor: page.nextCursor, has_more: !!page.nextCursor } })
  } catch (err) {
    return errorResponse(err)
  }
}

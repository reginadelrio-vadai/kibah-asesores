import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { movimientoSchema, movimientosQuerySchema } from '@/lib/validations/finanzas'
import { createMovimiento, getMovimientosPage } from '@/lib/dal/movimientos'
import { getTotalesMovimientos, rangoMes } from '@/lib/services/finanzas-service'

/** Ingresos y gastos del mes (paginados) y sus totales en la primera página. */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth

  const parsed = movimientosQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  if (!parsed.success) return NextResponse.json({ error: 'Filtros inválidos' }, { status: 400 })
  const { mes, tipo, cursor } = parsed.data

  try {
    const [page, totales] = await Promise.all([
      getMovimientosPage({ ...rangoMes(mes), tipo }, cursor),
      cursor ? Promise.resolve(null) : getTotalesMovimientos(mes),
    ])
    return NextResponse.json({ data: page.data, totales, pagination: { next_cursor: page.nextCursor, has_more: !!page.nextCursor } })
  } catch (err) {
    return errorResponse(err)
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth

  const parsed = movimientoSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Revisa los campos' }, { status: 400 })

  try {
    const data = await createMovimiento({ ...parsed.data, operacion_id: null, created_by: auth.userId })
    return NextResponse.json({ data }, { status: 201 })
  } catch (err) {
    return errorResponse(err)
  }
}

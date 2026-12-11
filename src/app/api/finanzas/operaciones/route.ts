import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { operacionCreateSchema, operacionesQuerySchema } from '@/lib/validations/finanzas'
import { createOperacion, getOperacionByLead, getOperacionesPage } from '@/lib/dal/operaciones'
import { erroresReparto } from '@/lib/utils/comisiones'
import { OPERACION_ESTATUS } from '@/lib/utils/constants'

export async function GET(request: NextRequest) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth

  const parsed = operacionesQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  if (!parsed.success) return NextResponse.json({ error: 'Filtros inválidos' }, { status: 400 })
  const { cursor, ...filtros } = parsed.data

  try {
    const page = await getOperacionesPage(filtros, cursor)
    return NextResponse.json({ data: page.data, pagination: { next_cursor: page.nextCursor, has_more: !!page.nextCursor } })
  } catch (err) {
    return errorResponse(err)
  }
}

/** Operación capturada a mano (sin pasar por el pipeline). */
export async function POST(request: NextRequest) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth

  const parsed = operacionCreateSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Revisa los campos' }, { status: 400 })
  const d = parsed.data
  const invalido = erroresReparto({
    pct_asesor: d.pct_asesor ?? 0,
    pct_director: d.pct_director ?? 0,
    pct_captacion: d.pct_captacion ?? 0,
    socios: d.socios ?? [],
  })
  if (invalido) return NextResponse.json({ error: invalido }, { status: 400 })

  try {
    if (d.lead_id && (await getOperacionByLead(d.lead_id))) {
      return NextResponse.json({ error: 'Ese lead ya tiene una operación registrada' }, { status: 409 })
    }
    const op = await createOperacion({ ...d, estatus: OPERACION_ESTATUS.PENDIENTE, created_by: auth.userId })
    return NextResponse.json({ data: op }, { status: 201 })
  } catch (err) {
    return errorResponse(err)
  }
}

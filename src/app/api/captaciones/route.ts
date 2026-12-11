import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { captacionCreateSchema, captacionesQuerySchema } from '@/lib/validations/captacion'
import * as dal from '@/lib/dal/captaciones'
import { CAPTACION_ESTATUS, LEADS_PER_COLUMN } from '@/lib/utils/constants'
import { CAPTACION_TABS } from '@/lib/utils/constants-captacion'

/** Kanban (primera página por grupo de pasos) o lista paginada por cursor. ?columna= para "ver más" de una columna. */
export async function GET(request: NextRequest) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth

  const parsed = captacionesQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  if (!parsed.success) return NextResponse.json({ error: 'Filtros inválidos', details: parsed.error.issues }, { status: 400 })
  const { vista, cursor, columna, estatus, asesor, q } = parsed.data

  const filtros: dal.CaptacionFiltros = {
    soloAsesorId: auth.isAdmin ? undefined : auth.userId,
    asesorId: auth.isAdmin ? asesor : undefined,
    estatus,
    q,
  }

  try {
    if (vista === 'kanban' && !cursor) {
      return NextResponse.json({ columnas: await dal.getCaptacionesKanban(filtros, LEADS_PER_COLUMN) })
    }
    const tab = CAPTACION_TABS.find((t) => t.id === columna)
    const page = await dal.getCaptacionesPage(
      tab ? { ...filtros, pasoMin: tab.min, pasoMax: tab.max } : filtros,
      cursor,
      tab ? LEADS_PER_COLUMN : undefined
    )
    return NextResponse.json({ data: page.data, total: page.total, pagination: { next_cursor: page.nextCursor, has_more: !!page.nextCursor } })
  } catch (err) {
    return errorResponse(err)
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth

  const parsed = captacionCreateSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Revisa los campos' }, { status: 400 })
  const { asesor_id, ...datos } = parsed.data

  try {
    const c = await dal.createCaptacion({
      ...datos,
      // Un asesor solo puede crear captaciones para sí mismo.
      asesor_id: auth.isAdmin ? asesor_id ?? auth.userId : auth.userId,
      estatus: CAPTACION_ESTATUS.ACTIVA,
      paso: datos.origen ? 2 : 1,
      created_by: auth.userId,
    })
    return NextResponse.json({ data: c }, { status: 201 })
  } catch (err) {
    return errorResponse(err)
  }
}

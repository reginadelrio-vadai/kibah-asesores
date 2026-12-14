import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { captacionCreateSchema, captacionesQuerySchema } from '@/lib/validations/captacion'
import * as dal from '@/lib/dal/captaciones'
import { getDocumentosByCaptacion } from '@/lib/dal/captacion-documentos'
import { CAPTACION_ESTATUS, CAPTACION_ETAPA, CAPTACION_SIN_NOMBRE, LEADS_PER_COLUMN } from '@/lib/utils/constants'

/** Pipeline (primera página por etapa) o lista paginada por cursor. ?etapa= para "ver más" de una columna. */
export async function GET(request: NextRequest) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth

  const parsed = captacionesQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  if (!parsed.success) return NextResponse.json({ error: 'Filtros inválidos', details: parsed.error.issues }, { status: 400 })
  const { vista, cursor, etapa, estatus, asesor, q } = parsed.data

  const filtros: dal.CaptacionFiltros = {
    soloAsesorId: auth.isAdmin ? undefined : auth.userId,
    asesorId: auth.isAdmin ? asesor : undefined,
    estatus,
    q,
  }

  try {
    if (vista === 'pipeline' && !cursor) {
      return NextResponse.json({ columnas: await dal.getCaptacionesPipeline(filtros, LEADS_PER_COLUMN) })
    }
    const page = await dal.getCaptacionesPage({ ...filtros, etapa }, cursor, etapa ? LEADS_PER_COLUMN : undefined)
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
    // Si el usuario dejó borradores vacíos de una "Nueva captación" anterior, se descartan.
    if (!datos.propietario) {
      for (const id of await dal.getBorradoresIntactos(auth.userId, CAPTACION_SIN_NOMBRE)) {
        if ((await getDocumentosByCaptacion(id)).length === 0) await dal.deleteCaptacion(id)
      }
    }
    const c = await dal.createCaptacion({
      ...datos,
      propietario: datos.propietario ?? CAPTACION_SIN_NOMBRE,
      // Un asesor solo puede crear captaciones para sí mismo.
      asesor_id: auth.isAdmin ? asesor_id ?? auth.userId : auth.userId,
      estatus: CAPTACION_ESTATUS.ACTIVA,
      // Alta manual: ya hubo primer contacto (la de Whaapy entra como prospecto).
      etapa: CAPTACION_ETAPA.PRIMER_CONTACTO,
      created_by: auth.userId,
    })
    return NextResponse.json({ data: c }, { status: 201 })
  } catch (err) {
    return errorResponse(err)
  }
}

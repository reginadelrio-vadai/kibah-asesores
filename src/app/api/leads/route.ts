import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { leadCreateSchema, leadsQuerySchema } from '@/lib/validations/leads'
import * as leadsDal from '@/lib/dal/leads'
import { LEAD_ETAPA_NUEVO, LEAD_ORIGENES } from '@/lib/utils/constants'
import { crearLeadEnWhaapy } from '@/lib/services/lead-service'

/** Kanban (primera página por etapa) o lista paginada por cursor. */
export async function GET(request: NextRequest) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth

  const parsed = leadsQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  if (!parsed.success) return NextResponse.json({ error: 'Filtros inválidos', details: parsed.error.issues }, { status: 400 })
  const { vista, cursor, etapa, asesor, q, chips, estado, ...fechas } = parsed.data

  const filtros: leadsDal.LeadFiltros = {
    soloAsesorId: auth.isAdmin ? undefined : auth.userId,
    asesorId: auth.isAdmin ? asesor : undefined,
    etapaId: etapa,
    q,
    creadoDesde: fechas.creado_desde,
    creadoHasta: fechas.creado_hasta,
    actividadDesde: fechas.actividad_desde,
    actividadHasta: fechas.actividad_hasta,
    mensajeDesde: fechas.mensaje_desde,
    mensajeHasta: fechas.mensaje_hasta,
    chips,
    estado,
  }

  try {
    if (vista === 'kanban' && !cursor) {
      return NextResponse.json({ columnas: await leadsDal.getKanban(filtros) })
    }
    const page = await leadsDal.getLeadsPage(filtros, cursor)
    return NextResponse.json({ data: page.data, total: page.total, pagination: { next_cursor: page.nextCursor, has_more: !!page.nextCursor } })
  } catch (err) {
    return errorResponse(err)
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth

  const parsed = leadCreateSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: 'Revisa los campos', details: parsed.error.issues }, { status: 400 })
  const { asesor_id, etapa_id, ...datos } = parsed.data

  try {
    const lead = await leadsDal.createLead({
      ...datos,
      etapa_id: etapa_id ?? LEAD_ETAPA_NUEVO,
      // Un asesor solo puede crear leads para sí mismo.
      asesor_id: auth.isAdmin ? asesor_id ?? null : auth.userId,
      origen: datos.origen ?? LEAD_ORIGENES[0],
      created_by: auth.userId,
    })
    // Se crea también en Whaapy, con su etapa y asesor (si falla, el lead queda en el CRM con un aviso).
    const aviso = await crearLeadEnWhaapy(lead)
    return NextResponse.json({ data: lead, aviso }, { status: 201 })
  } catch (err) {
    return errorResponse(err)
  }
}

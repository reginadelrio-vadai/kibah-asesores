import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { captacionResumenQuerySchema } from '@/lib/validations/captacion'
import * as dal from '@/lib/dal/captaciones'
import { contarActividadDesde, getActividad } from '@/lib/dal/captacion-actividad'
import { CAPTACION_ACTIVIDAD_DIAS } from '@/lib/utils/constants'
import type { CaptacionResumen } from '@/types/captacion'

/**
 * Indicadores de Captación y el historial de Actividad Whaapy (quién etiquetó a quién).
 * Con ?cursor= solo regresa la siguiente página del historial.
 */
export async function GET(request: NextRequest) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth

  const parsed = captacionResumenQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  if (!parsed.success) return NextResponse.json({ error: 'Filtros inválidos' }, { status: 400 })
  const { asesor, cursor } = parsed.data

  const alcance = { soloAsesorId: auth.isAdmin ? undefined : auth.userId, asesorId: auth.isAdmin ? asesor : undefined }
  const idAsesor = alcance.soloAsesorId ?? alcance.asesorId

  try {
    // Un asesor (o el filtro por asesor) solo ve la actividad de sus captaciones.
    const actFiltros = idAsesor ? { captacionIds: await dal.getCaptacionIdsDeAsesor(idAsesor) } : {}
    const actividad = await getActividad(actFiltros, cursor)
    if (cursor) return NextResponse.json({ actividad })

    const desde = new Date(Date.now() - CAPTACION_ACTIVIDAD_DIAS * 86_400_000).toISOString()
    const [conteos, etiquetadosRecientes] = await Promise.all([dal.getCaptacionesConteos(alcance), contarActividadDesde(desde, actFiltros)])
    const resumen: CaptacionResumen = { ...conteos, etiquetadosRecientes }
    return NextResponse.json({ resumen, actividad })
  } catch (err) {
    return errorResponse(err)
  }
}

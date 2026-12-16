import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireLeadAccess, isLeadAccessError, errorResponse } from '@/lib/auth/lead-auth'
import { RecomendacionError } from '@/lib/services/lead-match-service'
import { obtenerRecomendaciones, recomendacionesGuardadas } from '@/lib/services/recomendaciones-service'

export const maxDuration = 60

type Ctx = { params: Promise<{ id: string }> }

const bodySchema = z.object({ forzar: z.boolean().optional() })

/** Recomendaciones guardadas del lead (no llama a la IA). { data: null } si nunca se pidieron. */
export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access
  try {
    return NextResponse.json({ data: await recomendacionesGuardadas(access.lead) })
  } catch (err) {
    return errorResponse(err)
  }
}

/**
 * La IA recomienda desarrollos (padres) según el formulario de presupuesto y el resultado se guarda.
 * Sin `forzar`, si ya hay recomendaciones con el mismo formulario se regresan sin gastar tokens.
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: 'Parámetros inválidos' }, { status: 400 })

  try {
    return NextResponse.json({ data: await obtenerRecomendaciones(access.lead, parsed.data.forzar === true) })
  } catch (err) {
    if (err instanceof RecomendacionError) return NextResponse.json({ error: err.message }, { status: err.status })
    return errorResponse(err)
  }
}

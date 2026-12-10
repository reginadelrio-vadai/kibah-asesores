import { NextRequest, NextResponse } from 'next/server'
import { requireLeadAccess, isLeadAccessError, errorResponse } from '@/lib/auth/lead-auth'
import { recomendarDesarrollos, RecomendacionError } from '@/lib/services/lead-match-service'

export const maxDuration = 60

type Ctx = { params: Promise<{ id: string }> }

/** La IA recomienda desarrollos (padres) según el formulario de presupuesto del lead. */
export async function POST(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access

  try {
    const res = await recomendarDesarrollos(access.lead)
    return NextResponse.json(res)
  } catch (err) {
    if (err instanceof RecomendacionError) return NextResponse.json({ error: err.message }, { status: err.status })
    return errorResponse(err)
  }
}

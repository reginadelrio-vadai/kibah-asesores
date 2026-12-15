import { NextRequest, NextResponse } from 'next/server'
import { requireLeadAccess, isLeadAccessError, errorResponse } from '@/lib/auth/lead-auth'
import { refrescarLeadDesdeWhaapy } from '@/lib/services/whaapy-lead-refresh'

type Ctx = { params: Promise<{ id: string }> }

/** Al abrir la ficha: trae de Whaapy lo nuevo de este lead. Regresa { cambios }. */
export async function POST(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access
  try {
    return NextResponse.json({ data: await refrescarLeadDesdeWhaapy(access.lead) })
  } catch (err) {
    return errorResponse(err)
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { requireLeadAccess, isLeadAccessError, errorResponse } from '@/lib/auth/lead-auth'
import { desarrolloLigaSchema } from '@/lib/validations/leads'
import { desligarDesarrollo, getDesarrollosByLead, ligarDesarrollo } from '@/lib/dal/lead-desarrollos'
import { touchLead } from '@/lib/dal/leads'

type Ctx = { params: Promise<{ id: string }> }

/** Liga un desarrollo (padre) al lead. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access

  const parsed = desarrolloLigaSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: 'Desarrollo inválido' }, { status: 400 })

  try {
    await ligarDesarrollo(id, parsed.data.desarrollo_id, parsed.data.origen, parsed.data.razon ?? null, access.auth.userId)
    await touchLead(id)
    return NextResponse.json({ data: await getDesarrollosByLead(id) }, { status: 201 })
  } catch (err) {
    return errorResponse(err)
  }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access
  const desarrolloId = Number(request.nextUrl.searchParams.get('desarrollo_id'))
  if (!Number.isInteger(desarrolloId) || desarrolloId <= 0) return NextResponse.json({ error: 'Desarrollo inválido' }, { status: 400 })

  try {
    await desligarDesarrollo(id, desarrolloId)
    return NextResponse.json({ data: await getDesarrollosByLead(id) })
  } catch (err) {
    return errorResponse(err)
  }
}

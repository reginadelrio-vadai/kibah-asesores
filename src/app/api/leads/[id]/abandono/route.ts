import { NextRequest, NextResponse } from 'next/server'
import { requireLeadAccess, isLeadAccessError, errorResponse } from '@/lib/auth/lead-auth'
import { leadAbandonoSchema } from '@/lib/validations/leads'
import * as leadsDal from '@/lib/dal/leads'
import { LeadError } from '@/lib/services/lead-service'
import { marcarAbandono } from '@/lib/services/lead-abandono'

type Ctx = { params: Promise<{ id: string }> }

/** Abandona o reactiva el lead (tag "abandoned" en Whaapy y en el CRM). Cualquiera con acceso al lead. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access

  const parsed = leadAbandonoSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: 'Revisa los campos', details: parsed.error.issues }, { status: 400 })

  try {
    await marcarAbandono(access.lead, parsed.data.abandonado)
    return NextResponse.json({ data: await leadsDal.getLeadById(id) })
  } catch (err) {
    if (err instanceof LeadError) return NextResponse.json({ error: err.message }, { status: err.status })
    return errorResponse(err)
  }
}

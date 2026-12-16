import { NextRequest, NextResponse } from 'next/server'
import { requireLeadAccess, isLeadAccessError, errorResponse } from '@/lib/auth/lead-auth'
import { citaCreateSchema } from '@/lib/validations/citas'
import { getCitasByLead } from '@/lib/dal/lead-citas'
import { crearCita } from '@/lib/services/cita-service'

type Ctx = { params: Promise<{ id: string }> }

/** Citas del lead, las más recientes primero. */
export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access
  try {
    return NextResponse.json({ data: await getCitasByLead(id) })
  } catch (err) {
    return errorResponse(err)
  }
}

/** Agenda (o registra) una cita del lead: evento en Google Calendar y etapa "Cita agendada" / "Cita concretada". */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access
  const parsed = citaCreateSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Revisa los campos' }, { status: 400 })
  try {
    const res = await crearCita(access.lead, access.auth.userId, parsed.data)
    return NextResponse.json({ data: res.cita, etapa: res.etapa, aviso: res.avisos.join(' ') || undefined }, { status: 201 })
  } catch (err) {
    return errorResponse(err)
  }
}

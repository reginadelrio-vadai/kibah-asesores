import { NextRequest, NextResponse } from 'next/server'
import { requireLeadAccess, isLeadAccessError, errorResponse } from '@/lib/auth/lead-auth'
import { touchLead, updateLead } from '@/lib/dal/leads'
import { createNota } from '@/lib/dal/lead-notas'
import { whaapyFichaPatchSchema } from '@/lib/validations/whaapy-contacto'
import { guardarFicha, obtenerFicha, type RegistroWhaapy } from '@/lib/services/whaapy-ficha-service'
import type { Lead } from '@/types/leads'

type Ctx = { params: Promise<{ id: string }> }

function registro(lead: Pick<Lead, 'id' | 'whaapy_contact_id' | 'telefono'>): RegistroWhaapy {
  return {
    whaapy_contact_id: lead.whaapy_contact_id,
    telefono: lead.telefono,
    ligar: async (contactId) => void (await updateLead(lead.id, { whaapy_contact_id: contactId })),
  }
}

/** Todo lo que Whaapy tiene del contacto del lead (datos, tags, campos personalizados, notas). */
export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access
  try {
    return NextResponse.json(await obtenerFicha(registro(access.lead)))
  } catch (err) {
    return errorResponse(err)
  }
}

/** Guarda en Whaapy los cambios; nombre y correo también se actualizan en el lead y la nota nueva queda en sus notas. */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access
  const parsed = whaapyFichaPatchSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Revisa los campos' }, { status: 400 })
  try {
    const ficha = await guardarFicha(registro(access.lead), parsed.data, access.auth.userId)
    if (!ficha) return NextResponse.json({ error: 'Este lead no está en Whaapy.' }, { status: 404 })
    if (parsed.data.nuevaNota) {
      await createNota(id, access.auth.userId, parsed.data.nuevaNota)
      await touchLead(id)
    }
    const local: Partial<Lead> = {}
    if (parsed.data.nombre) local.nombre = parsed.data.nombre
    if (parsed.data.email !== undefined) local.email = parsed.data.email
    if (Object.keys(local).length > 0) await updateLead(id, local)
    return NextResponse.json({ configurado: true, ficha })
  } catch (err) {
    return errorResponse(err)
  }
}

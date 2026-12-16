import { NextRequest, NextResponse } from 'next/server'
import { errorResponse } from '@/lib/auth/lead-auth'
import { requireCaptacionAccess, isCaptacionAccessError } from '@/lib/services/captacion-auth'
import { updateCaptacion } from '@/lib/dal/captaciones'
import { whaapyFichaPatchSchema } from '@/lib/validations/whaapy-contacto'
import { guardarFicha, obtenerFicha, type RegistroWhaapy } from '@/lib/services/whaapy-ficha-service'
import type { Captacion } from '@/types/captacion'

type Ctx = { params: Promise<{ id: string }> }

function registro(c: Pick<Captacion, 'id' | 'whaapy_contact_id' | 'telefono'>): RegistroWhaapy {
  return {
    whaapy_contact_id: c.whaapy_contact_id,
    telefono: c.telefono,
    ligar: async (contactId) => void (await updateCaptacion(c.id, { whaapy_contact_id: contactId })),
  }
}

/** Todo lo que Whaapy tiene del propietario (datos, tags, campos personalizados, notas). */
export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireCaptacionAccess(id)
  if (isCaptacionAccessError(access)) return access
  try {
    return NextResponse.json(await obtenerFicha(registro(access.captacion)))
  } catch (err) {
    return errorResponse(err)
  }
}

/** Guarda en Whaapy los cambios; nombre y correo también se actualizan en la captación. */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireCaptacionAccess(id)
  if (isCaptacionAccessError(access)) return access
  const parsed = whaapyFichaPatchSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Revisa los campos' }, { status: 400 })
  try {
    const ficha = await guardarFicha(registro(access.captacion), parsed.data, access.auth.userId)
    if (!ficha) return NextResponse.json({ error: 'Esta captación no está en Whaapy.' }, { status: 404 })
    const local: Partial<Captacion> = {}
    if (parsed.data.nombre) local.propietario = parsed.data.nombre
    if (parsed.data.email !== undefined) local.email = parsed.data.email
    if (Object.keys(local).length > 0) await updateCaptacion(id, local)
    return NextResponse.json({ configurado: true, ficha })
  } catch (err) {
    return errorResponse(err)
  }
}

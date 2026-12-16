import { NextRequest, NextResponse } from 'next/server'
import { errorResponse } from '@/lib/auth/lead-auth'
import { citaUpdateSchema } from '@/lib/validations/citas'
import { deleteCita } from '@/lib/dal/lead-citas'
import { actualizarCita, requireCitaAccess } from '@/lib/services/cita-service'

type Ctx = { params: Promise<{ id: string }> }

/** Editar la cita o cambiar su estatus (realizada, no asistió, cancelada). */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const r = await requireCitaAccess(id)
  if (r instanceof NextResponse) return r
  const parsed = citaUpdateSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Revisa los campos' }, { status: 400 })
  try {
    return NextResponse.json({ data: await actualizarCita(r.cita, parsed.data) })
  } catch (err) {
    return errorResponse(err)
  }
}

/** Borrar una cita capturada por error (para no contarla). */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const r = await requireCitaAccess(id)
  if (r instanceof NextResponse) return r
  try {
    await deleteCita(id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return errorResponse(err)
  }
}

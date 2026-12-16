import { NextRequest, NextResponse } from 'next/server'
import { errorResponse } from '@/lib/auth/lead-auth'
import { citaUpdateSchema } from '@/lib/validations/citas'
import { actualizarCita, eliminarCita, requireCitaAccess } from '@/lib/services/cita-service'

type Ctx = { params: Promise<{ id: string }> }

/** Editar la cita o cambiar su estatus (realizada, no asistió, cancelada). */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const r = await requireCitaAccess(id)
  if (r instanceof NextResponse) return r
  const parsed = citaUpdateSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Revisa los campos' }, { status: 400 })
  try {
    const res = await actualizarCita(r.cita, r.access.lead, r.access.auth.userId, parsed.data)
    return NextResponse.json({ data: res.cita, etapa: res.etapa, aviso: res.avisos.join(' ') || undefined })
  } catch (err) {
    return errorResponse(err)
  }
}

/** Borrar una cita capturada por error (para no contarla); también quita su evento de Google. */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const r = await requireCitaAccess(id)
  if (r instanceof NextResponse) return r
  try {
    const aviso = await eliminarCita(r.cita)
    return NextResponse.json({ ok: true, aviso })
  } catch (err) {
    return errorResponse(err)
  }
}

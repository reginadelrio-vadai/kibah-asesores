import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, isAuthError } from '@/lib/auth/permissions'
import { requireLeadAccess, isLeadAccessError, errorResponse } from '@/lib/auth/lead-auth'
import { tareaCreateSchema } from '@/lib/validations/leads'
import { crearTarea } from '@/lib/services/tarea-service'
import { TAREA_DURACION_DEFAULT_MIN } from '@/lib/utils/constants'

/** Crea una tarea (con o sin lead) y, si se pide, su evento en Google Calendar. */
export async function POST(request: NextRequest) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth

  const parsed = tareaCreateSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Revisa los campos' }, { status: 400 })
  const t = parsed.data

  let leadNombre: string | null = null
  // Por default la tarea es del asesor del lead; si no hay lead, de quien la crea.
  let asesorId = auth.userId
  if (t.lead_id) {
    const access = await requireLeadAccess(t.lead_id)
    if (isLeadAccessError(access)) return access
    leadNombre = access.lead.nombre
    asesorId = access.lead.asesor_id ?? auth.userId
  }
  if (t.asesor_id && auth.isAdmin) asesorId = t.asesor_id

  try {
    const res = await crearTarea(auth.userId, asesorId, {
      lead_id: t.lead_id ?? null,
      lead_nombre: leadNombre,
      titulo: t.titulo,
      tipo: t.tipo,
      vence_at: t.vence_at,
      duracion_min: t.duracion_min ?? TAREA_DURACION_DEFAULT_MIN,
      recordatorio_google: t.recordatorio_google,
      descripcion: t.descripcion ?? null,
      origen: t.origen,
    })
    return NextResponse.json({ data: res.tarea, aviso: res.aviso }, { status: 201 })
  } catch (err) {
    return errorResponse(err)
  }
}

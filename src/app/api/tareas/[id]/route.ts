import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { tareaUpdateSchema } from '@/lib/validations/leads'
import { getTareaById } from '@/lib/dal/lead-tareas'
import { actualizarTarea, eliminarTarea } from '@/lib/services/tarea-service'

type Ctx = { params: Promise<{ id: string }> }

async function cargar(id: string) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth
  const tarea = await getTareaById(id).catch(() => null)
  if (!tarea) return NextResponse.json({ error: 'Tarea no encontrada' }, { status: 404 })
  if (!auth.isAdmin && tarea.asesor_id !== auth.userId) return NextResponse.json({ error: 'Esta tarea no es tuya' }, { status: 403 })
  return { auth, tarea }
}

/** Completar, posponer o editar. */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const r = await cargar(id)
  if (r instanceof NextResponse) return r

  const parsed = tareaUpdateSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Revisa los campos' }, { status: 400 })

  try {
    const res = await actualizarTarea(r.auth.userId, r.tarea, parsed.data)
    return NextResponse.json({ data: res.tarea, aviso: res.aviso })
  } catch (err) {
    return errorResponse(err)
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const r = await cargar(id)
  if (r instanceof NextResponse) return r
  try {
    const res = await eliminarTarea(r.auth.userId, r.tarea)
    return NextResponse.json({ ok: true, aviso: res.aviso })
  } catch (err) {
    return errorResponse(err)
  }
}

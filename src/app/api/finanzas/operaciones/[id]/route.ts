import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { operacionAccionSchema, operacionUpdateSchema } from '@/lib/validations/finanzas'
import { deleteOperacion, getOperacion, getOperacionByLead, updateOperacion } from '@/lib/dal/operaciones'
import { marcarCobrada, marcarRepartoPagado } from '@/lib/services/operacion-service'
import { erroresReparto } from '@/lib/utils/comisiones'
import { OPERACION_ESTATUS } from '@/lib/utils/constants'
import type { Operacion } from '@/types/finanzas'

type Ctx = { params: Promise<{ id: string }> }
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function cargar(params: Ctx['params']): Promise<Operacion | NextResponse> {
  const { id } = await params
  const op = UUID_RE.test(id) ? await getOperacion(id) : null
  return op ?? NextResponse.json({ error: 'Operación no encontrada' }, { status: 404 })
}

/** Edita los datos de la operación. */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth

  const parsed = operacionUpdateSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Revisa los campos' }, { status: 400 })

  try {
    const op = await cargar(params)
    if (op instanceof NextResponse) return op
    const { estatus, ...patch } = parsed.data
    const final = { ...op, ...patch }
    const invalido = erroresReparto(final)
    if (invalido) return NextResponse.json({ error: invalido }, { status: 400 })
    if (patch.lead_id && patch.lead_id !== op.lead_id) {
      const otra = await getOperacionByLead(patch.lead_id)
      if (otra) return NextResponse.json({ error: 'Ese lead ya tiene una operación registrada' }, { status: 409 })
    }

    let actualizada = await updateOperacion(op.id, patch as Partial<Operacion>)
    // Cobrada se maneja con su acción (registra el ingreso); aquí solo pendiente/cancelada.
    if (estatus === OPERACION_ESTATUS.COBRADA) actualizada = await marcarCobrada(actualizada, true, auth.userId)
    else if (estatus && estatus !== actualizada.estatus) {
      if (actualizada.estatus === OPERACION_ESTATUS.COBRADA) actualizada = await marcarCobrada(actualizada, false, auth.userId)
      actualizada = await updateOperacion(op.id, { estatus })
    }
    return NextResponse.json({ data: actualizada })
  } catch (err) {
    return errorResponse(err)
  }
}

/** Acciones rápidas: marcar cobrada / reparto pagado (y revertir). */
export async function POST(request: NextRequest, { params }: Ctx) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth

  const parsed = operacionAccionSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: 'Acción inválida' }, { status: 400 })

  try {
    const op = await cargar(params)
    if (op instanceof NextResponse) return op
    if (op.estatus === OPERACION_ESTATUS.CANCELADA) return NextResponse.json({ error: 'La operación está cancelada' }, { status: 400 })
    const { accion, valor } = parsed.data
    const data = accion === 'cobrada' ? await marcarCobrada(op, valor, auth.userId) : await marcarRepartoPagado(op, valor, auth.userId)
    return NextResponse.json({ data })
  } catch (err) {
    return errorResponse(err)
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth
  try {
    const op = await cargar(params)
    if (op instanceof NextResponse) return op
    await deleteOperacion(op.id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return errorResponse(err)
  }
}

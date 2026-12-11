import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { movimientoSchema } from '@/lib/validations/finanzas'
import { deleteMovimiento, updateMovimiento } from '@/lib/dal/movimientos'

type Ctx = { params: Promise<{ id: string }> }
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function PATCH(request: NextRequest, { params }: Ctx) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth
  const { id } = await params
  if (!UUID_RE.test(id)) return NextResponse.json({ error: 'Movimiento no encontrado' }, { status: 404 })

  const parsed = movimientoSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Revisa los campos' }, { status: 400 })

  try {
    return NextResponse.json({ data: await updateMovimiento(id, parsed.data) })
  } catch (err) {
    return errorResponse(err)
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth
  const { id } = await params
  if (!UUID_RE.test(id)) return NextResponse.json({ error: 'Movimiento no encontrado' }, { status: 404 })
  try {
    await deleteMovimiento(id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return errorResponse(err)
  }
}

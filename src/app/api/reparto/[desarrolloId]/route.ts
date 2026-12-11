import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { repartoSchema } from '@/lib/validations/finanzas'
import { deleteReparto, getDesarrolloFinanzas, getFilaReparto, upsertReparto } from '@/lib/dal/reparto'
import { erroresReparto } from '@/lib/utils/comisiones'

type Ctx = { params: Promise<{ desarrolloId: string }> }

async function idValido(params: Ctx['params']): Promise<number | null> {
  const { desarrolloId } = await params
  const id = Number(desarrolloId)
  return Number.isInteger(id) && id > 0 ? id : null
}

/** Guarda el reparto propio del desarrollo. */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth
  const id = await idValido(params)
  if (!id) return NextResponse.json({ error: 'Desarrollo no encontrado' }, { status: 404 })

  const parsed = repartoSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Revisa los campos' }, { status: 400 })
  const invalido = erroresReparto(parsed.data)
  if (invalido) return NextResponse.json({ error: invalido }, { status: 400 })

  try {
    if (!(await getDesarrolloFinanzas(id))) return NextResponse.json({ error: 'Desarrollo no encontrado' }, { status: 404 })
    await upsertReparto(id, parsed.data, auth.userId)
    return NextResponse.json({ data: await getFilaReparto(id) })
  } catch (err) {
    return errorResponse(err)
  }
}

/** Regresa el desarrollo al reparto por default. */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth
  const id = await idValido(params)
  if (!id) return NextResponse.json({ error: 'Desarrollo no encontrado' }, { status: 404 })
  try {
    await deleteReparto(id)
    return NextResponse.json({ data: await getFilaReparto(id) })
  } catch (err) {
    return errorResponse(err)
  }
}

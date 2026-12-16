import { NextRequest, NextResponse } from 'next/server'
import { requireLeadAccess, isLeadAccessError, errorResponse } from '@/lib/auth/lead-auth'
import { notaSchema } from '@/lib/validations/leads'
import { createNota, deleteNota, updateNota } from '@/lib/dal/lead-notas'
import { touchLead } from '@/lib/dal/leads'
import { enviarNotaLeadAWhaapy } from '@/lib/services/whaapy-notas-service'

type Ctx = { params: Promise<{ id: string }> }

export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access

  const parsed = notaSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Nota inválida' }, { status: 400 })

  try {
    const nota = await createNota(id, access.auth.userId, parsed.data.texto)
    await touchLead(id)
    // También se agrega en Whaapy (firmada "[CRM · Nombre]"). Si falla, la nota queda en el CRM y se avisa.
    const aviso = await enviarNotaLeadAWhaapy(access.lead, access.auth.userId, parsed.data.texto)
    return NextResponse.json({ data: nota, ...(aviso ? { aviso } : {}) }, { status: 201 })
  } catch (err) {
    return errorResponse(err)
  }
}

/** Editar el texto de una nota (?nota=<id>). */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access
  const notaId = request.nextUrl.searchParams.get('nota')
  if (!notaId) return NextResponse.json({ error: 'Falta la nota' }, { status: 400 })

  const parsed = notaSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Nota inválida' }, { status: 400 })

  try {
    const nota = await updateNota(notaId, id, parsed.data.texto)
    await touchLead(id)
    return NextResponse.json({ data: nota })
  } catch (err) {
    return errorResponse(err)
  }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access
  const notaId = request.nextUrl.searchParams.get('nota')
  if (!notaId) return NextResponse.json({ error: 'Falta la nota' }, { status: 400 })

  try {
    await deleteNota(notaId, id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return errorResponse(err)
  }
}

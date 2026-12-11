import { NextRequest, NextResponse } from 'next/server'
import { errorResponse } from '@/lib/auth/lead-auth'
import { requireCaptacionAccess, isCaptacionAccessError } from '@/lib/services/captacion-auth'
import { captacionUpdateSchema } from '@/lib/validations/captacion'
import * as dal from '@/lib/dal/captaciones'
import { deleteDocumentoCaptacion, getDocumentosByCaptacion } from '@/lib/dal/captacion-documentos'
import { CAPTACION_ESTATUS } from '@/lib/utils/constants'
import type { Captacion } from '@/types/captacion'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireCaptacionAccess(id)
  if (isCaptacionAccessError(access)) return access
  try {
    const documentos = await getDocumentosByCaptacion(id)
    return NextResponse.json({ data: { captacion: access.captacion, documentos } })
  } catch (err) {
    return errorResponse(err)
  }
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireCaptacionAccess(id)
  if (isCaptacionAccessError(access)) return access

  const parsed = captacionUpdateSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Revisa los campos' }, { status: 400 })
  const { asesor_id, estatus, ...resto } = parsed.data

  if (asesor_id !== undefined && !access.auth.isAdmin) {
    return NextResponse.json({ error: 'Solo Dirección o Gerencia pueden reasignar captaciones' }, { status: 403 })
  }

  const patch: Partial<Captacion> = { ...resto }
  if (asesor_id !== undefined) patch.asesor_id = asesor_id
  if (estatus !== undefined) {
    patch.estatus = estatus
    if (estatus === CAPTACION_ESTATUS.PUBLICADA && !access.captacion.publicada_at) patch.publicada_at = new Date().toISOString()
    if (estatus !== CAPTACION_ESTATUS.PUBLICADA) patch.publicada_at = null
  }

  try {
    if (Object.keys(patch).length > 0) await dal.updateCaptacion(id, patch)
    return NextResponse.json({ data: await dal.getCaptacionById(id) })
  } catch (err) {
    return errorResponse(err)
  }
}

/** Solo Director/Gerencia. Borra también los documentos en Storage. */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireCaptacionAccess(id)
  if (isCaptacionAccessError(access)) return access
  if (!access.auth.isAdmin) return NextResponse.json({ error: 'Solo Dirección o Gerencia pueden borrar captaciones' }, { status: 403 })

  try {
    for (const d of await getDocumentosByCaptacion(id)) await deleteDocumentoCaptacion(d)
    await dal.deleteCaptacion(id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return errorResponse(err)
  }
}

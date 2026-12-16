import { NextRequest, NextResponse } from 'next/server'
import { errorResponse } from '@/lib/auth/lead-auth'
import { requireCaptacionAccess, isCaptacionAccessError } from '@/lib/services/captacion-auth'
import { captacionUpdateSchema } from '@/lib/validations/captacion'
import * as dal from '@/lib/dal/captaciones'
import { deleteDocumentoCaptacion, getDocumentosByCaptacion } from '@/lib/dal/captacion-documentos'
import { enviarCaptacionAWhaapy } from '@/lib/services/captacion-whaapy'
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
  const { asesor_id, estatus, etapa, ...resto } = parsed.data

  if (asesor_id !== undefined && !access.auth.isAdmin) {
    return NextResponse.json({ error: 'Solo Dirección o Gerencia pueden reasignar captaciones' }, { status: 403 })
  }

  const patch: Partial<Captacion> = { ...resto }
  if (asesor_id !== undefined) patch.asesor_id = asesor_id
  if (etapa !== undefined && etapa !== access.captacion.etapa) {
    patch.etapa = etapa
    patch.etapa_cambiada_at = new Date().toISOString()
  }
  if (estatus !== undefined) {
    patch.estatus = estatus
    if (estatus === CAPTACION_ESTATUS.PUBLICADA && !access.captacion.publicada_at) patch.publicada_at = new Date().toISOString()
    if (estatus !== CAPTACION_ESTATUS.PUBLICADA) patch.publicada_at = null
  }

  try {
    if (Object.keys(patch).length > 0) await dal.updateCaptacion(id, patch)
    // Captación del CRM que acaba de recibir teléfono: se crea en Whaapy (tag + etapa "Captación").
    let aviso: string | undefined
    if (patch.telefono && patch.telefono !== access.captacion.telefono && !access.captacion.whaapy_contact_id) {
      const actual = await dal.getCaptacionById(id)
      if (actual) aviso = (await enviarCaptacionAWhaapy(actual)).aviso
    }
    return NextResponse.json({ data: await dal.getCaptacionById(id), ...(aviso ? { aviso } : {}) })
  } catch (err) {
    return errorResponse(err)
  }
}

/**
 * Solo Director/Gerencia. Borra también los documentos en Storage.
 * ?si_vacia=1: cualquiera con acceso descarta un borrador de "Nueva captación" que nunca se tocó
 * (sin cambios ni documentos); si ya tiene algo, no se borra y responde { borrada: false }.
 */
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireCaptacionAccess(id)
  if (isCaptacionAccessError(access)) return access

  if (req.nextUrl.searchParams.get('si_vacia') === '1') {
    try {
      const c = access.captacion
      const intacta = Date.parse(c.updated_at) === Date.parse(c.created_at) && !c.whaapy_contact_id
      if (!intacta || (await getDocumentosByCaptacion(id)).length > 0) return NextResponse.json({ ok: true, borrada: false })
      await dal.deleteCaptacion(id)
      return NextResponse.json({ ok: true, borrada: true })
    } catch (err) {
      return errorResponse(err)
    }
  }

  if (!access.auth.isAdmin) return NextResponse.json({ error: 'Solo Dirección o Gerencia pueden borrar captaciones' }, { status: 403 })

  try {
    for (const d of await getDocumentosByCaptacion(id)) await deleteDocumentoCaptacion(d)
    await dal.deleteCaptacion(id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return errorResponse(err)
  }
}

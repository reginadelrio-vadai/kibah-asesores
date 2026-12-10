import { NextRequest, NextResponse } from 'next/server'
import { requireLeadAccess, isLeadAccessError, errorResponse } from '@/lib/auth/lead-auth'
import { deleteDocumento, getDocumento, getDownloadUrl } from '@/lib/dal/lead-documentos'

type Ctx = { params: Promise<{ id: string; docId: string }> }

/** Descarga: redirige a un link firmado que vence en unos minutos. */
export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id, docId } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access

  try {
    const doc = await getDocumento(docId, id)
    if (!doc) return NextResponse.json({ error: 'Documento no encontrado' }, { status: 404 })
    return NextResponse.redirect(await getDownloadUrl(doc.storage_path, doc.nombre))
  } catch (err) {
    return errorResponse(err)
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id, docId } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access

  try {
    const doc = await getDocumento(docId, id)
    if (!doc) return NextResponse.json({ error: 'Documento no encontrado' }, { status: 404 })
    if (!access.auth.isAdmin && doc.subido_por !== access.auth.userId) {
      return NextResponse.json({ error: 'Solo quien lo subió o Dirección pueden borrarlo' }, { status: 403 })
    }
    await deleteDocumento(doc)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return errorResponse(err)
  }
}

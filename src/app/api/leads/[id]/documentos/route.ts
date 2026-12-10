import { NextRequest, NextResponse } from 'next/server'
import { requireLeadAccess, isLeadAccessError, errorResponse } from '@/lib/auth/lead-auth'
import { documentoCreateSchema } from '@/lib/validations/leads'
import { createDocumento, existeEnStorage, getDocumentosByLead } from '@/lib/dal/lead-documentos'
import { touchLead } from '@/lib/dal/leads'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access
  try {
    return NextResponse.json({ data: await getDocumentosByLead(id) })
  } catch (err) {
    return errorResponse(err)
  }
}

/** Paso 2 de la subida: registra en el expediente el archivo que ya está en Storage. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access

  const parsed = documentoCreateSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Documento inválido' }, { status: 400 })
  const d = parsed.data
  if (!d.storage_path.startsWith(`${id}/`)) return NextResponse.json({ error: 'Ruta inválida' }, { status: 400 })

  try {
    if (!(await existeEnStorage(d.storage_path))) {
      return NextResponse.json({ error: 'El archivo no llegó a Storage. Intenta subirlo de nuevo.' }, { status: 400 })
    }
    const doc = await createDocumento({
      lead_id: id,
      categoria: d.categoria,
      nombre: d.nombre,
      storage_path: d.storage_path,
      mime_type: d.mime_type ?? null,
      size_bytes: d.size_bytes,
      metadata: d.metadata ?? {},
      subido_por: access.auth.userId,
    })
    await touchLead(id)
    return NextResponse.json({ data: doc }, { status: 201 })
  } catch (err) {
    return errorResponse(err)
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { errorResponse } from '@/lib/auth/lead-auth'
import { requireCaptacionAccess, isCaptacionAccessError } from '@/lib/services/captacion-auth'
import { captacionDocumentoSchema } from '@/lib/validations/captacion'
import { carpetaCaptacion, createDocumentoCaptacion, existeEnStorage } from '@/lib/dal/captacion-documentos'

type Ctx = { params: Promise<{ id: string }> }

/** Paso 2 de la subida: registra el archivo que ya está en Storage. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireCaptacionAccess(id)
  if (isCaptacionAccessError(access)) return access

  const parsed = captacionDocumentoSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Documento inválido' }, { status: 400 })
  const d = parsed.data
  if (!d.storage_path.startsWith(carpetaCaptacion(id))) return NextResponse.json({ error: 'Ruta inválida' }, { status: 400 })

  try {
    if (!(await existeEnStorage(d.storage_path))) {
      return NextResponse.json({ error: 'El archivo no llegó a Storage. Intenta subirlo de nuevo.' }, { status: 400 })
    }
    const doc = await createDocumentoCaptacion({
      captacion_id: id,
      categoria: d.categoria,
      nombre: d.nombre,
      storage_path: d.storage_path,
      mime_type: d.mime_type ?? null,
      size_bytes: d.size_bytes,
      subido_por: access.auth.userId,
    })
    return NextResponse.json({ data: doc }, { status: 201 })
  } catch (err) {
    return errorResponse(err)
  }
}

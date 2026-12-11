import { randomUUID } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { errorResponse } from '@/lib/auth/lead-auth'
import { requireCaptacionAccess, isCaptacionAccessError } from '@/lib/services/captacion-auth'
import { captacionUploadSchema } from '@/lib/validations/captacion'
import { carpetaCaptacion, createUploadUrl } from '@/lib/dal/captacion-documentos'

type Ctx = { params: Promise<{ id: string }> }

function nombreSeguro(nombre: string): string {
  const limpio = nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '_')
  return limpio.slice(-120) || 'archivo'
}

/** Paso 1 de la subida: URL firmada para subir directo a Storage (captaciones/<id>/...). */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireCaptacionAccess(id)
  if (isCaptacionAccessError(access)) return access

  const parsed = captacionUploadSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Archivo inválido' }, { status: 400 })

  try {
    const path = `${carpetaCaptacion(id)}${randomUUID()}-${nombreSeguro(parsed.data.nombre)}`
    return NextResponse.json({ data: await createUploadUrl(path) })
  } catch (err) {
    return errorResponse(err)
  }
}

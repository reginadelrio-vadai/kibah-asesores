import { randomUUID } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { requireLeadAccess, isLeadAccessError, errorResponse } from '@/lib/auth/lead-auth'
import { uploadUrlSchema } from '@/lib/validations/leads'
import { createUploadUrl } from '@/lib/dal/lead-documentos'

type Ctx = { params: Promise<{ id: string }> }

function nombreSeguro(nombre: string): string {
  const limpio = nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '_')
  return limpio.slice(-120) || 'archivo'
}

/** Paso 1 de la subida: URL firmada para subir el archivo directo a Storage. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access

  const parsed = uploadUrlSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Archivo inválido' }, { status: 400 })

  try {
    const path = `${id}/${randomUUID()}-${nombreSeguro(parsed.data.nombre)}`
    return NextResponse.json({ data: await createUploadUrl(path) })
  } catch (err) {
    return errorResponse(err)
  }
}

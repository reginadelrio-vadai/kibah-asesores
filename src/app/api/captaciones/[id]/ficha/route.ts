import { NextRequest, NextResponse } from 'next/server'
import { errorResponse } from '@/lib/auth/lead-auth'
import { requireCaptacionAccess, isCaptacionAccessError } from '@/lib/services/captacion-auth'
import { getPropiedadFicha } from '@/lib/dal/captacion-documentos'

type Ctx = { params: Promise<{ id: string }> }

/** Datos de la propiedad ligada (ficha comercial). */
export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireCaptacionAccess(id)
  if (isCaptacionAccessError(access)) return access
  const idPropiedad = access.captacion.id_propiedad
  if (!idPropiedad) return NextResponse.json({ data: null })
  try {
    return NextResponse.json({ data: await getPropiedadFicha(idPropiedad) })
  } catch (err) {
    return errorResponse(err)
  }
}

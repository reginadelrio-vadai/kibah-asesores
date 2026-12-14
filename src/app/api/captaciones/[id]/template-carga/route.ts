import { NextRequest, NextResponse } from 'next/server'
import { errorResponse } from '@/lib/auth/lead-auth'
import { requireCaptacionAccess, isCaptacionAccessError } from '@/lib/services/captacion-auth'
import { generarTemplateCarga } from '@/lib/services/template-carga'

type Ctx = { params: Promise<{ id: string }> }

/** Template de carga de propiedades (corretaje/8) con los datos de la captación. */
export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireCaptacionAccess(id)
  if (isCaptacionAccessError(access)) return access
  try {
    const xlsx = await generarTemplateCarga(access.captacion)
    return new NextResponse(new Uint8Array(xlsx), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="Carga-propiedad-folio-${access.captacion.folio}.xlsx"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    return errorResponse(err)
  }
}

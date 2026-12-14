import { NextRequest, NextResponse } from 'next/server'
import { errorResponse } from '@/lib/auth/lead-auth'
import { requireCaptacionAccess, isCaptacionAccessError } from '@/lib/services/captacion-auth'
import { generarContrato, nombreArchivoContrato } from '@/lib/services/contrato-corretaje'
import { CAPTACION_OPERACIONES } from '@/lib/utils/constants'
import { CAPTACION_CONTRATO_TIPOS, type CaptacionContratoTipo } from '@/lib/utils/constants-captacion'

type Ctx = { params: Promise<{ id: string }> }

const TIPOS = Object.values(CAPTACION_CONTRATO_TIPOS) as string[]

/** Contrato de corretaje (venta) en Word, llenado con los datos de la captación. ?tipo=exclusiva|no_exclusiva */
export async function GET(req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireCaptacionAccess(id)
  if (isCaptacionAccessError(access)) return access

  const tipo = req.nextUrl.searchParams.get('tipo') ?? CAPTACION_CONTRATO_TIPOS.EXCLUSIVA
  if (!TIPOS.includes(tipo)) return NextResponse.json({ error: 'Tipo de contrato inválido' }, { status: 400 })

  const c = access.captacion
  if (c.operacion === CAPTACION_OPERACIONES[1]) return NextResponse.json({ error: 'Para renta todavía no hay plantilla de contrato' }, { status: 400 })

  try {
    const docx = await generarContrato(c, tipo as CaptacionContratoTipo)
    return new NextResponse(new Uint8Array(docx), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${nombreArchivoContrato(c, tipo as CaptacionContratoTipo)}"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    return errorResponse(err)
  }
}

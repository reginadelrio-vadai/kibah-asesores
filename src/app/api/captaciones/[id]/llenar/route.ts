import { NextRequest, NextResponse } from 'next/server'
import { errorResponse } from '@/lib/auth/lead-auth'
import { requireCaptacionAccess, isCaptacionAccessError } from '@/lib/services/captacion-auth'
import { llenarDesdeChat, LlenarError } from '@/lib/services/captacion-llenar'

type Ctx = { params: Promise<{ id: string }> }

/** "Llenar desde chat": la IA lee el WhatsApp y propone valores. No guarda nada. */
export async function POST(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireCaptacionAccess(id)
  if (isCaptacionAccessError(access)) return access
  try {
    return NextResponse.json({ data: await llenarDesdeChat(access.captacion) })
  } catch (err) {
    if (err instanceof LlenarError) return NextResponse.json({ error: err.message }, { status: err.status })
    console.error('Llenar desde chat:', err instanceof Error ? err.message : err)
    return errorResponse(err, 'No se pudo leer el chat')
  }
}

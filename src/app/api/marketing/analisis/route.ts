import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { marketingQuerySchema } from '@/lib/validations/marketing'
import { getResumenMarketing } from '@/lib/services/marketing-service'
import { analizarMarketing, AnalisisError } from '@/lib/services/marketing-analisis-service'

/** Análisis con Claude del periodo. Los datos se recalculan en el servidor (no se confía en el cliente). */
export async function POST(request: NextRequest) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth

  const parsed = marketingQuerySchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: 'Periodo inválido' }, { status: 400 })

  try {
    const resumen = await getResumenMarketing(parsed.data.periodo)
    return NextResponse.json({ data: await analizarMarketing(resumen) })
  } catch (err) {
    if (err instanceof AnalisisError) return NextResponse.json({ error: err.message }, { status: err.status })
    return errorResponse(err)
  }
}

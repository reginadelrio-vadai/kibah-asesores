import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { mesSchema } from '@/lib/validations/finanzas'
import { getCalendario } from '@/lib/services/finanzas-service'

/** Cobros y pagos esperados de un mes (?mes=YYYY-MM). */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth
  const parsed = mesSchema.safeParse(request.nextUrl.searchParams.get('mes'))
  if (!parsed.success) return NextResponse.json({ error: 'Mes inválido' }, { status: 400 })
  try {
    return NextResponse.json({ data: await getCalendario(parsed.data) })
  } catch (err) {
    return errorResponse(err)
  }
}

import { NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { getResumen } from '@/lib/services/finanzas-service'

/** KPIs de comisiones: por cobrar, cobrado en el mes, reparto por pagar. */
export async function GET() {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth
  try {
    return NextResponse.json({ data: await getResumen() })
  } catch (err) {
    return errorResponse(err)
  }
}

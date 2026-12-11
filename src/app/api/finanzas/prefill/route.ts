import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { valoresPorDesarrolloId } from '@/lib/services/operacion-service'

/** Porcentajes, socios, esquema y fecha de entrega del desarrollo (?desarrollo=<id>) para una operación nueva. */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth
  const id = Number(request.nextUrl.searchParams.get('desarrollo'))
  try {
    return NextResponse.json({ data: await valoresPorDesarrolloId(Number.isInteger(id) && id > 0 ? id : null) })
  } catch (err) {
    return errorResponse(err)
  }
}

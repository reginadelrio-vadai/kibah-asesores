import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { buscarLeads } from '@/lib/dal/operaciones'

/** Busca leads por nombre o teléfono para ligarlos a una operación manual. */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth
  const q = (request.nextUrl.searchParams.get('q') ?? '').slice(0, 80)
  try {
    return NextResponse.json({ data: await buscarLeads(q) })
  } catch (err) {
    return errorResponse(err)
  }
}

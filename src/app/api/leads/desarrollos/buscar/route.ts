import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { buscarDesarrollos } from '@/lib/dal/lead-desarrollos'

/** Busca desarrollos (padres) por nombre, colonia o alcaldía para ligarlos a un lead. */
export async function GET(request: NextRequest) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth
  const q = (request.nextUrl.searchParams.get('q') ?? '').slice(0, 80)
  try {
    return NextResponse.json({ data: await buscarDesarrollos(q) })
  } catch (err) {
    return errorResponse(err)
  }
}

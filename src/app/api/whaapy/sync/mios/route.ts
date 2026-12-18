import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { sincronizarMisContactos } from '@/lib/services/whaapy-sync-asesor'

export const maxDuration = 60

/** Cualquier usuario: sincroniza solo sus contactos asignados en Whaapy. Body opcional { cursor }. */
export async function POST(request: NextRequest) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth
  const body = (await request.json().catch(() => ({}))) as { cursor?: unknown }
  const cursor = typeof body.cursor === 'string' ? body.cursor : null
  try {
    return NextResponse.json({ data: await sincronizarMisContactos(auth.userId, cursor) })
  } catch (err) {
    return errorResponse(err)
  }
}

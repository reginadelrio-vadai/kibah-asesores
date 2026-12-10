import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { sincronizarContactos } from '@/lib/services/whaapy-sync-service'

export const maxDuration = 60

/** Director/Gerencia: trae etapas y contactos del embudo de Whaapy. Body opcional { cursor }. */
export async function POST(request: NextRequest) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth
  const body = (await request.json().catch(() => ({}))) as { cursor?: unknown }
  const cursor = typeof body.cursor === 'string' ? body.cursor : null
  try {
    return NextResponse.json({ data: await sincronizarContactos(cursor) })
  } catch (err) {
    return errorResponse(err)
  }
}

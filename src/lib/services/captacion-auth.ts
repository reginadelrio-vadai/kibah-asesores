import { NextResponse } from 'next/server'
import { requireAuth, isAuthError, type AuthOk } from '@/lib/auth/permissions'
import { getCaptacionById } from '@/lib/dal/captaciones'
import type { CaptacionListItem } from '@/types/captacion'

export interface CaptacionAccess {
  auth: AuthOk
  captacion: CaptacionListItem
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Sesión + captación visible: Director/Gerencia ven todas; un asesor solo las suyas. */
export async function requireCaptacionAccess(id: string): Promise<CaptacionAccess | NextResponse> {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth
  if (!UUID_RE.test(id)) return NextResponse.json({ error: 'Captación no encontrada' }, { status: 404 })

  const captacion = await getCaptacionById(id)
  if (!captacion) return NextResponse.json({ error: 'Captación no encontrada' }, { status: 404 })
  if (!auth.isAdmin && captacion.asesor_id !== auth.userId) {
    return NextResponse.json({ error: 'Esta captación no está asignada a ti' }, { status: 403 })
  }
  return { auth, captacion }
}

export function isCaptacionAccessError(r: CaptacionAccess | NextResponse): r is NextResponse {
  return r instanceof NextResponse
}

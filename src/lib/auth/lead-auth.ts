import { NextResponse } from 'next/server'
import { requireAuth, isAuthError, type AuthOk } from '@/lib/auth/permissions'
import { getLeadById } from '@/lib/dal/leads'
import type { LeadListItem } from '@/types/leads'

export interface LeadAccess {
  auth: AuthOk
  lead: LeadListItem
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Sesión + lead visible para el usuario: Director/Gerencia ven todos;
 * un asesor solo los que tiene asignados.
 */
export async function requireLeadAccess(leadId: string): Promise<LeadAccess | NextResponse> {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth
  if (!UUID_RE.test(leadId)) return NextResponse.json({ error: 'Lead no encontrado' }, { status: 404 })

  const lead = await getLeadById(leadId)
  if (!lead) return NextResponse.json({ error: 'Lead no encontrado' }, { status: 404 })
  if (!auth.isAdmin && lead.asesor_id !== auth.userId) {
    return NextResponse.json({ error: 'Este lead no está asignado a ti' }, { status: 403 })
  }
  return { auth, lead }
}

export function isLeadAccessError(r: LeadAccess | NextResponse): r is NextResponse {
  return r instanceof NextResponse
}

/** Respuesta 500/xxx uniforme para errores de servicios. */
export function errorResponse(err: unknown, fallback = 'Error'): NextResponse {
  const status = typeof (err as { status?: unknown })?.status === 'number' ? (err as { status: number }).status : 500
  const message = err instanceof Error ? err.message : fallback
  return NextResponse.json({ error: message }, { status })
}

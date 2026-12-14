import { NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { sincronizarAsignaciones } from '@/lib/services/whaapy-asignacion-service'

export const maxDuration = 60

/** Director/Gerencia: trae de Whaapy a qué asesor está asignada cada conversación y lo pasa a los leads. */
export async function POST() {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth
  try {
    return NextResponse.json({ data: await sincronizarAsignaciones() })
  } catch (err) {
    return errorResponse(err)
  }
}

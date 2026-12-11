import { NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { getPersonas } from '@/lib/dal/operaciones'
import { CARTA_DIRECTORES } from '@/lib/utils/constants'
import type { FinanzasCatalogos } from '@/types/finanzas'

/** Personas (asesor / captador) y directores comerciales para los formularios. */
export async function GET() {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth
  try {
    const data: FinanzasCatalogos = { personas: await getPersonas(), directores: [...CARTA_DIRECTORES] }
    return NextResponse.json({ data })
  } catch (err) {
    return errorResponse(err)
  }
}

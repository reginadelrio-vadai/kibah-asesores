import { NextResponse } from 'next/server'
import { requireAuth, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { getEtapas } from '@/lib/dal/lead-etapas'
import { getAllAsesores } from '@/lib/dal/users'
import { whaapyConfigurado } from '@/lib/whaapy/client'

/** Etapas del pipeline y, para Director/Gerencia, la lista de asesores activos. */
export async function GET() {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth

  try {
    const [etapas, asesores] = await Promise.all([
      getEtapas(),
      auth.isAdmin ? getAllAsesores() : Promise.resolve([]),
    ])
    return NextResponse.json({
      etapas,
      asesores: asesores.filter((a) => a.is_active).map((a) => ({ id: a.id, nombre: a.full_name })),
      isAdmin: auth.isAdmin,
      userId: auth.userId,
      whaapy: whaapyConfigurado(),
    })
  } catch (err) {
    return errorResponse(err)
  }
}

import { NextResponse } from 'next/server'
import { requireAuth, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { getEtapas } from '@/lib/dal/lead-etapas'
import { getUsuariosAsignables } from '@/lib/dal/perfiles'
import { whaapyConfigurado } from '@/lib/whaapy/client'

/** Etapas del pipeline y, para Director/Gerencia, la lista de usuarios activos (directores incluidos: también tienen leads). */
export async function GET() {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth

  try {
    const [etapas, asesores] = await Promise.all([
      getEtapas(),
      auth.isAdmin ? getUsuariosAsignables() : Promise.resolve([]),
    ])
    return NextResponse.json({
      etapas,
      asesores: asesores.map((a) => ({ id: a.id, nombre: a.full_name ?? 'Sin nombre' })),
      isAdmin: auth.isAdmin,
      userId: auth.userId,
      whaapy: whaapyConfigurado(),
    })
  } catch (err) {
    return errorResponse(err)
  }
}

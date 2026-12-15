import { NextResponse } from 'next/server'
import { requireAuth, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { whaapyConfigurado } from '@/lib/whaapy/client'
import { sincronizarRecientes } from '@/lib/services/whaapy-sync-service'

export const maxDuration = 60

/** Sincronización automática de Leads: los contactos modificados más recientemente en Whaapy. */
export async function POST() {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth
  if (!whaapyConfigurado()) return NextResponse.json({ data: { creados: 0, actualizados: 0, ligados: 0, notas: 0, omitido: true } })
  try {
    return NextResponse.json({ data: await sincronizarRecientes() })
  } catch (err) {
    return errorResponse(err)
  }
}

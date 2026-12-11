import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { countCompletadasDesde, getTareasPendientes } from '@/lib/dal/lead-tareas'
import { getSugerencias } from '@/lib/services/sugerencias-service'
import { getMiDiaFinanzas } from '@/lib/dal/mi-dia-finanzas'
import { inicioDia } from '@/lib/utils/fechas'
import { MI_DIA_DIAS_PROXIMOS } from '@/lib/utils/constants'

const UUID_RE = /^[0-9a-f-]{36}$/i

/**
 * Mi Día: tareas vencidas, de hoy y de los próximos 7 días, más sugerencias.
 * Asesor: solo lo suyo. Director/Gerencia: ?asesor=<id> o "todos" (sin parámetro).
 */
export async function GET(request: NextRequest) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth

  const pedido = request.nextUrl.searchParams.get('asesor')
  let asesorId: string | null = auth.userId
  if (auth.isAdmin) asesorId = pedido && UUID_RE.test(pedido) ? pedido : pedido === 'yo' ? auth.userId : null

  const hoy = inicioDia(0)
  const manana = inicioDia(1)
  const finProximos = inicioDia(MI_DIA_DIAS_PROXIMOS + 1)

  try {
    const [vencidas, deHoy, proximas, completadasHoy, sugerencias, finanzas] = await Promise.all([
      getTareasPendientes(asesorId, null, new Date()),
      getTareasPendientes(asesorId, new Date(), manana),
      getTareasPendientes(asesorId, manana, finProximos),
      countCompletadasDesde(asesorId, hoy),
      getSugerencias(asesorId),
      // Si las tablas de sql/013 aún no existen, Mi Día sigue funcionando sin este bloque.
      getMiDiaFinanzas(asesorId).catch((e: unknown) => {
        console.error('Mi Día finanzas:', e instanceof Error ? e.message : e)
        return null
      }),
    ])
    return NextResponse.json({ vencidas, hoy: deHoy, proximas, completadasHoy, sugerencias, finanzas })
  } catch (err) {
    return errorResponse(err)
  }
}

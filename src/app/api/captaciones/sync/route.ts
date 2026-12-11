import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { whaapyConfigurado } from '@/lib/whaapy/client'
import { sincronizarCaptaciones } from '@/lib/services/captacion-sync'

const bodySchema = z.object({ cursor: z.string().trim().max(500).nullable().optional() })

/** Director/Gerencia: trae de Whaapy los contactos con el tag de captación. */
export async function POST(request: NextRequest) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth
  if (!whaapyConfigurado()) return NextResponse.json({ error: 'Falta configurar WHAAPY_API_KEY en el servidor.' }, { status: 503 })

  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: 'Cursor inválido' }, { status: 400 })
  try {
    return NextResponse.json({ data: await sincronizarCaptaciones(parsed.data.cursor ?? null) })
  } catch (err) {
    return errorResponse(err)
  }
}

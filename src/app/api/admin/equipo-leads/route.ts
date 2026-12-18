import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { getEquipoLeads, setEnLeads } from '@/lib/dal/perfiles'
import { equipoLeadsSchema } from '@/lib/validations/leads'

/** Usuarios activos y si están en el equipo de leads. Solo Dirección/Gerencia. */
export async function GET() {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth
  try {
    return NextResponse.json({ data: await getEquipoLeads() })
  } catch (err) {
    return errorResponse(err)
  }
}

/** Mete o saca a una persona del equipo de leads. */
export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth
  const parsed = equipoLeadsSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: 'Datos inválidos', details: parsed.error.issues }, { status: 400 })
  try {
    await setEnLeads(parsed.data.id, parsed.data.en_leads)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return errorResponse(err)
  }
}

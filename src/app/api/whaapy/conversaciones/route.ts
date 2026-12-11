import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { getLeadsByUltimos10 } from '@/lib/dal/leads'
import { whaapyConfigurado } from '@/lib/whaapy/client'
import { listConversaciones } from '@/lib/whaapy/leads-extra'

const ultimos10 = (tel: string | null) => (tel ?? '').replace(/\D/g, '').slice(-10)

/**
 * Bandeja de conversaciones activas de Whaapy ligadas a su lead (por teléfono).
 * Director/Gerencia ven todas; un asesor solo las de sus leads.
 */
export async function GET(request: NextRequest) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth
  if (!whaapyConfigurado()) return NextResponse.json({ configurado: false, data: [] })

  const q = request.nextUrl.searchParams.get('q')?.trim().slice(0, 100) || null
  try {
    const convs = await listConversaciones(q)
    const leads = await getLeadsByUltimos10(convs.map((c) => ultimos10(c.telefono)))
    const porTel = new Map(leads.map((l) => [ultimos10(l.telefono), l]))
    const data = convs
      .map((c) => {
        const lead = porTel.get(ultimos10(c.telefono)) ?? null
        return { ...c, lead: lead ? { id: lead.id, nombre: lead.nombre, asesor_id: lead.asesor_id, etapa_id: lead.etapa_id } : null }
      })
      .filter((c) => auth.isAdmin || c.lead?.asesor_id === auth.userId)
    return NextResponse.json({ configurado: true, data })
  } catch (err) {
    return errorResponse(err)
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { requireLeadAccess, isLeadAccessError, errorResponse } from '@/lib/auth/lead-auth'
import { whatsappSendSchema } from '@/lib/validations/leads'
import { updateLead } from '@/lib/dal/leads'
import { getConversationByPhone, getMessages, sendText, whaapyConfigurado } from '@/lib/whaapy/client'

type Ctx = { params: Promise<{ id: string }> }

/** Mensajes de la conversación de WhatsApp del lead (vía Whaapy). ?before=<id> para cargar anteriores. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access
  const { lead } = access

  if (!whaapyConfigurado()) return NextResponse.json({ configurado: false, data: [], hasMore: false })
  if (!lead.telefono) return NextResponse.json({ configurado: true, sinTelefono: true, data: [], hasMore: false })

  try {
    let conversationId = lead.whaapy_conversation_id
    if (!conversationId) {
      const conv = await getConversationByPhone(lead.telefono)
      if (!conv) return NextResponse.json({ configurado: true, data: [], hasMore: false, sinConversacion: true })
      conversationId = conv.id
      await updateLead(id, { whaapy_conversation_id: conv.id, whaapy_contact_id: lead.whaapy_contact_id ?? conv.contact?.id ?? null })
    }
    const page = await getMessages(conversationId, request.nextUrl.searchParams.get('before'))
    if (lead.no_leido) await updateLead(id, { no_leido: false })
    return NextResponse.json({ configurado: true, data: page.data, hasMore: page.meta?.hasMore ?? false, oldest: page.meta?.oldestMessageId ?? null })
  } catch (err) {
    return errorResponse(err)
  }
}

export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access
  const { lead } = access
  if (!lead.telefono) return NextResponse.json({ error: 'El lead no tiene teléfono' }, { status: 400 })

  const parsed = whatsappSendSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Mensaje inválido' }, { status: 400 })

  try {
    const sent = await sendText(lead.telefono, parsed.data.content)
    const now = new Date().toISOString()
    await updateLead(id, {
      whaapy_conversation_id: sent.conversationId ?? lead.whaapy_conversation_id,
      ultima_actividad_at: now,
      no_leido: false,
    })
    return NextResponse.json({ data: sent }, { status: 201 })
  } catch (err) {
    return errorResponse(err)
  }
}

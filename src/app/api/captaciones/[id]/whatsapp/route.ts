import { NextRequest, NextResponse } from 'next/server'
import { errorResponse } from '@/lib/auth/lead-auth'
import { requireCaptacionAccess, isCaptacionAccessError } from '@/lib/services/captacion-auth'
import { whatsappSendSchema } from '@/lib/validations/leads'
import { updateCaptacion } from '@/lib/dal/captaciones'
import { getConversationByPhone, getMessages, sendText, whaapyConfigurado } from '@/lib/whaapy/client'

type Ctx = { params: Promise<{ id: string }> }

/** Conversación de WhatsApp con el propietario (vía Whaapy). ?before=<id> para cargar anteriores. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireCaptacionAccess(id)
  if (isCaptacionAccessError(access)) return access
  const { captacion } = access

  if (!whaapyConfigurado()) return NextResponse.json({ configurado: false, data: [], hasMore: false })
  if (!captacion.telefono) return NextResponse.json({ configurado: true, sinTelefono: true, data: [], hasMore: false })

  try {
    let conversationId = captacion.whaapy_conversation_id
    if (!conversationId) {
      const conv = await getConversationByPhone(captacion.telefono)
      if (!conv) return NextResponse.json({ configurado: true, data: [], hasMore: false, sinConversacion: true })
      conversationId = conv.id
      await updateCaptacion(id, {
        whaapy_conversation_id: conv.id,
        whaapy_contact_id: captacion.whaapy_contact_id ?? conv.contact?.id ?? null,
      })
    }
    const page = await getMessages(conversationId, request.nextUrl.searchParams.get('before'))
    return NextResponse.json({ configurado: true, data: page.data, hasMore: page.hasMore, oldest: page.oldestMessageId })
  } catch (err) {
    return errorResponse(err)
  }
}

export async function POST(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireCaptacionAccess(id)
  if (isCaptacionAccessError(access)) return access
  const { captacion } = access
  if (!captacion.telefono) return NextResponse.json({ error: 'La captación no tiene teléfono' }, { status: 400 })

  const parsed = whatsappSendSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Mensaje inválido' }, { status: 400 })

  try {
    const sent = await sendText(captacion.telefono, parsed.data.content)
    if (sent.conversationId && sent.conversationId !== captacion.whaapy_conversation_id) {
      await updateCaptacion(id, { whaapy_conversation_id: sent.conversationId })
    }
    return NextResponse.json({ data: sent }, { status: 201 })
  } catch (err) {
    return errorResponse(err)
  }
}

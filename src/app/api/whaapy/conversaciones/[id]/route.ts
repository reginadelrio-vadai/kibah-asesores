import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, isAuthError, type AuthOk } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { getLeadsByUltimos10 } from '@/lib/dal/leads'
import { whatsappSendSchema } from '@/lib/validations/leads'
import { getMessages, sendText, whaapyConfigurado } from '@/lib/whaapy/client'
import { getConversacion, type ConversacionResumen } from '@/lib/whaapy/leads-extra'

type Ctx = { params: Promise<{ id: string }> }

const ultimos10 = (tel: string | null) => (tel ?? '').replace(/\D/g, '').slice(-10)

/** La conversación, si el usuario puede verla: Dirección/Gerencia todas; un asesor solo las de sus leads. */
async function conversacionPermitida(auth: AuthOk, id: string): Promise<ConversacionResumen | NextResponse> {
  const conv = await getConversacion(id)
  if (!conv) return NextResponse.json({ error: 'Conversación no encontrada' }, { status: 404 })
  if (auth.isAdmin) return conv
  const leads = await getLeadsByUltimos10([ultimos10(conv.telefono)])
  if (!leads.some((l) => l.asesor_id === auth.userId)) return NextResponse.json({ error: 'No tienes acceso a esta conversación' }, { status: 403 })
  return conv
}

/** Mensajes de una conversación de Whaapy. ?before=<id> para cargar anteriores. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth
  if (!whaapyConfigurado()) return NextResponse.json({ configurado: false, data: [], hasMore: false })
  const { id } = await params
  try {
    const conv = await conversacionPermitida(auth, id)
    if (conv instanceof NextResponse) return conv
    const page = await getMessages(conv.id, request.nextUrl.searchParams.get('before'))
    return NextResponse.json({ configurado: true, data: page.data, hasMore: page.hasMore, oldest: page.oldestMessageId })
  } catch (err) {
    return errorResponse(err)
  }
}

/** Envía un mensaje de texto al contacto de la conversación. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth
  const parsed = whatsappSendSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Mensaje inválido' }, { status: 400 })
  const { id } = await params
  try {
    const conv = await conversacionPermitida(auth, id)
    if (conv instanceof NextResponse) return conv
    if (!conv.telefono) return NextResponse.json({ error: 'La conversación no tiene teléfono' }, { status: 400 })
    const sent = await sendText(conv.telefono, parsed.data.content)
    return NextResponse.json({ data: sent }, { status: 201 })
  } catch (err) {
    return errorResponse(err)
  }
}

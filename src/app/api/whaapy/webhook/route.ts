import { createHmac, timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { procesarEvento } from '@/lib/services/whaapy-sync-service'

/**
 * Webhook de Whaapy (registrar en Whaapy con eventos message.received, contact.created,
 * contact.stage_changed, contact.updated — este último crea captaciones y su historial de tags — y
 * conversation.assigned, que pasa el agente asignado al asesor del lead). Firma: HMAC-SHA256 hex del body crudo con WHAAPY_WEBHOOK_SECRET
 * en el header X-Webhook-Signature.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.WHAAPY_WEBHOOK_SECRET
  if (!secret) return NextResponse.json({ error: 'Webhook no configurado' }, { status: 503 })

  const raw = await request.text()
  const firma = request.headers.get('x-webhook-signature') ?? ''
  const esperada = createHmac('sha256', secret).update(raw).digest('hex')
  const a = Buffer.from(firma)
  const b = Buffer.from(esperada)
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: 'Firma inválida' }, { status: 401 })
  }

  let body: { event?: unknown; data?: unknown }
  try {
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 })
  }
  if (typeof body.event !== 'string') return NextResponse.json({ ok: true, resultado: 'sin evento' })

  try {
    const resultado = await procesarEvento({ event: body.event, data: (body.data ?? {}) as Record<string, unknown> })
    return NextResponse.json({ ok: true, resultado })
  } catch (err) {
    console.error('Webhook Whaapy:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Error procesando el evento' }, { status: 500 })
  }
}

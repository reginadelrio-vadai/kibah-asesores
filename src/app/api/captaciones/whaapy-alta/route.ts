import { timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import * as dal from '@/lib/dal/captaciones'
import { enviarCaptacionAWhaapy } from '@/lib/services/captacion-whaapy'

/**
 * Database Webhook de Supabase (INSERT en kibah_crm_captaciones): la captación que llega de la web
 * se crea en Whaapy con el tag de captación y en la etapa "Captación".
 * Auth: header X-Webhook-Secret = CAPTACION_WEBHOOK_SECRET. Del cuerpo solo se usa record.id;
 * la captación se vuelve a leer de la BD.
 */
const bodySchema = z.object({ record: z.object({ id: z.string().uuid() }) })

function secretoValido(recibido: string, esperado: string): boolean {
  const a = Buffer.from(recibido)
  const b = Buffer.from(esperado)
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function POST(request: NextRequest) {
  const secret = process.env.CAPTACION_WEBHOOK_SECRET
  if (!secret) return NextResponse.json({ error: 'Webhook no configurado' }, { status: 503 })
  if (!secretoValido(request.headers.get('x-webhook-secret') ?? '', secret)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: 'Falta record.id' }, { status: 400 })

  try {
    const captacion = await dal.getCaptacionById(parsed.data.record.id)
    if (!captacion) return NextResponse.json({ ok: true, resultado: 'captación no encontrada' })
    const r = await enviarCaptacionAWhaapy(captacion)
    return NextResponse.json({ ok: true, resultado: r.enviada ? 'creada en Whaapy' : r.aviso, aviso: r.enviada ? r.aviso : undefined })
  } catch (err) {
    console.error('Webhook captación→Whaapy:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Error procesando la captación' }, { status: 500 })
  }
}

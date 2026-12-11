import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { buscarPropiedadesSchema } from '@/lib/validations/captacion'
import { buscarPropiedades } from '@/lib/dal/captacion-documentos'

/** Buscador de propiedades de base_kibah para ligar la ficha comercial. ?q= */
export async function GET(request: NextRequest) {
  const auth = await requireAuth()
  if (isAuthError(auth)) return auth
  const parsed = buscarPropiedadesSchema.safeParse({ q: request.nextUrl.searchParams.get('q') ?? '' })
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Búsqueda inválida' }, { status: 400 })
  try {
    return NextResponse.json({ data: await buscarPropiedades(parsed.data.q) })
  } catch (err) {
    return errorResponse(err)
  }
}

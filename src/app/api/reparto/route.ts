import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { repartoQuerySchema } from '@/lib/validations/finanzas'
import { getRepartoPage } from '@/lib/dal/reparto'

/** Desarrollos (padres) con su reparto de comisiones. Solo Director/Gerencia. */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth

  const parsed = repartoQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  if (!parsed.success) return NextResponse.json({ error: 'Filtros inválidos' }, { status: 400 })

  try {
    const page = await getRepartoPage(parsed.data.q, parsed.data.cursor)
    return NextResponse.json({ data: page.data, pagination: { next_cursor: page.nextCursor, has_more: !!page.nextCursor } })
  } catch (err) {
    return errorResponse(err)
  }
}

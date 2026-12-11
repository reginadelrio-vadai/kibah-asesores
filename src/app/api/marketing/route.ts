import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, isAuthError } from '@/lib/auth/permissions'
import { errorResponse } from '@/lib/auth/lead-auth'
import { marketingQuerySchema } from '@/lib/validations/marketing'
import { getResumenMarketing } from '@/lib/services/marketing-service'

/** Inversión en Meta Ads contra el embudo del CRM. Solo Director/Gerencia. */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin()
  if (isAuthError(auth)) return auth

  const parsed = marketingQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  if (!parsed.success) return NextResponse.json({ error: 'Periodo inválido' }, { status: 400 })

  try {
    return NextResponse.json({ data: await getResumenMarketing(parsed.data.periodo) })
  } catch (err) {
    return errorResponse(err)
  }
}

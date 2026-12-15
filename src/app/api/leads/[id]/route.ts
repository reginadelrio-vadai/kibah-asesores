import { NextRequest, NextResponse } from 'next/server'
import { requireLeadAccess, isLeadAccessError, errorResponse } from '@/lib/auth/lead-auth'
import { leadUpdateSchema } from '@/lib/validations/leads'
import * as leadsDal from '@/lib/dal/leads'
import { getNotasByLead } from '@/lib/dal/lead-notas'
import { getTareasByLead } from '@/lib/dal/lead-tareas'
import { getDesarrollosByLead } from '@/lib/dal/lead-desarrollos'
import { getDocumentosByLead, deleteDocumento } from '@/lib/dal/lead-documentos'
import { cambiarEtapa, LeadError, sincronizarAsesor, sincronizarValor } from '@/lib/services/lead-service'
import type { Lead } from '@/types/leads'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access

  try {
    const [notas, tareas, desarrollos, documentos] = await Promise.all([
      getNotasByLead(id),
      getTareasByLead(id),
      getDesarrollosByLead(id),
      getDocumentosByLead(id),
    ])
    return NextResponse.json({ data: { lead: access.lead, notas, tareas, desarrollos, documentos } })
  } catch (err) {
    return errorResponse(err)
  }
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access

  const parsed = leadUpdateSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: 'Revisa los campos', details: parsed.error.issues }, { status: 400 })
  const { etapa_id, asesor_id, ...resto } = parsed.data

  if (asesor_id !== undefined && !access.auth.isAdmin) {
    return NextResponse.json({ error: 'Solo Dirección o Gerencia pueden reasignar leads' }, { status: 403 })
  }

  try {
    let aviso: string | undefined
    const patch: Partial<Lead> = { ...resto }
    if (asesor_id !== undefined) patch.asesor_id = asesor_id
    // Cambiar datos del formulario cuenta como actividad (no así marcar como leído).
    if (Object.keys(resto).some((k) => k !== 'no_leido')) patch.ultima_actividad_at = new Date().toISOString()
    if (Object.keys(patch).length > 0) {
      const actualizado = await leadsDal.updateLead(id, patch)
      if (resto.valor !== undefined && resto.valor !== access.lead.valor) aviso = await sincronizarValor(actualizado)
      // Reasignación: también en Whaapy (el contacto y sus conversaciones pasan al agente del asesor).
      if (asesor_id !== undefined && asesor_id !== access.lead.asesor_id) aviso = (await sincronizarAsesor(actualizado)) ?? aviso
    }

    if (etapa_id) {
      const fresh = await leadsDal.getLeadById(id)
      if (fresh) aviso = (await cambiarEtapa(fresh, etapa_id, access.auth.userId)).aviso ?? aviso
    }
    const lead = await leadsDal.getLeadById(id)
    return NextResponse.json({ data: lead, aviso })
  } catch (err) {
    if (err instanceof LeadError) return NextResponse.json({ error: err.message }, { status: err.status })
    return errorResponse(err)
  }
}

/** Solo Director/Gerencia. Borra también los archivos del expediente. */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const access = await requireLeadAccess(id)
  if (isLeadAccessError(access)) return access
  if (!access.auth.isAdmin) return NextResponse.json({ error: 'Solo Dirección o Gerencia pueden borrar leads' }, { status: 403 })

  try {
    const docs = await getDocumentosByLead(id)
    for (const d of docs) await deleteDocumento(d)
    await leadsDal.deleteLead(id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return errorResponse(err)
  }
}

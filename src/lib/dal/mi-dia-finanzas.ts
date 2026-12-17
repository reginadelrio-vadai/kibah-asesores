import { createAdminClient } from '@/lib/supabase/admin'
import { CRM_TABLES_013, LEAD_ETAPAS_CERRADAS, OPERACION_ESTATUS } from '@/lib/utils/constants'
import { calcularReparto, normalizarSocios } from '@/lib/utils/comisiones'
import { hoyLocal } from '@/lib/utils/fechas'
import { getPipelineResumen } from '@/lib/dal/lead-pipeline'
import type { MiDiaFinanzas, Operacion } from '@/types/finanzas'

const COLS = 'asesor_id, captador_id, valor_operacion, pct_comision, pct_asesor, pct_director, pct_captacion, socios, estatus, cobrada_at'
type OpFila = Pick<Operacion, 'asesor_id' | 'captador_id' | 'valor_operacion' | 'pct_comision' | 'pct_asesor' | 'pct_director' | 'pct_captacion' | 'socios' | 'estatus' | 'cobrada_at'>

/** Lo que le toca a la persona en una operación (como asesor y/o captador). Sin persona = comisión total. */
function parte(op: OpFila, personaId: string | null): number {
  const m = calcularReparto({ ...op, socios: normalizarSocios(op.socios) })
  if (!personaId) return m.comision
  return (op.asesor_id === personaId ? m.asesor : 0) + (op.captador_id === personaId ? m.captacion : 0)
}

/**
 * Comisiones por cobrar y cobradas este mes, más el valor del pipeline abierto.
 * personaId null = todo el equipo (comisión total de Kibah).
 */
export async function getMiDiaFinanzas(personaId: string | null): Promise<MiDiaFinanzas> {
  const supabase = createAdminClient()
  let q = supabase.from(CRM_TABLES_013.OPERACIONES).select(COLS).neq('estatus', OPERACION_ESTATUS.CANCELADA)
  if (personaId) q = q.or(`asesor_id.eq.${personaId},captador_id.eq.${personaId}`)
  const [{ data, error }, pipeline] = await Promise.all([q, getPipelineResumen(personaId)])
  if (error) throw new Error(error.message)

  const ops = (data ?? []) as OpFila[]
  const inicioMes = `${hoyLocal().slice(0, 7)}-01`
  const pendientes = ops.filter((o) => o.estatus === OPERACION_ESTATUS.PENDIENTE)
  const cobradasMes = ops.filter((o) => o.estatus === OPERACION_ESTATUS.COBRADA && (o.cobrada_at ?? '') >= inicioMes)
  const cerradas: readonly string[] = LEAD_ETAPAS_CERRADAS
  const abiertas = pipeline.filter((p) => !cerradas.includes(p.etapa_id))

  return {
    porCobrar: pendientes.reduce((a, o) => a + parte(o, personaId), 0),
    operacionesPendientes: pendientes.length,
    cobradasMes: cobradasMes.reduce((a, o) => a + parte(o, personaId), 0),
    pipelineValor: abiertas.reduce((a, p) => a + p.valor, 0),
    pipelineLeads: abiertas.reduce((a, p) => a + p.leads, 0),
  }
}

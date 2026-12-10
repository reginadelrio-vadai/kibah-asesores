import { getEtapas } from '@/lib/dal/lead-etapas'
import { getLeadsParaSugerencias } from '@/lib/dal/leads'
import { diasDesde } from '@/lib/utils/fechas'
import { LEAD_ETAPA_NUEVO, MI_DIA_MAX_SUGERENCIAS, TAREA_TIPOS } from '@/lib/utils/constants'
import type { LeadEtapa, Sugerencia } from '@/types/leads'

const TIPO_DEFAULT = TAREA_TIPOS[5] // Seguimiento
const PRIORIDAD: Record<Sugerencia['motivo'], number> = { nuevo: 0, sin_tocar: 1, sin_tareas: 2 }

/**
 * Sugerencias de Mi Día para leads activos sin actividades pendientes:
 * - nuevo: lead en "Nuevo Lead" que nadie ha contactado.
 * - sin_tocar: lo movieron de etapa (o tuvo actividad) y ya pasaron los días de alerta de su etapa.
 * - sin_tareas: está en una etapa activa pero no tiene siguiente paso agendado.
 * Cada una trae la actividad sugerida de su etapa para crearla con un clic.
 */
export async function getSugerencias(asesorId: string | null): Promise<Sugerencia[]> {
  const etapas = await getEtapas()
  const conAlerta = etapas.filter((e) => e.alerta_dias !== null)
  const byId = new Map<string, LeadEtapa>(etapas.map((e) => [e.id, e]))

  const leads = await getLeadsParaSugerencias(asesorId, conAlerta.map((e) => e.id), MI_DIA_MAX_SUGERENCIAS * 3)

  const sugerencias: Sugerencia[] = leads.map((l) => {
    const etapa = byId.get(l.etapa_id)
    const alerta = etapa?.alerta_dias ?? 0
    const dias = diasDesde(l.ultima_actividad_at)
    const diasEtapa = diasDesde(l.etapa_cambiada_at)
    const titulo = etapa?.sugerencia ?? `Dar seguimiento a ${l.nombre}`
    const tipo = etapa?.sugerencia_tipo ?? TIPO_DEFAULT
    const nombreEtapa = etapa?.nombre ?? l.etapa_id

    let motivo: Sugerencia['motivo'] = 'sin_tareas'
    let mensaje = `Está en ${nombreEtapa} y no tiene ninguna actividad agendada.`
    if (l.etapa_id === LEAD_ETAPA_NUEVO && dias >= 0 && diasEtapa === dias) {
      motivo = 'nuevo'
      mensaje = dias === 0 ? 'Lead nuevo de hoy: todavía no tiene contacto registrado.' : `Lead nuevo desde hace ${dias} días sin contacto registrado.`
    } else if (dias >= alerta) {
      motivo = 'sin_tocar'
      mensaje = diasEtapa === dias
        ? `Lo pasaron a ${nombreEtapa} hace ${dias} días y no se ha tocado desde entonces.`
        : `${dias} días sin actividad en ${nombreEtapa}.`
    }

    return {
      lead_id: l.id,
      lead_nombre: l.nombre,
      etapa_id: l.etapa_id,
      etapa_nombre: nombreEtapa,
      motivo,
      dias_sin_actividad: dias,
      mensaje,
      titulo_sugerido: titulo,
      tipo_sugerido: tipo,
    }
  })

  return sugerencias
    .sort((a, b) => PRIORIDAD[a.motivo] - PRIORIDAD[b.motivo] || b.dias_sin_actividad - a.dias_sin_actividad)
    .slice(0, MI_DIA_MAX_SUGERENCIAS)
}

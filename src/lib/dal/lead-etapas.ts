import { createAdminClient } from '@/lib/supabase/admin'
import { CRM_TABLES } from '@/lib/utils/constants'
import type { LeadEtapa } from '@/types/leads'

const TABLE = CRM_TABLES.ETAPAS

export async function getEtapas(): Promise<LeadEtapa[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('activa', true)
    .order('orden', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []) as LeadEtapa[]
}

export async function getEtapaByWhaapyId(whaapyStageId: string): Promise<LeadEtapa | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('*').eq('whaapy_stage_id', whaapyStageId).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as LeadEtapa | null) ?? null
}

const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()

function slug(s: string): string {
  return normalizar(s).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'etapa'
}

interface StageInput { id: string; name: string; position: number; color: string | null }

/**
 * Deja las etapas iguales a las del embudo de Whaapy: liga por whaapy_stage_id o por nombre,
 * actualiza nombre/color y crea las que falten. El orden visual es del CRM (sql/020): solo se toma
 * de Whaapy al crear una etapa nueva. Las etapas locales que ya no existen
 * en Whaapy no se borran (pueden tener leads); solo se marcan inactivas si estaban ligadas.
 */
export async function syncEtapasDesdeWhaapy(stages: StageInput[]): Promise<{ creadas: number; actualizadas: number }> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('*')
  if (error) throw new Error(error.message)
  const locales = (data ?? []) as LeadEtapa[]

  let creadas = 0
  let actualizadas = 0
  const ligadas = new Set<string>()

  for (const s of stages) {
    const match =
      locales.find((e) => e.whaapy_stage_id === s.id) ??
      locales.find((e) => !e.whaapy_stage_id && normalizar(e.nombre) === normalizar(s.name))

    const cambios = {
      nombre: s.name,
      whaapy_stage_id: s.id,
      activa: true,
      updated_at: new Date().toISOString(),
      ...(s.color ? { color: s.color } : {}),
    }

    if (match) {
      const { error: upErr } = await supabase.from(TABLE).update(cambios).eq('id', match.id)
      if (upErr) throw new Error(upErr.message)
      ligadas.add(match.id)
      actualizadas++
    } else {
      let id = slug(s.name)
      if (locales.some((e) => e.id === id)) id = `${id}_${s.id.slice(0, 6)}`
      const { error: insErr } = await supabase.from(TABLE).insert({ id, ...cambios, orden: s.position })
      if (insErr) throw new Error(insErr.message)
      ligadas.add(id)
      creadas++
    }
  }

  const huerfanas = locales.filter((e) => e.whaapy_stage_id && !ligadas.has(e.id)).map((e) => e.id)
  if (huerfanas.length > 0) {
    await supabase.from(TABLE).update({ activa: false }).in('id', huerfanas)
  }
  return { creadas, actualizadas }
}

import { createAdminClient } from '@/lib/supabase/admin'
import type { MiembroEquipo } from '@/types/leads'

export interface PerfilBasico {
  id: string
  email: string | null
  full_name: string | null
  /** Está en el equipo de leads (Admin → Equipo de leads). */
  en_leads: boolean
}

/** Usuarios del CRM (id, correo y nombre), para cruzarlos con sistemas externos. */
export async function getPerfilesBasicos(): Promise<PerfilBasico[]> {
  const { data, error } = await createAdminClient().from('profiles').select('id, email, full_name, en_leads')
  if (error) throw new Error(error.message)
  return (data ?? []) as PerfilBasico[]
}

/** Nombre de un usuario (para firmar las notas que se mandan a Whaapy). */
export async function getNombrePerfil(id: string): Promise<string | null> {
  const { data, error } = await createAdminClient().from('profiles').select('full_name').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as { full_name: string | null } | null)?.full_name ?? null
}


/** Usuarios activos con su marca de "equipo de leads" (para el panel de Dirección). */
export async function getEquipoLeads(): Promise<MiembroEquipo[]> {
  const { data, error } = await createAdminClient()
    .from('profiles')
    .select('id, full_name, email, role, en_leads')
    .eq('is_active', true)
    .order('full_name')
  if (error) throw new Error(error.message)
  return (data ?? []) as MiembroEquipo[]
}

/** Usuarios activos que están en el equipo de leads: los que salen en las listas de asesores. */
export async function getUsuariosAsignables(): Promise<{ id: string; full_name: string | null }[]> {
  const { data, error } = await createAdminClient()
    .from('profiles')
    .select('id, full_name')
    .eq('is_active', true)
    .eq('en_leads', true)
    .order('full_name')
  if (error) throw new Error(error.message)
  return (data ?? []) as { id: string; full_name: string | null }[]
}

/** Mete o saca a un usuario del equipo de leads. */
export async function setEnLeads(id: string, enLeads: boolean): Promise<void> {
  const { error } = await createAdminClient().from('profiles').update({ en_leads: enLeads }).eq('id', id)
  if (error) throw new Error(error.message)
}

import { createAdminClient } from '@/lib/supabase/admin'

export interface PerfilBasico {
  id: string
  email: string | null
  full_name: string | null
}

/** Usuarios del CRM (id, correo y nombre), para cruzarlos con sistemas externos. */
export async function getPerfilesBasicos(): Promise<PerfilBasico[]> {
  const { data, error } = await createAdminClient().from('profiles').select('id, email, full_name')
  if (error) throw new Error(error.message)
  return (data ?? []) as PerfilBasico[]
}

/** Nombre de un usuario (para firmar las notas que se mandan a Whaapy). */
export async function getNombrePerfil(id: string): Promise<string | null> {
  const { data, error } = await createAdminClient().from('profiles').select('full_name').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as { full_name: string | null } | null)?.full_name ?? null
}

/** Usuarios activos a los que se les puede asignar un lead, Dirección y Gerencia incluidas. */
export async function getUsuariosAsignables(): Promise<{ id: string; full_name: string | null }[]> {
  const { data, error } = await createAdminClient()
    .from('profiles')
    .select('id, full_name')
    .eq('is_active', true)
    .order('full_name')
  if (error) throw new Error(error.message)
  return (data ?? []) as { id: string; full_name: string | null }[]
}

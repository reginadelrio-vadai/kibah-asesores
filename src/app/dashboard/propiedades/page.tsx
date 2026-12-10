import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/dal/users'
import { PropiedadesView } from './propiedades-view'
import type { UserRole } from '@/types'
import { USER_ROLES } from '@/lib/utils/constants'

export default async function PropiedadesPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let role: UserRole = USER_ROLES.ASESOR
  if (user) {
    const profile = await getProfile(user.id)
    if (profile) role = profile.role
  }

  return <PropiedadesView role={role} />
}

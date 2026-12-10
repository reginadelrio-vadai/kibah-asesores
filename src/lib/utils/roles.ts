import { FULL_ACCESS_ROLES } from './constants'

/**
 * Director y Gerencia tienen acceso total: ven y hacen todo, sin depender
 * de los checkboxes de permisos. Sin imports de servidor: sirve en
 * middleware, API routes y Client Components.
 */
export function hasFullAccess(role: string | null | undefined): boolean {
  return !!role && FULL_ACCESS_ROLES.includes(role)
}

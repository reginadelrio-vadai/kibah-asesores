import { LEAD_ABANDONO_PATRON, LEAD_TAG_ABANDONADO } from '@/lib/utils/constants'

/** ¿El tag es alguna variante de "abandonado"? */
export function esTagAbandono(tag: string): boolean {
  return tag.toLowerCase().includes(LEAD_ABANDONO_PATRON)
}

const separar = (campana: string | null) => (campana ?? '').split(',').map((t) => t.trim()).filter(Boolean)

/** El lead está abandonado si entre sus tags (campana) hay alguna variante de "abandon". */
export function estaAbandonado(campana: string | null): boolean {
  return separar(campana).some(esTagAbandono)
}

/** Campana (tags separados por coma) con el tag de abandonado puesto o quitado. */
export function campanaConAbandono(campana: string | null, abandonar: boolean): string | null {
  const tags = separar(campana).filter((t) => !esTagAbandono(t))
  // Primero, igual que origenDesdeTags, para que no se pierda si el texto se corta.
  if (abandonar) tags.unshift(LEAD_TAG_ABANDONADO)
  return tags.length ? tags.join(', ') : null
}

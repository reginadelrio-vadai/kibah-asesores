import type { Lead } from '@/types/leads'

/**
 * Firma del formulario de presupuesto con el que se calcularon las recomendaciones de IA.
 * Si cambia, las guardadas quedan desactualizadas. Pura: la usan el servidor y la ficha.
 */
export function firmaPerfil(lead: Pick<Lead, 'presupuesto' | 'zona' | 'recamaras' | 'motivo' | 'tiempo_compra' | 'forma_pago' | 'comentarios'>): string {
  return JSON.stringify([lead.presupuesto, lead.zona, lead.recamaras, lead.motivo, lead.tiempo_compra, lead.forma_pago, lead.comentarios].map((v) => v ?? null))
}

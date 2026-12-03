import type { HISTORIAL_ACCION } from '@/lib/utils/constants'

export type HistorialAccion = (typeof HISTORIAL_ACCION)[keyof typeof HISTORIAL_ACCION]

export interface CambioCampo {
  antes: string | null
  despues: string | null
}

/** Llave = nombre de la columna en base_kibah (ej. "Precio por unidad"). */
export type HistorialCambios = Record<string, CambioCampo>

/** Quién hizo el cambio (copia del perfil al momento de hacerlo). */
export interface HistorialActor {
  id: string
  nombre: string | null
  email: string | null
}

/** Entrada del historial como la ve el cliente (sin el respaldo completo de la fila). */
export interface HistorialEntrada {
  id: number
  propiedad_id: number | null
  unidad: string | null
  torre: string | null
  accion: HistorialAccion
  cambios: HistorialCambios | null
  resumen: string | null
  usuario_nombre: string | null
  usuario_email: string | null
  created_at: string
}

/** Lo que se guarda al registrar un cambio. */
export interface HistorialNuevo {
  propiedad_id: number | null
  id_propiedad: string | null
  nombre_kibah: string | null
  unidad: string | null
  torre: string | null
  accion: HistorialAccion
  cambios?: HistorialCambios | null
  respaldo?: Record<string, unknown> | null
  resumen?: string | null
}

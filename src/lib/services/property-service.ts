import {
  createPropertySchema,
  updatePropertySchema,
  mapSnakeToDB,
  type CreatePropertyInput,
  type UpdatePropertyInput,
} from '@/lib/validations/property'
import * as dal from '@/lib/dal/properties'
import * as historial from '@/lib/dal/historial-propiedades'
import * as webhookService from '@/lib/services/webhook-service'
import { HISTORIAL_ACCION } from '@/lib/utils/constants'

const NOT_FOUND = 'Property not found'

/** Editar y crear no se bloquean si el historial falla; queda el error en el log del servidor. */
function logHistorialError(err: unknown) {
  console.error('Historial de propiedades:', err instanceof Error ? err.message : err)
}

export async function createProperty(data: CreatePropertyInput, userId: string) {
  const validated = createPropertySchema.parse(data)
  const dbData = mapSnakeToDB(validated as Record<string, unknown>)
  const property = await dal.insertProperty(dbData)
  try {
    const actor = await historial.getActor(userId)
    await historial.registrar(
      { ...historial.identidad(property as unknown as Record<string, unknown>), accion: HISTORIAL_ACCION.CREAR },
      actor
    )
  } catch (err) {
    logHistorialError(err)
  }
  webhookService.triggerEvent('property.created', property).catch(console.error)
  return property
}

export async function updateProperty(id: number, data: UpdatePropertyInput, userId: string) {
  const validated = updatePropertySchema.parse(data)
  const dbData = mapSnakeToDB(validated as Record<string, unknown>)
  const antes = await dal.getPropertyRow(id)
  if (!antes) throw new Error(NOT_FOUND)

  const property = await dal.updateProperty(id, dbData)
  try {
    const cambios = historial.diffCambios(antes, dbData)
    if (Object.keys(cambios).length > 0) {
      const actor = await historial.getActor(userId)
      await historial.registrar({ ...historial.identidad(antes), accion: HISTORIAL_ACCION.EDITAR, cambios }, actor)
    }
  } catch (err) {
    logHistorialError(err)
  }
  webhookService.triggerEvent('property.updated', property).catch(console.error)
  return property
}

/**
 * Borrar es irreversible: primero se guarda en el historial quién borró y la fila completa.
 * Si eso falla, la propiedad NO se borra.
 */
export async function deleteProperty(id: number, userId: string) {
  const antes = await dal.getPropertyRow(id)
  if (!antes) throw new Error(NOT_FOUND)

  const actor = await historial.getActor(userId)
  const entradaId = await historial.registrar(
    { ...historial.identidad(antes), accion: HISTORIAL_ACCION.ELIMINAR, respaldo: antes },
    actor
  )
  try {
    await dal.deleteProperty(id)
  } catch (err) {
    await historial.descartar(entradaId)
    throw err
  }
  webhookService.triggerEvent('property.deleted', { id }).catch(console.error)
}

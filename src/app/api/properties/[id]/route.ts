import { NextRequest, NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { updatePropertySchema } from '@/lib/validations/property'
import * as propertyService from '@/lib/services/property-service'
import { requirePermission, isAuthError } from '@/lib/auth/permissions'
import { PERMISO_PROPIEDADES_DELETE, PERMISO_PROPIEDADES_EDIT } from '@/lib/utils/constants'

/** Editar: cualquier rol con "propiedades.edit" (admin siempre). Cada cambio queda en el historial. */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission(PERMISO_PROPIEDADES_EDIT)
  if (isAuthError(auth)) return auth

  const { id } = await params
  const numericId = parseInt(id, 10)
  if (isNaN(numericId)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 })
  }

  try {
    const body = await request.json()
    const validated = updatePropertySchema.parse(body)
    const property = await propertyService.updateProperty(numericId, validated, auth.userId)
    return NextResponse.json({ data: property })
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: err.issues },
        { status: 400 }
      )
    }
    const message = err instanceof Error ? err.message : 'Error updating property'
    const status = message.includes('not found') ? 404 : 500
    return NextResponse.json({ error: message }, { status })
  }
}

/** Eliminar: cualquier rol con "propiedades.delete" (admin siempre). Se guarda quién y un respaldo de la fila. */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission(PERMISO_PROPIEDADES_DELETE)
  if (isAuthError(auth)) return auth

  const { id } = await params
  const numericId = parseInt(id, 10)
  if (isNaN(numericId)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 })
  }

  try {
    await propertyService.deleteProperty(numericId, auth.userId)
    return new NextResponse(null, { status: 204 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error deleting property'
    const status = message.includes('not found') ? 404 : 500
    return NextResponse.json({ error: message }, { status })
  }
}

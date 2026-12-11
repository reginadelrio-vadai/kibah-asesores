import { createClient } from '@/lib/supabase/client'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { EXPEDIENTE_BUCKET, EXPEDIENTE_MAX_BYTES } from '@/lib/utils/constants'
import type { CaptacionDocumento } from '@/types/captacion'

/**
 * Sube un documento de la captación: URL firmada → Storage directo (sin el límite
 * de 4.5 MB de Vercel) → registro en la tabla.
 */
export async function subirDocumentoCaptacion(captacionId: string, file: File, categoria: string): Promise<CaptacionDocumento> {
  if (file.size > EXPEDIENTE_MAX_BYTES) throw new Error('El archivo supera 50 MB')
  const mime = file.type || 'application/octet-stream'
  const base = `/api/captaciones/${captacionId}/documentos`

  const { data: up } = await apiFetch<{ data: { path: string; token: string } }>(`${base}/upload-url`, {
    method: 'POST',
    body: jsonBody({ nombre: file.name, size_bytes: file.size, mime_type: mime, categoria }),
  })
  const supabase = createClient()
  const { error } = await supabase.storage.from(EXPEDIENTE_BUCKET).uploadToSignedUrl(up.path, up.token, file, { contentType: mime })
  if (error) throw new Error(`No se pudo subir el archivo: ${error.message}`)

  const { data } = await apiFetch<{ data: CaptacionDocumento }>(base, {
    method: 'POST',
    body: jsonBody({ nombre: file.name, size_bytes: file.size, mime_type: mime, categoria, storage_path: up.path }),
  })
  return data
}

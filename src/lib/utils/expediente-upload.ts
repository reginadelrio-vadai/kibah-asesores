import { createClient } from '@/lib/supabase/client'
import { EXPEDIENTE_BUCKET, EXPEDIENTE_MAX_BYTES } from './constants'
import { apiFetch, jsonBody } from './api-client'
import type { LeadDocumento } from '@/types/leads'

/**
 * Sube un archivo al expediente del lead: pide una URL firmada, sube directo a Storage
 * (sin pasar por Vercel, así no aplica el límite de 4.5 MB) y lo registra.
 */
export async function subirAlExpediente(
  leadId: string,
  file: Blob,
  nombre: string,
  categoria: string,
  metadata: Record<string, unknown> = {}
): Promise<LeadDocumento> {
  if (file.size > EXPEDIENTE_MAX_BYTES) throw new Error('El archivo supera 50 MB')
  const mime = file.type || 'application/octet-stream'

  const { data: up } = await apiFetch<{ data: { path: string; token: string } }>(`/api/leads/${leadId}/documentos/upload-url`, {
    method: 'POST',
    body: jsonBody({ nombre, size_bytes: file.size, mime_type: mime, categoria }),
  })

  const supabase = createClient()
  const { error } = await supabase.storage.from(EXPEDIENTE_BUCKET).uploadToSignedUrl(up.path, up.token, file, { contentType: mime })
  if (error) throw new Error(`No se pudo subir el archivo: ${error.message}`)

  const { data } = await apiFetch<{ data: LeadDocumento }>(`/api/leads/${leadId}/documentos`, {
    method: 'POST',
    body: jsonBody({ nombre, size_bytes: file.size, mime_type: mime, categoria, storage_path: up.path, metadata }),
  })
  return data
}

export function descargarBlob(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

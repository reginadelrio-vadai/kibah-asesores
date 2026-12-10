import { createAdminClient } from '@/lib/supabase/admin'
import { CRM_TABLES, EXPEDIENTE_BUCKET, EXPEDIENTE_URL_TTL } from '@/lib/utils/constants'
import type { LeadDocumento } from '@/types/leads'

const TABLE = CRM_TABLES.DOCUMENTOS
const DOCS_MAX = 100

export async function getDocumentosByLead(leadId: string): Promise<LeadDocumento[]> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('lead_id', leadId)
    .order('created_at', { ascending: false })
    .limit(DOCS_MAX)
  if (error) throw new Error(error.message)
  return (data ?? []) as LeadDocumento[]
}

export async function getDocumento(id: string, leadId: string): Promise<LeadDocumento | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from(TABLE).select('*').eq('id', id).eq('lead_id', leadId).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as LeadDocumento | null) ?? null
}

/** URL firmada para que el navegador suba el archivo directo a Storage (sin pasar por Vercel). */
export async function createUploadUrl(path: string): Promise<{ signedUrl: string; token: string; path: string }> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.storage.from(EXPEDIENTE_BUCKET).createSignedUploadUrl(path)
  if (error || !data) throw new Error(error?.message ?? 'No se pudo preparar la subida')
  return { signedUrl: data.signedUrl, token: data.token, path: data.path }
}

/** Confirma que el archivo sí llegó a Storage antes de registrarlo. */
export async function existeEnStorage(path: string): Promise<boolean> {
  const supabase = createAdminClient()
  const slash = path.lastIndexOf('/')
  const { data, error } = await supabase.storage
    .from(EXPEDIENTE_BUCKET)
    .list(path.slice(0, slash), { search: path.slice(slash + 1), limit: 1 })
  if (error) return false
  return (data ?? []).some((f) => f.name === path.slice(slash + 1))
}

export async function createDocumento(data: Omit<LeadDocumento, 'id' | 'created_at'>): Promise<LeadDocumento> {
  const supabase = createAdminClient()
  const { data: row, error } = await supabase.from(TABLE).insert(data).select('*').single()
  if (error) throw new Error(error.message)
  return row as LeadDocumento
}

export async function getDownloadUrl(path: string, nombre: string): Promise<string> {
  const supabase = createAdminClient()
  const { data, error } = await supabase.storage
    .from(EXPEDIENTE_BUCKET)
    .createSignedUrl(path, EXPEDIENTE_URL_TTL, { download: nombre })
  if (error || !data) throw new Error(error?.message ?? 'No se pudo generar el link')
  return data.signedUrl
}

export async function deleteDocumento(doc: LeadDocumento): Promise<void> {
  const supabase = createAdminClient()
  await supabase.storage.from(EXPEDIENTE_BUCKET).remove([doc.storage_path])
  const { error } = await supabase.from(TABLE).delete().eq('id', doc.id)
  if (error) throw new Error(error.message)
}

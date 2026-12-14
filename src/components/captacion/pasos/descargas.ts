import type { CaptacionContratoTipo } from '@/lib/utils/constants-captacion'

/** Descarga un archivo generado por la API; si responde error, lanza su mensaje. */
export async function descargarArchivo(url: string, nombrePorDefecto: string): Promise<void> {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(body.error ?? 'No se pudo generar el archivo')
  }
  const nombre = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? nombrePorDefecto
  const href = URL.createObjectURL(await res.blob())
  const a = document.createElement('a')
  a.href = href
  a.download = nombre
  a.click()
  URL.revokeObjectURL(href)
}

export function descargarContrato(captacionId: string, tipo: CaptacionContratoTipo): Promise<void> {
  return descargarArchivo(`/api/captaciones/${captacionId}/contrato?tipo=${tipo}`, 'Contrato-corretaje.docx')
}

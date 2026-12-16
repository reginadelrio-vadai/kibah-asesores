'use client'

import { useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { CAPTACION_TAG } from '@/lib/utils/constants'
import type { ToastFn } from './types'

interface SyncData { creadas: number; ligadas: number; enviadas: number; nextCursor: string | null }

/** Director/Gerencia: trae de Whaapy los contactos con el tag de captación (en tandas) y manda allá las que faltan. */
export function CaptacionSyncButton({ onDone, toast }: { onDone: () => void; toast: ToastFn }) {
  const [busy, setBusy] = useState(false)

  const sync = async () => {
    setBusy(true)
    const tot = { creadas: 0, ligadas: 0, enviadas: 0 }
    try {
      let cursor: string | null = null
      do {
        const r: { data: SyncData } = await apiFetch<{ data: SyncData }>('/api/captaciones/sync', { method: 'POST', body: jsonBody({ cursor }) })
        tot.creadas += r.data.creadas
        tot.ligadas += r.data.ligadas
        tot.enviadas += r.data.enviadas ?? 0
        cursor = r.data.nextCursor
      } while (cursor)
      toast(`Whaapy: ${tot.creadas} captaciones nuevas, ${tot.ligadas} ligadas por teléfono, ${tot.enviadas} creadas en Whaapy`)
      onDone()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo sincronizar', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button className="kibah-btn-secondary" onClick={sync} disabled={busy} title={`Traer de Whaapy los contactos con el tag "${CAPTACION_TAG}"`}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
      Sincronizar desde Whaapy
    </button>
  )
}

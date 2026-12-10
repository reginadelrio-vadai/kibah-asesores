'use client'

import { useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'

interface SyncData { creados: number; actualizados: number; ligados: number; etapas: { creadas: number; actualizadas: number }; nextCursor: string | null }

/** Director/Gerencia: trae etapas y contactos del embudo de Whaapy (en tandas). */
export function WhaapySyncButton({ onDone, toast }: { onDone: () => void; toast: (m: string, t?: 'success' | 'error' | 'warning') => void }) {
  const [busy, setBusy] = useState(false)

  const sync = async () => {
    setBusy(true)
    const tot = { creados: 0, actualizados: 0, ligados: 0 }
    try {
      let cursor: string | null = null
      do {
        const r: { data: SyncData } = await apiFetch<{ data: SyncData }>('/api/whaapy/sync', { method: 'POST', body: jsonBody({ cursor }) })
        tot.creados += r.data.creados
        tot.actualizados += r.data.actualizados
        tot.ligados += r.data.ligados
        cursor = r.data.nextCursor
      } while (cursor)
      toast(`Whaapy: ${tot.creados} leads nuevos, ${tot.actualizados} con etapa actualizada, ${tot.ligados} ligados por teléfono`)
      onDone()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo sincronizar', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button className="kibah-btn-secondary" onClick={sync} disabled={busy} title="Traer etapas y contactos del embudo de Whaapy">
      {busy ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
      Sincronizar Whaapy
    </button>
  )
}

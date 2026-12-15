'use client'

import { useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'

interface AsignacionData { asignados: number; conversaciones: number; sinUsuario: string[]; incompleto: boolean }
interface SyncData { creados: number; actualizados: number; ligados: number; notas: number; etapas: { creadas: number; actualizadas: number }; nextCursor: string | null }

/** Director/Gerencia: trae etapas, contactos y asignación de asesores de Whaapy (en tandas). */
export function WhaapySyncButton({ onDone, toast }: { onDone: () => void; toast: (m: string, t?: 'success' | 'error' | 'warning') => void }) {
  const [busy, setBusy] = useState(false)

  const sync = async () => {
    setBusy(true)
    const tot = { creados: 0, actualizados: 0, ligados: 0, notas: 0 }
    try {
      let cursor: string | null = null
      do {
        const r: { data: SyncData } = await apiFetch<{ data: SyncData }>('/api/whaapy/sync', { method: 'POST', body: jsonBody({ cursor }) })
        tot.creados += r.data.creados
        tot.actualizados += r.data.actualizados
        tot.ligados += r.data.ligados
        tot.notas += r.data.notas
        cursor = r.data.nextCursor
      } while (cursor)
      // Después de crear/ligar los leads, se trae a qué asesor está asignado cada uno en Whaapy.
      const a = (await apiFetch<{ data: AsignacionData }>('/api/whaapy/asignaciones', { method: 'POST' })).data
      toast(`Whaapy: ${tot.creados} leads nuevos, ${tot.actualizados} con etapa actualizada, ${tot.ligados} ligados por teléfono, ${a.asignados} con asesor asignado, ${tot.notas} notas traídas`)
      if (a.sinUsuario.length > 0) {
        toast(`Agentes de Whaapy sin usuario en el CRM (mismo correo o nombre): ${a.sinUsuario.join(', ')}`, 'warning')
      }
      onDone()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo sincronizar', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button className="kibah-btn-secondary" onClick={sync} disabled={busy} title="Traer etapas, contactos, asesores asignados, motivo de compra, rango de presupuesto y notas desde Whaapy">
      {busy ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
      Sincronizar Whaapy
    </button>
  )
}

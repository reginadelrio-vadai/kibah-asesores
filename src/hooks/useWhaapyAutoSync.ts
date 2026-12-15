'use client'

import { useEffect, useRef } from 'react'
import { apiFetch } from '@/lib/utils/api-client'
import { WHAAPY_AUTO_SYNC_MS } from '@/lib/utils/constants'

interface Resp { data: { creados: number; actualizados: number; ligados: number; notas: number } }

/**
 * Mientras la pantalla está abierta (y visible), trae de Whaapy los contactos recientes al entrar
 * y cada WHAAPY_AUTO_SYNC_MS. Si hubo cambios llama a onCambios para recargar el tablero.
 * Los errores se ignoran: el botón "Sincronizar Whaapy" sigue disponible.
 */
export function useWhaapyAutoSync(activo: boolean, onCambios: () => void) {
  const cb = useRef(onCambios)
  useEffect(() => { cb.current = onCambios }, [onCambios])

  useEffect(() => {
    if (!activo) return
    let vivo = true
    const correr = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const { data } = await apiFetch<Resp>('/api/whaapy/sync/recientes', { method: 'POST' })
        if (vivo && data.creados + data.actualizados + data.ligados + data.notas > 0) cb.current()
      } catch {
        // silencioso
      }
    }
    void correr()
    const t = setInterval(correr, WHAAPY_AUTO_SYNC_MS)
    return () => { vivo = false; clearInterval(t) }
  }, [activo])
}

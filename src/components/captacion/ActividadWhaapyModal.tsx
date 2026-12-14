'use client'

import { Tag } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { formatFechaHora } from '@/lib/utils/fechas'
import type { CaptacionActividad } from '@/types/captacion'

interface Props {
  actividad: CaptacionActividad[]
  hasMore: boolean
  onMas: () => void
  onOpen: (captacionId: string) => void
  onClose: () => void
}

function quien(a: CaptacionActividad): string {
  if (a.usuario_nombre) return a.usuario_nombre
  return a.whaapy_usuario_id ? 'Un usuario de Whaapy' : 'Sincronización manual'
}

/** Historial: "Jair etiquetó a Diego Mendoza con #captacion · fecha". */
export function ActividadWhaapyModal({ actividad, hasMore, onMas, onOpen, onClose }: Props) {
  return (
    <Modal title="Actividad Whaapy" subtitle="Quién etiquetó a qué contacto para captación" onClose={onClose} width={640}>
      {actividad.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-primary p-8 text-center text-sm text-text-secondary">
          Todavía no hay actividad. Se registra cuando alguien pone el tag de captación a un contacto en Whaapy (webhook contact.updated) o al sincronizar.
        </p>
      ) : (
        <ol className="divide-y divide-border-primary">
          {actividad.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                disabled={!a.captacion_id}
                onClick={() => a.captacion_id && onOpen(a.captacion_id)}
                className="flex w-full items-start gap-3 px-1 py-3 text-left enabled:hover:bg-bg-secondary/60"
              >
                <span className="mt-0.5 rounded-lg bg-violet-50 p-1.5 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                  <Tag className="h-3.5 w-3.5" strokeWidth={1.5} />
                </span>
                <span className="min-w-0 flex-1 text-sm text-text-secondary">
                  <span className="font-semibold text-text-primary">{quien(a)}</span>
                  {a.usuario_nombre || a.whaapy_usuario_id ? ' etiquetó a ' : ' trajo a '}
                  <span className="font-semibold text-text-primary">{a.contacto_nombre ?? a.telefono ?? 'un contacto'}</span>
                  {' con '}
                  <span className="font-medium text-orange">#{a.tag}</span>
                  <span className="block text-[11px] text-text-tertiary">{formatFechaHora(a.ocurrido_at)}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
      {hasMore && (
        <div className="pt-3 text-center"><button className="text-xs text-orange hover:underline" onClick={onMas}>Cargar más</button></div>
      )}
    </Modal>
  )
}

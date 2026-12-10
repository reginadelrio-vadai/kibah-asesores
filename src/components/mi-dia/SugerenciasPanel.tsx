'use client'

import { AlertTriangle, CalendarPlus, Lightbulb, Sparkles, UserPlus } from 'lucide-react'
import type { Sugerencia } from '@/types/leads'

const ICONOS = { nuevo: UserPlus, sin_tocar: AlertTriangle, sin_tareas: Lightbulb }
const COLORES = {
  nuevo: 'text-blue-600 bg-blue-50 dark:bg-blue-500/10 dark:text-blue-300',
  sin_tocar: 'text-amber-600 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-300',
  sin_tareas: 'text-violet-600 bg-violet-50 dark:bg-violet-500/10 dark:text-violet-300',
}

interface Props {
  sugerencias: Sugerencia[]
  onAgendar: (s: Sugerencia) => void
  onOpenLead: (id: string) => void
}

/** Actividades sugeridas: leads nuevos, sin tocar o sin siguiente paso. */
export function SugerenciasPanel({ sugerencias, onAgendar, onOpenLead }: Props) {
  return (
    <section className="kibah-card kibah-card-flat p-4">
      <div className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-text-primary">
        <Sparkles className="h-4 w-4 text-violet-500" strokeWidth={1.5} /> Actividades sugeridas
      </div>
      {sugerencias.length === 0 ? (
        <p className="text-sm text-text-secondary">Todo al día: cada lead activo tiene su siguiente paso agendado.</p>
      ) : (
        <ul className="space-y-2">
          {sugerencias.map((s) => {
            const Icon = ICONOS[s.motivo]
            return (
              <li key={s.lead_id} className="rounded-xl border border-border-primary p-3">
                <div className="flex items-start gap-2.5">
                  <span className={`rounded-lg p-1.5 ${COLORES[s.motivo]}`}><Icon className="h-4 w-4" strokeWidth={1.5} /></span>
                  <div className="min-w-0 flex-1">
                    <button className="text-sm font-semibold text-text-primary hover:text-orange" onClick={() => onOpenLead(s.lead_id)}>{s.lead_nombre}</button>
                    <p className="text-xs text-text-secondary">{s.mensaje}</p>
                    <p className="mt-1 text-xs font-medium text-text-primary">Sugerencia: {s.titulo_sugerido}</p>
                  </div>
                </div>
                <div className="mt-2 flex justify-end">
                  <button className="kibah-btn-secondary !py-1 text-xs" onClick={() => onAgendar(s)}>
                    <CalendarPlus className="h-3.5 w-3.5" strokeWidth={1.5} />Agendar
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

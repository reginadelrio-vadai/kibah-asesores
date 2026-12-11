'use client'

import { Lightbulb, Loader2, Sparkles, Target } from 'lucide-react'
import { Pill } from '@/components/ui/Pill'
import type { MarketingAnalisis } from '@/types/marketing'

const PRIORIDAD: Record<string, 'red' | 'amber' | 'slate'> = { alta: 'red', media: 'amber', baja: 'slate' }

interface Props {
  analisis: MarketingAnalisis | null
  cargando: boolean
  error: string | null
}

/** Resultado del análisis de Claude: resumen, hallazgos y recomendaciones. */
export function AnalisisPanel({ analisis, cargando, error }: Props) {
  if (!analisis && !cargando && !error) return null
  return (
    <section className="kibah-card kibah-card-flat mb-5 p-5">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-text-primary">
        <Sparkles className="h-4 w-4 text-orange" strokeWidth={1.5} />Análisis de Claude
      </h2>
      {cargando && (
        <div className="flex items-center gap-2 text-sm text-text-secondary">
          <Loader2 className="h-4 w-4 animate-spin text-orange" strokeWidth={1.5} />Analizando campañas…
        </div>
      )}
      {error && !cargando && <p className="kibah-error">{error}</p>}
      {analisis && !cargando && (
        <div className="space-y-4">
          <p className="text-sm text-text-primary">{analisis.resumen}</p>
          {analisis.hallazgos.length > 0 && (
            <div>
              <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-tertiary">
                <Lightbulb className="h-3.5 w-3.5" strokeWidth={1.5} />Hallazgos
              </h3>
              <ul className="list-disc space-y-1 pl-5 text-sm text-text-secondary">
                {analisis.hallazgos.map((h, i) => <li key={i}>{h}</li>)}
              </ul>
            </div>
          )}
          {analisis.recomendaciones.length > 0 && (
            <div>
              <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-tertiary">
                <Target className="h-3.5 w-3.5" strokeWidth={1.5} />Recomendaciones
              </h3>
              <div className="grid gap-2 md:grid-cols-2">
                {analisis.recomendaciones.map((r, i) => (
                  <div key={i} className="rounded-xl border border-border-primary p-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-text-primary">{r.accion}</span>
                      <Pill color={PRIORIDAD[r.prioridad] ?? 'slate'}>{r.prioridad}</Pill>
                    </div>
                    <p className="mt-1 text-xs text-text-secondary">{r.detalle}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

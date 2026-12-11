import { Check } from 'lucide-react'
import { CAPTACION_PASOS, CAPTACION_PASO_MAX } from '@/lib/utils/constants-captacion'

/** Barra compacta de avance (tarjetas y lista). */
export function PasoBarra({ paso }: { paso: number }) {
  const pct = Math.round((Math.min(paso, CAPTACION_PASO_MAX) / CAPTACION_PASO_MAX) * 100)
  const label = CAPTACION_PASOS.find((p) => p.n === paso)?.label ?? ''
  return (
    <div>
      <div className="mb-1 flex justify-between text-[10px] text-text-tertiary">
        <span>Paso {paso} · {label}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-bg-primary">
        <div className="h-full rounded-full bg-orange" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/** Stepper de los 11 pasos (encabezado del modal). Click en un paso lo marca como el actual. */
export function PasoStepper({ paso, onPaso, disabled }: { paso: number; onPaso: (n: number) => void; disabled?: boolean }) {
  return (
    <ol className="flex gap-1 overflow-x-auto pb-1" aria-label="Pasos de la captación">
      {CAPTACION_PASOS.map((p) => {
        const hecho = p.n < paso
        const actual = p.n === paso
        return (
          <li key={p.n} className="min-w-[64px] flex-1">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPaso(p.n)}
              title={`Marcar paso ${p.n}: ${p.label}`}
              className="group flex w-full flex-col items-center gap-1 text-center"
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors ${
                  hecho
                    ? 'border-orange bg-orange text-white'
                    : actual
                      ? 'border-orange bg-orange/15 text-orange'
                      : 'border-border-primary text-text-tertiary group-hover:border-orange'
                }`}
              >
                {hecho ? <Check className="h-3.5 w-3.5" strokeWidth={1.5} /> : p.n}
              </span>
              <span className={`line-clamp-2 text-[10px] leading-tight ${actual ? 'font-semibold text-text-primary' : 'text-text-tertiary'}`}>{p.label}</span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

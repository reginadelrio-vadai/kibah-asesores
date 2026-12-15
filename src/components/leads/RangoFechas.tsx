'use client'

interface Props {
  etiqueta: string
  desde: string
  hasta: string
  onChange: (desde: string, hasta: string) => void
}

/** Rango de fechas (YYYY-MM-DD) con etiqueta: "Creado [desde] – [hasta]". */
export function RangoFechas({ etiqueta, desde, hasta, onChange }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs text-text-secondary">
      <span className="font-medium text-text-primary">{etiqueta}</span>
      <input
        type="date"
        className="kibah-input !w-40"
        aria-label={`${etiqueta} desde`}
        value={desde}
        max={hasta || undefined}
        onChange={(e) => onChange(e.target.value, hasta)}
      />
      <span>–</span>
      <input
        type="date"
        className="kibah-input !w-40"
        aria-label={`${etiqueta} hasta`}
        value={hasta}
        min={desde || undefined}
        onChange={(e) => onChange(desde, e.target.value)}
      />
    </div>
  )
}

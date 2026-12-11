'use client'

interface Props {
  label: string
  value: number | null
  onChange: (v: number | null) => void
  /** Permite dejarlo vacío (null), p. ej. comisión que hereda la del desarrollo. */
  nullable?: boolean
  placeholder?: string
  hint?: string
}

/** Input numérico de porcentaje con el símbolo % a la derecha. */
export function PctInput({ label, value, onChange, nullable = false, placeholder, hint }: Props) {
  return (
    <div>
      <label className="kibah-label">{label}</label>
      <div className="relative">
        <input
          className="kibah-input pr-7 text-right"
          type="number"
          min={0}
          max={100}
          step="0.1"
          value={value ?? ''}
          placeholder={placeholder}
          onChange={(e) => {
            const raw = e.target.value
            onChange(raw === '' ? (nullable ? null : 0) : Number(raw))
          }}
        />
        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-text-tertiary">%</span>
      </div>
      {hint && <p className="mt-1 text-[11px] text-text-tertiary">{hint}</p>}
    </div>
  )
}

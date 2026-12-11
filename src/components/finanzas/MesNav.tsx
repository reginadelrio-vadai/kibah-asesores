'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatMes, moverMes } from './fecha'

export function MesNav({ mes, onChange }: { mes: string; onChange: (mes: string) => void }) {
  return (
    <div className="flex items-center gap-1">
      <button className="kibah-icon-btn" onClick={() => onChange(moverMes(mes, -1))} aria-label="Mes anterior"><ChevronLeft className="h-4 w-4" strokeWidth={1.5} /></button>
      <span className="min-w-[150px] text-center text-sm font-semibold capitalize text-text-primary">{formatMes(mes)}</span>
      <button className="kibah-icon-btn" onClick={() => onChange(moverMes(mes, 1))} aria-label="Mes siguiente"><ChevronRight className="h-4 w-4" strokeWidth={1.5} /></button>
    </div>
  )
}

import type { LucideIcon } from 'lucide-react'

export type PillColor = 'slate' | 'orange' | 'violet' | 'green' | 'red' | 'blue' | 'amber' | 'navy'

const PILL_COLORS: Record<PillColor, string> = {
  slate: 'bg-slate-100 text-slate-600 border-transparent dark:bg-white/10 dark:text-slate-300',
  orange: 'bg-orange-50 text-orange-dark border-orange-200 dark:bg-orange/10 dark:text-orange-light dark:border-orange/30',
  violet: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/10 dark:text-violet-300 dark:border-violet-500/30',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30',
  red: 'bg-red-50 text-red-600 border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/30',
  blue: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/30',
  amber: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30',
  navy: 'bg-navy text-white border-transparent dark:bg-white/15',
}

interface PillProps {
  children: React.ReactNode
  color?: PillColor
  icon?: LucideIcon
  className?: string
}

export function Pill({ children, color = 'slate', icon: Icon, className = '' }: PillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium ${PILL_COLORS[color]} ${className}`}
    >
      {Icon && <Icon className="h-[11px] w-[11px]" strokeWidth={1.5} />}
      {children}
    </span>
  )
}

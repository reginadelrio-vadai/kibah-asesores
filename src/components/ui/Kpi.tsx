import type { LucideIcon } from 'lucide-react'

export type KpiTone = 'navy' | 'orange' | 'green' | 'violet' | 'red'

const KPI_TONES: Record<KpiTone, string> = {
  navy: 'bg-slate-100 text-navy dark:bg-white/10 dark:text-slate-200',
  orange: 'bg-orange-50 text-orange dark:bg-orange/15',
  green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300',
  red: 'bg-red-50 text-red-500 dark:bg-red-500/15 dark:text-red-300',
}

interface KpiProps {
  label: string
  value: React.ReactNode
  sub?: string
  icon?: LucideIcon
  tone?: KpiTone
}

export function Kpi({ label, value, sub, icon: Icon, tone = 'navy' }: KpiProps) {
  return (
    <div className="kibah-card kibah-card-flat p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-text-secondary">{label}</span>
        {Icon && (
          <span className={`rounded-lg p-1.5 ${KPI_TONES[tone]}`}>
            <Icon className="h-[15px] w-[15px]" strokeWidth={1.5} />
          </span>
        )}
      </div>
      <div className="mt-2 text-xl font-bold text-text-primary">{value}</div>
      {sub && <div className="mt-0.5 text-[11px] text-text-tertiary">{sub}</div>}
    </div>
  )
}

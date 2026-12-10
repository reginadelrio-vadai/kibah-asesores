'use client'

import type { LucideIcon } from 'lucide-react'

export interface TabItem<T extends string> {
  id: T
  label: string
  icon?: LucideIcon
  badge?: string | number | null
}

interface TabsProps<T extends string> {
  tabs: TabItem<T>[]
  value: T
  onChange: (id: T) => void
}

export function Tabs<T extends string>({ tabs, value, onChange }: TabsProps<T>) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-border-primary" role="tablist">
      {tabs.map((t) => {
        const active = value === t.id
        const Icon = t.icon
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={`flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-medium ${
              active
                ? 'border-orange text-text-primary'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            {Icon && <Icon className="h-[15px] w-[15px]" strokeWidth={1.5} />}
            {t.label}
            {t.badge !== undefined && t.badge !== null && t.badge !== '' && t.badge !== 0 && (
              <span className="rounded-full bg-orange-100 px-1.5 text-[10px] font-bold text-orange-dark dark:bg-orange/20 dark:text-orange-light">
                {t.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

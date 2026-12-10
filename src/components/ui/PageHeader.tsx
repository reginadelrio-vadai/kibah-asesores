interface PageHeaderProps {
  title: React.ReactNode
  subtitle?: React.ReactNode
  /** Botones o filtros alineados a la derecha. */
  actions?: React.ReactNode
  className?: string
}

export function PageHeader({ title, subtitle, actions, className = '' }: PageHeaderProps) {
  return (
    <div className={`mb-5 flex flex-wrap items-end justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        <h1 className="kibah-page-title">{title}</h1>
        {subtitle && <p className="kibah-page-desc mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

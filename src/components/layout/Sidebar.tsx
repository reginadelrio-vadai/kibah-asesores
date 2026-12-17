'use client'

import { hasFullAccess } from '@/lib/utils/roles'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X } from 'lucide-react'
import type { UserRole } from '@/types'
import { usePermissions } from '@/hooks/usePermissions'
import { NAV_PRONTO_LABEL } from '@/lib/utils/constants'
import { ADMIN_NAV, getCrmNav, isNavActive, type NavItem } from './nav-items'

interface NavLinkProps {
  item: NavItem
  active: boolean
  badge: number
  onNavigate: () => void
}

function NavLink({ item, active, badge, onNavigate }: NavLinkProps) {
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={`flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-sm transition-colors ${
        active ? 'bg-white/10 text-white' : 'text-text-on-navy-muted hover:bg-white/5 hover:text-white'
      }`}
    >
      <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.5} />
      <span className="flex-1 truncate">{item.label}</span>
      {badge > 0 && (
        <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-orange px-1.5 text-[10px] font-bold leading-none text-white">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
      {item.pronto && (
        <span className="rounded bg-orange/20 px-1 py-px text-[9px] font-bold uppercase text-orange-light">
          {NAV_PRONTO_LABEL}
        </span>
      )}
    </Link>
  )
}

export function Sidebar({ role, unreadCount }: { role: UserRole; unreadCount: number }) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { can, loading: permsLoading } = usePermissions()

  const isAdmin = hasFullAccess(role)

  // Dirección y Gerencia ven todo por su rol (viene del servidor): no dependen de que cargue la consulta de permisos.
  const isVisible = (item: NavItem) => {
    if (isAdmin) return true
    if (item.adminOnly) return false
    return !item.permission || can(item.permission)
  }

  // Ocultar items hasta tener permisos, para no mostrar por un instante los del usuario anterior.
  const esperar = permsLoading && !isAdmin
  const visibleCrm = esperar ? [] : getCrmNav(isAdmin).filter(isVisible)
  const visibleAdmin = esperar ? [] : ADMIN_NAV.filter(isVisible)
  const closeMobile = () => setMobileOpen(false)

  const renderItem = (item: NavItem) => (
    <NavLink
      key={item.href}
      item={item}
      active={isNavActive(pathname, item.href)}
      badge={item.unreadBadge ? unreadCount : 0}
      onNavigate={closeMobile}
    />
  )

  return (
    <>
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed left-4 top-3 z-50 flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] bg-navy text-white lg:hidden"
        aria-label="Abrir menú"
      >
        {mobileOpen ? <X className="h-5 w-5" strokeWidth={1.5} /> : <Menu className="h-5 w-5" strokeWidth={1.5} />}
      </button>

      {mobileOpen && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={closeMobile} />}

      <aside
        className={`fixed left-0 top-0 z-40 h-screen w-[var(--sidebar-width)] bg-bg-sidebar
          transition-transform duration-200 ease-in-out
          lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center border-b border-white/10 px-6">
            <img src="/images/kibah-logo-white.png" alt="Kibah" style={{ maxWidth: '120px', height: 'auto', objectFit: 'contain' }} />
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto p-3">
            {visibleCrm.map(renderItem)}

            {visibleAdmin.length > 0 && (
              <>
                <div className="px-3 pb-1 pt-5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                  Admin · Dirección
                </div>
                {visibleAdmin.map(renderItem)}
              </>
            )}
          </nav>
        </div>
      </aside>
    </>
  )
}

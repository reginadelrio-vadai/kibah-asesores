'use client'

import { hasFullAccess } from '@/lib/utils/roles'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bell, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { clearPermissionsCache } from '@/hooks/usePermissions'
import { ROUTES } from '@/lib/utils/constants'
import type { UserRole } from '@/types'
import { ThemeToggle } from './ThemeToggle'

interface TopbarProps {
  userName: string | null
  role: UserRole
  unreadCount: number
}

export function Topbar({ userName, role, unreadCount }: TopbarProps) {
  const router = useRouter()

  const handleSignOut = async () => {
    clearPermissionsCache()
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const displayName = userName ?? 'Usuario'
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  const anunciosHref = hasFullAccess(role) ? ROUTES.ADMIN_ANUNCIOS : ROUTES.ANUNCIOS

  return (
    <header className="kibah-topbar sticky top-0 z-30 flex h-[var(--topbar-height)] items-center justify-end gap-3 px-6">
      <ThemeToggle />

      <Link
        href={anunciosHref}
        title="Anuncios"
        className="kibah-icon-btn relative h-9 w-9 text-text-secondary"
      >
        <Bell className="h-[19px] w-[19px]" strokeWidth={1.5} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 rounded-full bg-red-500 px-1 text-[9px] font-bold leading-[14px] text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </Link>

      <div className="ml-1 flex items-center gap-3">
        <span className="hidden text-sm font-medium text-text-primary sm:inline">{displayName}</span>
        <div className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-orange">
          <span className="text-[12px] font-semibold text-white">{initials || 'U'}</span>
        </div>
        <button
          onClick={handleSignOut}
          title="Cerrar sesión"
          className="kibah-icon-btn h-8 w-8 text-text-tertiary"
        >
          <LogOut className="h-[18px] w-[18px]" strokeWidth={1.5} />
        </button>
      </div>
    </header>
  )
}

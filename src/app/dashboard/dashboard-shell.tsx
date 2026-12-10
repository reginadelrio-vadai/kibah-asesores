'use client'

import { Sidebar } from '@/components/layout/Sidebar'
import { Topbar } from '@/components/layout/Topbar'
import { useUnreadCount } from '@/hooks/useUnreadCount'
import type { UserRole } from '@/types'

interface DashboardShellProps {
  role: UserRole
  userName: string | null
  children: React.ReactNode
}

export function DashboardShell({ role, userName, children }: DashboardShellProps) {
  const { unreadCount } = useUnreadCount()
  return (
    <div className="min-h-screen">
      <Sidebar role={role} unreadCount={unreadCount} />
      <div className="lg:ml-[var(--sidebar-width)]">
        <Topbar userName={userName} role={role} unreadCount={unreadCount} />
        <main className="p-6">{children}</main>
      </div>
    </div>
  )
}

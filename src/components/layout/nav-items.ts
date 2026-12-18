import {
  Building2,
  FileText,
  Calendar,
  Megaphone,
  FileSignature,
  Users,
  Landmark,
  Columns3,
  Webhook,
  Key,
  Shield,
  LayoutDashboard,
  Home,
  Wallet,
  BarChart3,
  Percent,
  CalendarCheck,
  UserCheck,
  type LucideIcon,
} from 'lucide-react'
import { ROUTES } from '@/lib/utils/constants'

export interface NavItem {
  label: string
  href: string
  icon: LucideIcon
  permission?: string
  /** Módulo aún no construido: muestra la etiqueta "Pronto". */
  pronto?: boolean
  /** Muestra el contador de anuncios sin leer. */
  unreadBadge?: boolean
  /** Solo admin, sin importar permisos (p. ej. Roles). */
  adminOnly?: boolean
}

export function getCrmNav(isAdmin: boolean): NavItem[] {
  return [
    { label: 'Mi Día', href: ROUTES.MI_DIA, icon: LayoutDashboard },
    { label: 'Leads', href: ROUTES.LEADS, icon: Users },
    { label: 'Captación', href: ROUTES.CAPTACION, icon: Home },
    { label: 'Citas', href: ROUTES.CITAS, icon: CalendarCheck },
    { label: 'Propiedades', href: ROUTES.PROPIEDADES, icon: Building2, permission: 'propiedades.view' },
    { label: 'Calendario', href: isAdmin ? ROUTES.ADMIN_CALENDARIO : ROUTES.CALENDARIO, icon: Calendar, permission: 'calendario.view' },
    { label: 'PDF', href: ROUTES.PDF, icon: FileText, permission: 'pdf.view' },
    { label: 'Carta Propuesta', href: ROUTES.CARTA_PROPUESTA, icon: FileSignature, permission: 'carta_propuesta.view' },
    { label: 'Anuncios', href: isAdmin ? ROUTES.ADMIN_ANUNCIOS : ROUTES.ANUNCIOS, icon: Megaphone, permission: 'anuncios.view', unreadBadge: true },
  ]
}

export const ADMIN_NAV: NavItem[] = [
  { label: 'Finanzas', href: ROUTES.ADMIN_FINANZAS, icon: Wallet, adminOnly: true },
  { label: 'Marketing ROI', href: ROUTES.ADMIN_MARKETING, icon: BarChart3, adminOnly: true },
  { label: 'Reparto comisiones', href: ROUTES.ADMIN_REPARTO, icon: Percent, adminOnly: true },
  { label: 'Desarrollos', href: ROUTES.ADMIN_DESARROLLOS, icon: Landmark, permission: 'desarrollos.view' },
  // Oculto: las unidades ahora se cargan desde cada Desarrollo ("Subir unidades por PDF").
  // La página /dashboard/admin/carga-masiva sigue existiendo; para volver a mostrarla, agregar aquí
  // { label: 'Carga Masiva', href: '/dashboard/admin/carga-masiva', icon: Upload, permission: 'carga_masiva.view' }.
  { label: 'Asesores', href: ROUTES.ADMIN_ASESORES, icon: Users, permission: 'asesores.view' },
  { label: 'Equipo de leads', href: ROUTES.ADMIN_EQUIPO_LEADS, icon: UserCheck, adminOnly: true },
  { label: 'Roles', href: ROUTES.ADMIN_ROLES, icon: Shield, adminOnly: true },
  { label: 'Columnas', href: ROUTES.ADMIN_COLUMNAS, icon: Columns3, permission: 'columnas.view' },
  { label: 'Webhooks', href: ROUTES.ADMIN_WEBHOOKS, icon: Webhook, permission: 'webhooks.view' },
  { label: 'API Keys', href: ROUTES.ADMIN_API_KEYS, icon: Key, permission: 'apikeys.view' },
]

/** Activo si es la ruta exacta o una subruta (p. ej. /admin/desarrollos/123). */
export function isNavActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}

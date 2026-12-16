import { Camera, ClipboardList, Contact, FileCheck, FileSignature, Globe, MessageCircle, Settings2, UserRound } from 'lucide-react'
import type { TabItem } from '@/components/ui/Tabs'
import { CAPTACION_TABS, type CaptacionTabId } from '@/lib/utils/constants-captacion'

const ICONOS: Record<CaptacionTabId, TabItem<CaptacionTabId>['icon']> = {
  info: UserRound,
  servicios: Settings2,
  documentos: FileCheck,
  contrato: FileSignature,
  grabacion: Camera,
  ficha: ClipboardList,
  publicacion: Globe,
  whatsapp: MessageCircle,
  whaapy: Contact,
}

export const TAB_INICIAL: CaptacionTabId = 'info'

/** Pestañas del modal de captación: todas disponibles siempre, en el orden que se quiera. */
export function tabsCaptacion(opts: { documentos?: number } = {}): TabItem<CaptacionTabId>[] {
  return CAPTACION_TABS.map((t) => ({
    id: t.id,
    label: t.label,
    icon: ICONOS[t.id],
    badge: t.id === 'documentos' ? opts.documentos || null : null,
  }))
}

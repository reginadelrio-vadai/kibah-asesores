import Link from 'next/link'
import { ArrowRight, type LucideIcon } from 'lucide-react'
import { NAV_PRONTO_LABEL, ROUTES } from '@/lib/utils/constants'
import { Pill } from '@/components/ui/Pill'

interface ComingSoonProps {
  icon: LucideIcon
  title: string
  text: string
}

/** Página de un módulo que todavía no está construido. */
export function ComingSoon({ icon: Icon, title, text }: ComingSoonProps) {
  return (
    <div className="kibah-card kibah-card-flat mx-auto mt-16 max-w-lg p-10 text-center">
      <Icon className="mx-auto mb-3 h-10 w-10 text-orange" strokeWidth={1.5} />
      <div className="mb-2">
        <Pill color="orange">{NAV_PRONTO_LABEL}</Pill>
      </div>
      <h1 className="text-xl font-bold text-text-primary">{title}</h1>
      <p className="mt-2 text-sm text-text-secondary">{text}</p>
      <Link href={ROUTES.PROPIEDADES} className="kibah-btn-primary mt-5">
        Ir a Propiedades
        <ArrowRight className="h-[15px] w-[15px]" strokeWidth={1.5} />
      </Link>
    </div>
  )
}

import { Home } from 'lucide-react'
import { ComingSoon } from '@/components/layout/ComingSoon'
import { MODULOS_PRONTO } from '@/lib/utils/constants'

export default function Page() {
  return <ComingSoon icon={Home} title={MODULOS_PRONTO.CAPTACION.title} text={MODULOS_PRONTO.CAPTACION.text} />
}

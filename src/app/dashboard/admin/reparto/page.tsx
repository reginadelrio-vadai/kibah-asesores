import { Percent } from 'lucide-react'
import { ComingSoon } from '@/components/layout/ComingSoon'
import { MODULOS_PRONTO } from '@/lib/utils/constants'

export default function Page() {
  return <ComingSoon icon={Percent} title={MODULOS_PRONTO.REPARTO.title} text={MODULOS_PRONTO.REPARTO.text} />
}

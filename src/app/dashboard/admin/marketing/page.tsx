import { BarChart3 } from 'lucide-react'
import { ComingSoon } from '@/components/layout/ComingSoon'
import { MODULOS_PRONTO } from '@/lib/utils/constants'

export default function Page() {
  return <ComingSoon icon={BarChart3} title={MODULOS_PRONTO.MARKETING.title} text={MODULOS_PRONTO.MARKETING.text} />
}

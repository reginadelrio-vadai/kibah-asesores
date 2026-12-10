import { Wallet } from 'lucide-react'
import { ComingSoon } from '@/components/layout/ComingSoon'
import { MODULOS_PRONTO } from '@/lib/utils/constants'

export default function Page() {
  return <ComingSoon icon={Wallet} title={MODULOS_PRONTO.FINANZAS.title} text={MODULOS_PRONTO.FINANZAS.text} />
}

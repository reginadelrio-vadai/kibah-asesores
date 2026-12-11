import { z } from 'zod'
import { MARKETING_PERIODOS } from '@/lib/utils/constants'
import { MARKETING_PERIODO_DEFAULT } from '@/lib/utils/constants-marketing'
import type { MarketingPeriodo } from '@/types/marketing'

const periodos = Object.keys(MARKETING_PERIODOS) as [MarketingPeriodo, ...MarketingPeriodo[]]

export const marketingQuerySchema = z.object({
  periodo: z.enum(periodos).default(MARKETING_PERIODO_DEFAULT as MarketingPeriodo),
})

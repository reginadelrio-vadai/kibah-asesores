import { Suspense } from 'react'
import { CaptacionView } from '@/components/captacion/CaptacionView'

export default function CaptacionPage() {
  return (
    <Suspense fallback={null}>
      <CaptacionView />
    </Suspense>
  )
}

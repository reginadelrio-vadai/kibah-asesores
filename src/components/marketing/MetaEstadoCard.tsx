import { AlertTriangle, PlugZap } from 'lucide-react'
import type { MetaEstado } from '@/types/marketing'

/** Aviso cuando Meta Ads no está conectado o falló; el embudo del CRM se sigue mostrando. */
export function MetaEstadoCard({ meta }: { meta: MetaEstado }) {
  if (meta.configurado && !meta.error) return null
  if (meta.error) {
    return (
      <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" strokeWidth={1.5} />
        <div>
          <div className="font-semibold">No se pudo leer Meta Ads</div>
          <p className="mt-0.5">{meta.error} Abajo se muestra solo el embudo del CRM.</p>
        </div>
      </div>
    )
  }
  return (
    <div className="kibah-card kibah-card-flat mb-5 flex items-start gap-3 p-4 text-sm">
      <PlugZap className="mt-0.5 h-5 w-5 flex-shrink-0 text-orange" strokeWidth={1.5} />
      <div className="text-text-secondary">
        <div className="font-semibold text-text-primary">Conecta la cuenta de pauta de Kibah</div>
        <p className="mt-1">Agrega estas variables en Vercel (Settings → Environment Variables) y vuelve a desplegar:</p>
        <ul className="mt-2 space-y-1">
          <li><code className="rounded bg-bg-secondary px-1.5 py-0.5 text-xs">META_ADS_ACCESS_TOKEN</code>: token de usuario del sistema (Business Manager) con permiso <b>ads_read</b>.</li>
          <li><code className="rounded bg-bg-secondary px-1.5 py-0.5 text-xs">META_ADS_ACCOUNT_ID</code>: ID de la cuenta publicitaria (act_XXXXXXXX).</li>
        </ul>
        <p className="mt-2">Mientras tanto se muestra el embudo del CRM. Para cruzar con Meta, captura en cada lead la campaña con el mismo nombre que en Ads.</p>
      </div>
    </div>
  )
}

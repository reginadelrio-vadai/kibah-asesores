'use client'

import { useEffect, useState } from 'react'
import { Loader2, Sparkles } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { MARKETING_PERIODOS } from '@/lib/utils/constants'
import { MARKETING_PERIODO_DEFAULT, MARKETING_PERIODO_LABELS } from '@/lib/utils/constants-marketing'
import type { MarketingAnalisis, MarketingPeriodo, MarketingResumen } from '@/types/marketing'
import { MarketingKpis } from './MarketingKpis'
import { CampaniasTabla } from './CampaniasTabla'
import { OrigenTabla } from './OrigenTabla'
import { MetaEstadoCard } from './MetaEstadoCard'
import { AnalisisPanel } from './AnalisisPanel'

const PERIODOS = Object.keys(MARKETING_PERIODOS) as MarketingPeriodo[]

export function MarketingView() {
  const [periodo, setPeriodo] = useState<MarketingPeriodo>(MARKETING_PERIODO_DEFAULT as MarketingPeriodo)
  const [data, setData] = useState<MarketingResumen | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(true)
  const [analisis, setAnalisis] = useState<MarketingAnalisis | null>(null)
  const [analizando, setAnalizando] = useState(false)
  const [errorAnalisis, setErrorAnalisis] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    apiFetch<{ data: MarketingResumen }>(`/api/marketing?periodo=${periodo}`)
      .then((r) => { if (vivo) { setData(r.data); setError(null) } })
      .catch((e: Error) => { if (vivo) setError(e.message) })
      .finally(() => { if (vivo) setCargando(false) })
    return () => { vivo = false }
  }, [periodo])

  const cambiarPeriodo = (p: MarketingPeriodo) => {
    setCargando(true)
    setAnalisis(null)
    setErrorAnalisis(null)
    setPeriodo(p)
  }

  const analizar = async () => {
    setAnalizando(true)
    setErrorAnalisis(null)
    try {
      const r = await apiFetch<{ data: MarketingAnalisis }>('/api/marketing/analisis', { method: 'POST', body: jsonBody({ periodo }) })
      setAnalisis(r.data)
    } catch (e) {
      setErrorAnalisis(e instanceof Error ? e.message : 'No se pudo analizar')
    } finally {
      setAnalizando(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Marketing ROI"
        subtitle={data ? `Inversión en Meta Ads contra leads, citas, apartados y comisión · ${data.desde} a ${data.hasta}` : 'Inversión en Meta Ads contra leads, citas, apartados y comisión'}
        actions={
          <>
            <select className="kibah-input !w-44" value={periodo} onChange={(e) => cambiarPeriodo(e.target.value as MarketingPeriodo)} aria-label="Periodo">
              {PERIODOS.map((p) => <option key={p} value={p}>{MARKETING_PERIODO_LABELS[p] ?? p}</option>)}
            </select>
            <button className="kibah-btn-primary" onClick={analizar} disabled={analizando || cargando || !data || data.filas.length === 0}>
              {analizando ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Sparkles className="h-4 w-4" strokeWidth={1.5} />}
              Analizar con Claude
            </button>
          </>
        }
      />

      {error && <p className="kibah-error mb-3">{error}</p>}
      {cargando ? (
        <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>
      ) : data && (
        <>
          <MetaEstadoCard meta={data.meta} />
          <MarketingKpis t={data.totales} />
          <AnalisisPanel analisis={analisis} cargando={analizando} error={errorAnalisis} />
          <h2 className="mb-2 text-sm font-semibold text-text-primary">Por campaña</h2>
          <CampaniasTabla filas={data.filas} />
          <h2 className="mb-2 mt-6 text-sm font-semibold text-text-primary">Por origen del lead</h2>
          <OrigenTabla filas={data.porOrigen} />
        </>
      )}
    </div>
  )
}

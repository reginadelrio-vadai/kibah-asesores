'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, CalendarClock, CalendarDays, CheckCircle2, Loader2, Plus } from 'lucide-react'
import { FinanzasKpis } from './FinanzasKpis'
import type { MiDiaFinanzas } from '@/types/finanzas'
import { PageHeader } from '@/components/ui/PageHeader'
import { Kpi } from '@/components/ui/Kpi'
import { Modal } from '@/components/ui/Modal'
import { TareaForm, type TareaFormInicial } from '@/components/tareas/TareaForm'
import { TareaItem } from '@/components/tareas/TareaItem'
import { LeadModal } from '@/components/leads/ficha/LeadModal'
import { useToast } from '@/hooks/useToast'
import { useLeadsCatalogos } from '@/hooks/useLeadsCatalogos'
import { apiFetch } from '@/lib/utils/api-client'
import { MI_DIA_DIAS_PROXIMOS, TAREA_ORIGEN } from '@/lib/utils/constants'
import type { LeadTareaConLead, Sugerencia } from '@/types/leads'
import { SugerenciasPanel } from './SugerenciasPanel'

interface MiDiaData {
  vencidas: LeadTareaConLead[]
  hoy: LeadTareaConLead[]
  proximas: LeadTareaConLead[]
  completadasHoy: number
  sugerencias: Sugerencia[]
  finanzas: MiDiaFinanzas | null
}

const TODOS = ''
const YO = 'yo'

export function MiDiaView() {
  const { catalogos, error: errCat } = useLeadsCatalogos()
  const [asesor, setAsesor] = useState(YO)
  const [data, setData] = useState<MiDiaData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [nueva, setNueva] = useState<TareaFormInicial | null>(null)
  const [leadAbierto, setLeadAbierto] = useState<string | null>(null)
  const { show, node } = useToast()

  useEffect(() => {
    let vivo = true
    apiFetch<MiDiaData>(`/api/mi-dia?asesor=${encodeURIComponent(asesor)}`)
      .then((d) => { if (vivo) { setData(d); setError(null) } })
      .catch((e: Error) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
  }, [asesor, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const changed = useCallback((aviso?: string) => { if (aviso) show(aviso, 'warning'); reload() }, [reload, show])

  if (errCat) return <p className="kibah-error">{errCat}</p>

  const verEquipo = !!catalogos?.isAdmin && asesor !== YO
  const grupo = (titulo: string, icon: React.ReactNode, tareas: LeadTareaConLead[], vencida: boolean, vacio: string) => (
    <section>
      <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-text-primary">{icon}{titulo} <span className="text-text-tertiary">({tareas.length})</span></h2>
      {tareas.length === 0 ? <p className="rounded-xl border border-dashed border-border-primary p-4 text-sm text-text-secondary">{vacio}</p> : (
        <div className="space-y-2">
          {tareas.map((t) => (
            <TareaItem key={t.id} tarea={t} vencida={vencida} mostrarAsesor={verEquipo} onChanged={changed} onError={(m) => show(m, 'error')} onOpenLead={setLeadAbierto} />
          ))}
        </div>
      )}
    </section>
  )

  return (
    <div>
      <PageHeader
        title="Mi Día"
        subtitle="Tus actividades vencidas, de hoy y de la semana, más sugerencias para no dejar a ningún lead sin seguimiento."
        actions={
          <>
            {catalogos?.isAdmin && (
              <select className="kibah-input !w-52" value={asesor} onChange={(e) => setAsesor(e.target.value)} aria-label="Asesor">
                <option value={YO}>Mis actividades</option>
                <option value={TODOS}>Todo el equipo</option>
                {catalogos.asesores.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
              </select>
            )}
            <button className="kibah-btn-primary" onClick={() => setNueva({})}><Plus className="h-4 w-4" strokeWidth={1.5} />Nueva actividad</button>
          </>
        }
      />

      {error && <p className="kibah-error mb-3">{error}</p>}
      {!data ? (
        <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Vencidas" value={data.vencidas.length} icon={AlertTriangle} tone="red" />
            <Kpi label="Para hoy" value={data.hoy.length} icon={CalendarClock} tone="orange" />
            <Kpi label={`Próximos ${MI_DIA_DIAS_PROXIMOS} días`} value={data.proximas.length} icon={CalendarDays} tone="navy" />
            <Kpi label="Completadas hoy" value={data.completadasHoy} icon={CheckCircle2} tone="green" />
          </div>
          {data.finanzas && <FinanzasKpis f={data.finanzas} equipo={!!catalogos?.isAdmin && asesor === TODOS} />}
          <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
            <div className="space-y-5">
              {grupo('Vencidas', <AlertTriangle className="h-4 w-4 text-red-500" strokeWidth={1.5} />, data.vencidas, true, 'Sin actividades vencidas.')}
              {grupo('Hoy', <CalendarClock className="h-4 w-4 text-orange" strokeWidth={1.5} />, data.hoy, false, 'Nada más para hoy.')}
              {grupo(`Próximos ${MI_DIA_DIAS_PROXIMOS} días`, <CalendarDays className="h-4 w-4 text-text-secondary" strokeWidth={1.5} />, data.proximas, false, 'Sin actividades esta semana.')}
            </div>
            <SugerenciasPanel
              sugerencias={data.sugerencias}
              onOpenLead={setLeadAbierto}
              onAgendar={(s) => setNueva({ titulo: s.titulo_sugerido, tipo: s.tipo_sugerido, origen: TAREA_ORIGEN.SUGERIDA, leadId: s.lead_id, leadNombre: s.lead_nombre })}
            />
          </div>
        </>
      )}

      {nueva && (
        <Modal title="Nueva actividad" subtitle={nueva.leadNombre ?? undefined} onClose={() => setNueva(null)}>
          <TareaForm
            leadId={nueva.leadId ?? undefined}
            inicial={nueva}
            onSaved={(_t, aviso) => { setNueva(null); show(aviso ?? 'Actividad agendada', aviso ? 'warning' : 'success'); reload() }}
            onError={(m) => show(m, 'error')}
            onCancel={() => setNueva(null)}
          />
        </Modal>
      )}
      {leadAbierto && catalogos && (
        <LeadModal key={leadAbierto} leadId={leadAbierto} catalogos={catalogos} onClose={() => setLeadAbierto(null)} onChanged={reload} toast={show} />
      )}
      {node}
    </div>
  )
}

'use client'

import { useCallback, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { KanbanSquare, List, Loader2, MessagesSquare, Plus } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { useToast } from '@/hooks/useToast'
import { useLeadsCatalogos } from '@/hooks/useLeadsCatalogos'
import { useLeadsBoard, type LeadsFiltrosState, type LeadsVista } from '@/hooks/useLeadsBoard'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { LeadsFiltros } from './LeadsFiltros'
import { LeadsKanban } from './LeadsKanban'
import { LeadsLista } from './LeadsLista'
import { LeadCreateModal } from './LeadCreateModal'
import { WhaapySyncButton } from './WhaapySyncButton'
import { LeadModal, parseLeadTab } from './ficha/LeadModal'
import { ConversacionesModal } from './ConversacionesModal'
import { formatMXNCorto } from '@/lib/utils/fechas'
import { LEAD_ETAPAS_CERRADAS } from '@/lib/utils/constants'

const FILTROS_VACIOS: LeadsFiltrosState = { q: '', etapa: '', asesor: '', chips: [] }

export function LeadsView() {
  const { catalogos, error: errCat } = useLeadsCatalogos()
  const [filtros, setFiltros] = useState<LeadsFiltrosState>(FILTROS_VACIOS)
  const [vista, setVista] = useState<LeadsVista>('kanban')
  const [creando, setCreando] = useState(false)
  const [conversaciones, setConversaciones] = useState(false)
  const board = useLeadsBoard(filtros, vista)
  const { show, node } = useToast()

  // El lead abierto vive en la URL (?lead=<id>) para poder abrirlo desde Mi Día.
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const abierto = searchParams.get('lead')
  const tabInicial = parseLeadTab(searchParams.get('tab'))
  const abrir = useCallback((id: string, tab?: string) => router.push(`${pathname}?lead=${id}${tab ? `&tab=${tab}` : ''}`, { scroll: false }), [router, pathname])
  const cerrar = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname])

  const mover = async (leadId: string, etapaId: string) => {
    board.moverLocal(leadId, etapaId)
    try {
      const r = await apiFetch<{ aviso?: string }>(`/api/leads/${leadId}`, { method: 'PATCH', body: jsonBody({ etapa_id: etapaId }) })
      if (r.aviso) show(r.aviso, 'warning')
    } catch (e) {
      show(e instanceof Error ? e.message : 'No se pudo mover', 'error')
    }
    board.reload()
  }

  if (errCat) return <p className="kibah-error">{errCat}</p>
  if (!catalogos) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>

  const totalKanban = board.columnas.reduce((a, c) => a + c.total, 0)
  const cerradas: readonly string[] = LEAD_ETAPAS_CERRADAS
  const valorPipeline = board.columnas.filter((c) => !cerradas.includes(c.etapa.id)).reduce((a, c) => a + c.valor, 0)
  const valorTxt = vista === 'kanban' && valorPipeline > 0 ? ` · ${formatMXNCorto(valorPipeline)} en pipeline` : ''

  return (
    <div>
      <PageHeader
        title="Leads"
        subtitle={`Pipeline · ${catalogos.etapas.length} etapas · ${vista === 'kanban' ? totalKanban : board.total} prospectos ${catalogos.isAdmin ? 'en total' : 'asignados a ti'}${valorTxt}`}
        actions={
          <>
            <div className="flex rounded-lg border border-border-primary p-0.5">
              <button className={`rounded-md px-2.5 py-1.5 ${vista === 'kanban' ? 'bg-orange text-white' : 'text-text-secondary'}`} onClick={() => setVista('kanban')} aria-label="Vista kanban"><KanbanSquare className="h-4 w-4" strokeWidth={1.5} /></button>
              <button className={`rounded-md px-2.5 py-1.5 ${vista === 'lista' ? 'bg-orange text-white' : 'text-text-secondary'}`} onClick={() => setVista('lista')} aria-label="Vista lista"><List className="h-4 w-4" strokeWidth={1.5} /></button>
            </div>
            {catalogos.whaapy && (
              <button className="kibah-btn-secondary" onClick={() => setConversaciones(true)}><MessagesSquare className="h-4 w-4" strokeWidth={1.5} />Ver conversaciones</button>
            )}
            {catalogos.isAdmin && catalogos.whaapy && <WhaapySyncButton onDone={board.reload} toast={show} />}
            <button className="kibah-btn-primary" onClick={() => setCreando(true)}><Plus className="h-4 w-4" strokeWidth={1.5} />Nuevo lead</button>
          </>
        }
      />
      <LeadsFiltros filtros={filtros} onChange={setFiltros} catalogos={catalogos} />

      {board.error && <p className="kibah-error mb-3">{board.error}</p>}
      {board.loading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>
      ) : vista === 'kanban' ? (
        <LeadsKanban columnas={board.columnas} mostrarAsesor={catalogos.isAdmin} onOpen={abrir} onMover={mover} onMas={board.masColumna} />
      ) : (
        <LeadsLista leads={board.lista} etapas={catalogos.etapas} total={board.total} hasMore={board.hasMoreLista} mostrarAsesor={catalogos.isAdmin} onOpen={abrir} onMas={board.masLista} />
      )}

      {creando && (
        <LeadCreateModal
          catalogos={catalogos}
          onClose={() => setCreando(false)}
          onError={(m) => show(m, 'error')}
          onCreated={(lead) => { setCreando(false); board.reload(); show('Lead creado'); abrir(lead.id) }}
        />
      )}
      {conversaciones && (
        <ConversacionesModal
          isAdmin={catalogos.isAdmin}
          onClose={() => setConversaciones(false)}
          onOpenLead={(id) => { setConversaciones(false); board.reload(); abrir(id, 'whatsapp') }}
          onError={(m) => show(m, 'error')}
        />
      )}
      {abierto && <LeadModal key={abierto} leadId={abierto} catalogos={catalogos} onClose={cerrar} onChanged={board.reload} toast={show} tabInicial={tabInicial} />}
      {node}
    </div>
  )
}

'use client'

import { useCallback, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { KanbanSquare, Loader2, MessagesSquare, Plus } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { useToast } from '@/hooks/useToast'
import { useLeadsCatalogos } from '@/hooks/useLeadsCatalogos'
import { useWhaapyAutoSync } from '@/hooks/useWhaapyAutoSync'
import { FILTROS_VACIOS, useLeadsBoard, type LeadsFiltrosState, type LeadsVista } from '@/hooks/useLeadsBoard'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { LeadsFiltros } from './LeadsFiltros'
import { LeadsKanban } from './LeadsKanban'
import { LeadsLista } from './LeadsLista'
import { LeadCreateModal } from './LeadCreateModal'
import { WhaapySyncButton } from './WhaapySyncButton'
import { LeadModal, parseLeadTab } from './ficha/LeadModal'
import { ConversacionesPanel } from './ConversacionesPanel'
import { formatMXNCorto } from '@/lib/utils/fechas'
import { LEAD_ESTADOS, LEAD_ETAPAS_CERRADAS } from '@/lib/utils/constants'
import type { LeadListItem } from '@/types/leads'


export function LeadsView() {
  const { catalogos, error: errCat } = useLeadsCatalogos()
  const [filtros, setFiltros] = useState<LeadsFiltrosState>(FILTROS_VACIOS)
  const [vista, setVista] = useState<LeadsVista>('kanban')
  const [creando, setCreando] = useState(false)
  // Con Whaapy, la vista de lista es la bandeja de conversaciones; sin Whaapy, la lista de leads.
  const chats = vista === 'lista' && !!catalogos?.whaapy
  const board = useLeadsBoard(filtros, chats ? 'kanban' : vista)
  const { show, node } = useToast()
  // Trae solos los contactos nuevos o modificados en Whaapy al entrar y cada 5 min.
  useWhaapyAutoSync(!!catalogos?.whaapy, board.reload)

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

  const abandonar = async (lead: LeadListItem, abandonado: boolean) => {
    // Con "Activos" o "Solo abandonados" la tarjeta deja de cumplir el filtro: se quita de inmediato.
    if (filtros.estado !== LEAD_ESTADOS.TODOS) board.quitarLocal(lead.id)
    try {
      await apiFetch(`/api/leads/${lead.id}/abandono`, { method: 'POST', body: jsonBody({ abandonado }) })
      show(abandonado ? `${lead.nombre} se fue a abandonados` : `${lead.nombre} se reactivó`)
    } catch (e) {
      show(e instanceof Error ? e.message : 'No se pudo guardar', 'error')
    }
    board.reload()
  }

  if (errCat) return <p className="kibah-error">{errCat}</p>
  if (!catalogos) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>

  const totalKanban = board.columnas.reduce((a, c) => a + c.total, 0)
  const cerradas: readonly string[] = LEAD_ETAPAS_CERRADAS
  const valorPipeline = board.columnas.filter((c) => !cerradas.includes(c.etapa.id)).reduce((a, c) => a + c.valor, 0)
  const asesorSel = catalogos.asesores.find((a) => a.id === filtros.asesor)
  const alcance = !catalogos.isAdmin || filtros.asesor === catalogos.userId ? 'asignados a ti' : asesorSel ? `de ${asesorSel.nombre}` : 'en total'
  const valorTxt = vista === 'kanban' && valorPipeline > 0 ? ` · ${formatMXNCorto(valorPipeline)} en pipeline` : ''

  return (
    <div>
      <PageHeader
        title="Leads"
        subtitle={chats ? 'Conversaciones de WhatsApp' : `Pipeline · ${catalogos.etapas.length} etapas · ${vista === 'kanban' ? totalKanban : board.total} prospectos ${alcance}${valorTxt}`}
        actions={
          <>
            <div className="flex rounded-lg border border-border-primary p-0.5">
              <button className={`rounded-md px-2.5 py-1.5 ${vista === 'kanban' ? 'bg-orange text-white' : 'text-text-secondary'}`} onClick={() => setVista('kanban')} aria-label="Vista kanban"><KanbanSquare className="h-4 w-4" strokeWidth={1.5} /></button>
              <button className={`rounded-md px-2.5 py-1.5 ${vista === 'lista' ? 'bg-orange text-white' : 'text-text-secondary'}`} onClick={() => setVista('lista')} aria-label="Vista conversaciones" title="Conversaciones"><MessagesSquare className="h-4 w-4" strokeWidth={1.5} /></button>
            </div>
            {catalogos.whaapy && <WhaapySyncButton onDone={board.reload} toast={show} soloMios={!catalogos.isAdmin} />}
            <button className="kibah-btn-primary" onClick={() => setCreando(true)}><Plus className="h-4 w-4" strokeWidth={1.5} />Nuevo lead</button>
          </>
        }
      />
      {!chats && <LeadsFiltros filtros={filtros} onChange={setFiltros} catalogos={catalogos} />}

      {!chats && board.error && <p className="kibah-error mb-3">{board.error}</p>}
      {chats ? (
        <ConversacionesPanel
          isAdmin={catalogos.isAdmin}
          onOpenLead={(id) => { board.reload(); abrir(id, 'whatsapp') }}
          onError={(m) => show(m, 'error')}
        />
      ) : board.loading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>
      ) : vista === 'kanban' ? (
        <LeadsKanban columnas={board.columnas} mostrarAsesor={catalogos.isAdmin} onOpen={abrir} onMover={mover} onMas={board.masColumna} onAbandonar={abandonar} />
      ) : (
        <LeadsLista leads={board.lista} etapas={catalogos.etapas} total={board.total} hasMore={board.hasMoreLista} mostrarAsesor={catalogos.isAdmin} onOpen={abrir} onMas={board.masLista} />
      )}

      {creando && (
        <LeadCreateModal
          catalogos={catalogos}
          onClose={() => setCreando(false)}
          onError={(m) => show(m, 'error')}
          onCreated={(lead, aviso) => { setCreando(false); board.reload(); show(aviso ?? 'Lead creado', aviso ? 'warning' : 'success'); abrir(lead.id) }}
        />
      )}
      {abierto && <LeadModal key={abierto} leadId={abierto} catalogos={catalogos} onClose={cerrar} onChanged={board.reload} toast={show} tabInicial={tabInicial} />}
      {node}
    </div>
  )
}

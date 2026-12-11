'use client'

import { useCallback, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { KanbanSquare, List, Loader2, Plus, Search } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { useToast } from '@/hooks/useToast'
import { useLeadsCatalogos } from '@/hooks/useLeadsCatalogos'
import { useCaptacionesBoard, type CaptacionFiltrosState, type CaptacionVista } from '@/hooks/useCaptacionesBoard'
import { CAPTACION_ESTATUS } from '@/lib/utils/constants'
import { CAPTACION_ESTATUS_LABELS } from '@/lib/utils/constants-captacion'
import { CaptacionKanban, CaptacionLista } from './CaptacionTablero'
import { CaptacionCreateModal } from './CaptacionCreateModal'
import { CaptacionSyncButton } from './CaptacionSyncButton'
import { CaptacionModal } from './CaptacionModal'

const FILTROS_INICIALES: CaptacionFiltrosState = { q: '', estatus: CAPTACION_ESTATUS.ACTIVA, asesor: '' }

export function CaptacionView() {
  const { catalogos, error: errCat } = useLeadsCatalogos()
  const [filtros, setFiltros] = useState<CaptacionFiltrosState>(FILTROS_INICIALES)
  const [vista, setVista] = useState<CaptacionVista>('kanban')
  const [creando, setCreando] = useState(false)
  const board = useCaptacionesBoard(filtros, vista)
  const { show, node } = useToast()

  // La captación abierta vive en la URL (?c=<id>) para poder compartir el link.
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const abierta = searchParams.get('c')
  const abrir = useCallback((id: string) => router.push(`${pathname}?c=${id}`, { scroll: false }), [router, pathname])
  const cerrar = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname])

  if (errCat) return <p className="kibah-error">{errCat}</p>
  if (!catalogos) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>

  const totalKanban = board.columnas.reduce((a, c) => a + c.total, 0)
  const set = (k: keyof CaptacionFiltrosState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setFiltros((f) => ({ ...f, [k]: e.target.value }))

  return (
    <div>
      <PageHeader
        title="Captación de propiedades"
        subtitle={`Manual de corretaje: del primer contacto con el propietario a la publicación · ${vista === 'kanban' ? totalKanban : board.total} ${catalogos.isAdmin ? 'en total' : 'asignadas a ti'}`}
        actions={
          <>
            <div className="flex rounded-lg border border-border-primary p-0.5">
              <button className={`rounded-md px-2.5 py-1.5 ${vista === 'kanban' ? 'bg-orange text-white' : 'text-text-secondary'}`} onClick={() => setVista('kanban')} aria-label="Vista kanban"><KanbanSquare className="h-4 w-4" strokeWidth={1.5} /></button>
              <button className={`rounded-md px-2.5 py-1.5 ${vista === 'lista' ? 'bg-orange text-white' : 'text-text-secondary'}`} onClick={() => setVista('lista')} aria-label="Vista lista"><List className="h-4 w-4" strokeWidth={1.5} /></button>
            </div>
            {catalogos.isAdmin && catalogos.whaapy && <CaptacionSyncButton onDone={board.reload} toast={show} />}
            <button className="kibah-btn-primary" onClick={() => setCreando(true)}><Plus className="h-4 w-4" strokeWidth={1.5} />Nueva captación</button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" strokeWidth={1.5} />
          <input className="kibah-input !pl-9" value={filtros.q} onChange={set('q')} placeholder="Buscar por propietario, teléfono, colonia o calle" />
        </div>
        <select className="kibah-input !w-44" value={filtros.estatus} onChange={set('estatus')} aria-label="Estatus">
          <option value="">Todos los estatus</option>
          {Object.values(CAPTACION_ESTATUS).map((s) => <option key={s} value={s}>{CAPTACION_ESTATUS_LABELS[s]}</option>)}
        </select>
        {catalogos.isAdmin && (
          <select className="kibah-input !w-48" value={filtros.asesor} onChange={set('asesor')} aria-label="Asesor">
            <option value="">Todos los asesores</option>
            {catalogos.asesores.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
          </select>
        )}
      </div>

      {board.error && <p className="kibah-error mb-3">{board.error}</p>}
      {board.loading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>
      ) : vista === 'kanban' ? (
        <CaptacionKanban columnas={board.columnas} mostrarAsesor={catalogos.isAdmin} onOpen={abrir} onMas={board.masColumna} />
      ) : (
        <CaptacionLista captaciones={board.lista} total={board.total} hasMore={board.hasMoreLista} mostrarAsesor={catalogos.isAdmin} onOpen={abrir} onMas={board.masLista} />
      )}

      {creando && (
        <CaptacionCreateModal
          catalogos={catalogos}
          onClose={() => setCreando(false)}
          onError={(m) => show(m, 'error')}
          onCreated={(c) => { setCreando(false); board.reload(); show('Captación creada'); abrir(c.id) }}
        />
      )}
      {abierta && <CaptacionModal key={abierta} captacionId={abierta} catalogos={catalogos} onClose={cerrar} onChanged={board.reload} toast={show} />}
      {node}
    </div>
  )
}

'use client'

import { useCallback, useEffect, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { KanbanSquare, List, Loader2, Plus, Search } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { useToast } from '@/hooks/useToast'
import { useLeadsCatalogos } from '@/hooks/useLeadsCatalogos'
import { useCaptacionResumen } from '@/hooks/useCaptacionResumen'
import { useCaptacionesBoard, type CaptacionFiltrosState, type CaptacionVista } from '@/hooks/useCaptacionesBoard'
import { CAPTACION_ESTATUS } from '@/lib/utils/constants'
import { CAPTACION_ESTATUS_LABELS } from '@/lib/utils/constants-captacion'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import type { Captacion } from '@/types/captacion'
import { CaptacionLista, CaptacionPipeline } from './CaptacionTablero'
import { CaptacionResumen } from './CaptacionResumen'
import { ActividadWhaapyModal } from './ActividadWhaapyModal'
import { CaptacionSyncButton } from './CaptacionSyncButton'
import { CaptacionModal } from './CaptacionModal'

const BORRADOR_KEY = 'kibah:captacion-borrador'
const FILTROS_INICIALES: CaptacionFiltrosState = { q: '', estatus: CAPTACION_ESTATUS.ACTIVA, asesor: '' }

export function CaptacionView() {
  const { catalogos, error: errCat } = useLeadsCatalogos()
  const [filtros, setFiltros] = useState<CaptacionFiltrosState>(FILTROS_INICIALES)
  const [vista, setVista] = useState<CaptacionVista>('pipeline')
  const [verActividad, setVerActividad] = useState(false)
  const [creando, setCreando] = useState(false)
  // Borrador de "Nueva captación": si se cierra sin tocar nada, se descarta.
  // Se guarda en sessionStorage para que sobreviva a una recarga con el modal abierto.
  const [borradorId, setBorradorIdState] = useState<string | null>(null)
  useEffect(() => { setBorradorIdState(sessionStorage.getItem(BORRADOR_KEY)) }, [])
  const setBorradorId = useCallback((id: string | null) => {
    if (id) sessionStorage.setItem(BORRADOR_KEY, id)
    else sessionStorage.removeItem(BORRADOR_KEY)
    setBorradorIdState(id)
  }, [])
  const board = useCaptacionesBoard(filtros, vista)
  // Los indicadores se recalculan cada vez que cambia algo en el tablero.
  const [version, setVersion] = useState(0)
  const resumen = useCaptacionResumen(filtros.asesor, version)
  const { reload: recargarBoard } = board
  const recargar = useCallback(() => { recargarBoard(); setVersion((v) => v + 1) }, [recargarBoard])
  const { show, node } = useToast()

  // La captación abierta vive en la URL (?c=<id>) para poder compartir el link.
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const abierta = searchParams.get('c')
  const abrir = useCallback((id: string) => router.push(`${pathname}?c=${id}`, { scroll: false }), [router, pathname])
  const cerrar = useCallback(() => {
    router.replace(pathname, { scroll: false })
    if (borradorId && borradorId === abierta) {
      setBorradorId(null)
      // El servidor solo lo borra si sigue intacto (sin cambios ni documentos).
      apiFetch(`/api/captaciones/${borradorId}?si_vacia=1`, { method: 'DELETE' }).then(recargar, recargar)
    }
  }, [router, pathname, borradorId, abierta, recargar, setBorradorId])

  /** "Nueva captación": crea el borrador y abre el modal con todas las pestañas libres. */
  const nueva = useCallback(async () => {
    setCreando(true)
    try {
      const r = await apiFetch<{ data: Captacion }>('/api/captaciones', { method: 'POST', body: jsonBody({}) })
      setBorradorId(r.data.id)
      abrir(r.data.id)
      recargar()
    } catch (e) {
      show(e instanceof Error ? e.message : 'No se pudo crear la captación', 'error')
    } finally {
      setCreando(false)
    }
  }, [abrir, show, recargar, setBorradorId])

  if (errCat) return <p className="kibah-error">{errCat}</p>
  if (!catalogos) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>

  const set = (k: keyof CaptacionFiltrosState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setFiltros((f) => ({ ...f, [k]: e.target.value }))

  return (
    <div>
      <PageHeader
        title="Captación de propiedades"
        subtitle={`Manual de corretaje: del primer contacto con el propietario a la publicación · ${vista === 'pipeline' ? board.columnas.reduce((a, c) => a + c.total, 0) : board.total} ${catalogos.isAdmin ? 'en total' : 'asignadas a ti'}`}
        actions={
          <>
            <div className="flex rounded-lg border border-border-primary p-0.5">
              <button className={`rounded-md px-2.5 py-1.5 ${vista === 'pipeline' ? 'bg-orange text-white' : 'text-text-secondary'}`} onClick={() => setVista('pipeline')} aria-label="Vista pipeline"><KanbanSquare className="h-4 w-4" strokeWidth={1.5} /></button>
              <button className={`rounded-md px-2.5 py-1.5 ${vista === 'lista' ? 'bg-orange text-white' : 'text-text-secondary'}`} onClick={() => setVista('lista')} aria-label="Vista lista"><List className="h-4 w-4" strokeWidth={1.5} /></button>
            </div>
            {catalogos.isAdmin && catalogos.whaapy && <CaptacionSyncButton onDone={recargar} toast={show} />}
            <button className="kibah-btn-primary" disabled={creando} onClick={nueva}>
              {creando ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Plus className="h-4 w-4" strokeWidth={1.5} />}Nueva captación
            </button>
          </>
        }
      />

      <CaptacionResumen resumen={resumen.resumen} error={resumen.error} onActividad={() => setVerActividad(true)} />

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
      ) : vista === 'pipeline' ? (
        <CaptacionPipeline
          columnas={board.columnas}
          mostrarAsesor={catalogos.isAdmin}
          onOpen={abrir}
          onMas={board.masColumna}
          onMover={async (id, etapa) => { if (await board.mover(id, etapa)) setVersion((v) => v + 1) }}
        />
      ) : (
        <CaptacionLista captaciones={board.lista} total={board.total} hasMore={board.hasMoreLista} mostrarAsesor={catalogos.isAdmin} onOpen={abrir} onMas={board.masLista} />
      )}

      {abierta && <CaptacionModal key={abierta} captacionId={abierta} catalogos={catalogos} onClose={cerrar} onChanged={recargar} toast={show} />}
      {verActividad && (
        <ActividadWhaapyModal
          actividad={resumen.actividad}
          hasMore={resumen.hasMoreActividad}
          onMas={resumen.masActividad}
          onOpen={(id) => { setVerActividad(false); abrir(id) }}
          onClose={() => setVerActividad(false)}
        />
      )}
      {node}
    </div>
  )
}

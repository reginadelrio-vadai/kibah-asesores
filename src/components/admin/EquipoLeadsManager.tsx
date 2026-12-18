'use client'

import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { useToast } from '@/hooks/useToast'
import { apiFetch, jsonBody } from '@/lib/utils/api-client'
import { DIRECTOR_LABEL, USER_ROLES } from '@/lib/utils/constants'
import type { MiembroEquipo } from '@/types/leads'

const ROL_LABEL: Record<string, string> = {
  [USER_ROLES.DIRECTOR]: DIRECTOR_LABEL,
  [USER_ROLES.GERENCIA]: 'Gerencia',
  [USER_ROLES.ASESOR]: 'Asesor',
}

/** Panel de Dirección: quién sale en las listas de asesores (filtros y asignación de Leads, Mi Día, Citas, Captación). */
export function EquipoLeadsManager() {
  const [miembros, setMiembros] = useState<MiembroEquipo[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState<string | null>(null)
  const { show, node } = useToast()

  useEffect(() => {
    apiFetch<{ data: MiembroEquipo[] }>('/api/admin/equipo-leads')
      .then((r) => setMiembros(r.data))
      .catch((e: Error) => setError(e.message))
  }, [])

  const cambiar = async (m: MiembroEquipo) => {
    const en_leads = !m.en_leads
    setGuardando(m.id)
    setMiembros((p) => p?.map((x) => (x.id === m.id ? { ...x, en_leads } : x)) ?? p)
    try {
      await apiFetch('/api/admin/equipo-leads', { method: 'PATCH', body: jsonBody({ id: m.id, en_leads }) })
      show(en_leads ? `${m.full_name ?? m.email} ya está en el sistema` : `${m.full_name ?? m.email} salió del sistema`)
    } catch (e) {
      setMiembros((p) => p?.map((x) => (x.id === m.id ? { ...x, en_leads: !en_leads } : x)) ?? p)
      show(e instanceof Error ? e.message : 'No se pudo guardar', 'error')
    } finally {
      setGuardando(null)
    }
  }

  const activos = miembros?.filter((m) => m.en_leads).length ?? 0

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Equipo de leads"
        subtitle={miembros ? `${activos} de ${miembros.length} usuarios en el sistema · solo ellos salen en las listas de asesores` : 'Quién sale en las listas de asesores'}
      />
      {error && <p className="kibah-error">{error}</p>}
      {!miembros && !error && <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-orange" strokeWidth={1.5} /></div>}
      {miembros && (
        <div className="kibah-card divide-y divide-border-primary !p-0">
          {miembros.map((m) => (
            <div key={m.id} className="flex items-center gap-4 px-5 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-text-primary">{m.full_name ?? 'Sin nombre'}</p>
                <p className="truncate text-xs text-text-tertiary">{m.email} · {ROL_LABEL[m.role ?? ''] ?? m.role}</p>
              </div>
              {guardando === m.id && <Loader2 className="h-4 w-4 animate-spin text-text-tertiary" strokeWidth={1.5} />}
              <button
                type="button"
                role="switch"
                aria-checked={m.en_leads}
                aria-label={`Meter a ${m.full_name ?? m.email} en el sistema`}
                disabled={guardando === m.id}
                onClick={() => cambiar(m)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${m.en_leads ? 'bg-orange' : 'bg-border-primary'}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${m.en_leads ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>
          ))}
        </div>
      )}
      {node}
    </div>
  )
}

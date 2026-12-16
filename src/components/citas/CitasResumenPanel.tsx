'use client'

import type { CitasResumen } from '@/types/citas'

/** % de asistencia: realizadas entre las que ya debieron ocurrir (realizadas + no asistió). */
function asistencia(realizada: number, noAsistio: number): string {
  const base = realizada + noAsistio
  return base ? `${Math.round((realizada / base) * 100)}%` : '—'
}

export function CitasResumenPanel({ resumen, porAsesor }: { resumen: CitasResumen; porAsesor: boolean }) {
  const t = resumen.totales
  const tarjetas: [string, string | number, string][] = [
    ['Citas', t.total, 'text-text-primary'],
    ['Realizadas', t.realizada, 'text-emerald-600 dark:text-emerald-400'],
    ['Agendadas', t.agendada, 'text-blue-600 dark:text-blue-400'],
    ['No asistió', t.no_asistio, 'text-amber-600 dark:text-amber-400'],
    ['Canceladas', t.cancelada, 'text-text-secondary'],
    ['Asistencia', asistencia(t.realizada, t.no_asistio), 'text-orange'],
  ]
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {tarjetas.map(([label, valor, color]) => (
          <div key={label} className="kibah-card p-4">
            <p className="kibah-label">{label}</p>
            <p className={`mt-1 text-2xl font-semibold tabular-nums ${color}`}>{valor}</p>
          </div>
        ))}
      </div>
      {porAsesor && (
        <div className="kibah-card overflow-x-auto p-0">
          <table className="kibah-table w-full">
            <thead>
              <tr><th>Asesor</th><th className="text-right">Citas</th><th className="text-right">Realizadas</th><th className="text-right">Agendadas</th><th className="text-right">No asistió</th><th className="text-right">Canceladas</th><th className="text-right">Asistencia</th></tr>
            </thead>
            <tbody>
              {resumen.porAsesor.length === 0 && <tr><td colSpan={7} className="py-6 text-center text-sm text-text-tertiary">Sin citas en este periodo.</td></tr>}
              {resumen.porAsesor.map((a) => (
                <tr key={a.asesor_id ?? 'sin'}>
                  <td>{a.asesor_nombre ?? 'Sin asesor'}</td>
                  <td className="text-right tabular-nums font-semibold">{a.total}</td>
                  <td className="text-right tabular-nums">{a.realizada}</td>
                  <td className="text-right tabular-nums">{a.agendada}</td>
                  <td className="text-right tabular-nums">{a.no_asistio}</td>
                  <td className="text-right tabular-nums">{a.cancelada}</td>
                  <td className="text-right tabular-nums">{asistencia(a.realizada, a.no_asistio)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

-- ============================================================================
-- 018 · Citas de los leads: se agendan desde la ficha (pestaña Citas) y se marcan como
--       realizada / no asistió / cancelada para medir cuántas citas tiene cada asesor.
-- Proyecto Supabase compartido: solo objetos con prefijo kibah_crm_. Idempotente.
-- RLS activo sin políticas (la app escribe con service role).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.kibah_crm_lead_citas (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  folio          bigint GENERATED ALWAYS AS IDENTITY UNIQUE,      -- para paginar por cursor
  lead_id        uuid NOT NULL REFERENCES public.kibah_crm_leads(id) ON DELETE CASCADE,
  asesor_id      uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  fecha_at       timestamptz NOT NULL,
  duracion_min   int  NOT NULL DEFAULT 60,
  modalidad      text NOT NULL,                                   -- Desarrollo | Showroom | Oficina | Videollamada | Otro
  lugar          text,
  desarrollo_id  bigint,                                          -- desarrollo (padre) que se visita, opcional
  estatus        text NOT NULL DEFAULT 'agendada',
  estatus_at     timestamptz,                                     -- cuándo se marcó realizada / no asistió / cancelada
  notas          text,
  created_by     uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.kibah_crm_lead_citas DROP CONSTRAINT IF EXISTS kibah_crm_lead_citas_estatus_chk;
ALTER TABLE public.kibah_crm_lead_citas ADD CONSTRAINT kibah_crm_lead_citas_estatus_chk
  CHECK (estatus IN ('agendada', 'realizada', 'no_asistio', 'cancelada'));

CREATE INDEX IF NOT EXISTS kibah_crm_lead_citas_lead_idx   ON public.kibah_crm_lead_citas (lead_id, fecha_at DESC);
CREATE INDEX IF NOT EXISTS kibah_crm_lead_citas_asesor_idx ON public.kibah_crm_lead_citas (asesor_id, fecha_at);
CREATE INDEX IF NOT EXISTS kibah_crm_lead_citas_fecha_idx  ON public.kibah_crm_lead_citas (fecha_at, estatus);

ALTER TABLE public.kibah_crm_lead_citas ENABLE ROW LEVEL SECURITY;

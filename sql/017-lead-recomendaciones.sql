-- ============================================================================
-- 017 · Recomendaciones de IA guardadas por lead: se muestran al volver a abrir la ficha
--       sin llamar otra vez a la IA (no gasta tokens). Solo se recalculan con "Volver a buscar"
--       o cuando cambió el formulario de presupuesto (columna `perfil`).
-- Proyecto Supabase compartido: solo objetos con prefijo kibah_crm_. Idempotente.
-- RLS activo sin políticas (la app escribe con service role).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.kibah_crm_lead_recomendaciones (
  lead_id     uuid PRIMARY KEY REFERENCES public.kibah_crm_leads(id) ON DELETE CASCADE,
  data        jsonb NOT NULL DEFAULT '[]'::jsonb,   -- Recomendacion[] (desarrollo, % y razones)
  fuente      text  NOT NULL DEFAULT 'ia',          -- ia | reglas
  perfil      text  NOT NULL,                       -- firma del formulario con el que se calcularon
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.kibah_crm_lead_recomendaciones ENABLE ROW LEVEL SECURITY;

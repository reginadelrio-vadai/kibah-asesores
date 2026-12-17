-- ============================================================================
-- 021 · Filtro de leads abandonados en el valor del pipeline.
-- Un lead está abandonado si sus tags de Whaapy (columna campana) incluyen
-- alguna variante de "abandon" (abandoned, abandonado, abandonar…).
-- kibah_crm_pipeline_resumen recibe p_estado: 'activos' | 'abandonados' | 'todos'.
-- El default 'todos' deja igual a quien la llama sin p_estado (Mi Día).
-- Solo toca la función kibah_crm_pipeline_resumen. Idempotente.
-- ============================================================================
BEGIN;

DROP FUNCTION IF EXISTS public.kibah_crm_pipeline_resumen(uuid);

CREATE OR REPLACE FUNCTION public.kibah_crm_pipeline_resumen(p_asesor uuid DEFAULT NULL, p_estado text DEFAULT 'todos')
RETURNS TABLE (etapa_id text, leads bigint, valor numeric)
LANGUAGE sql STABLE
AS $$
  SELECT l.etapa_id, count(*), coalesce(sum(coalesce(l.valor, l.presupuesto, 0)), 0)
  FROM public.kibah_crm_leads l
  WHERE (p_asesor IS NULL OR l.asesor_id = p_asesor)
    AND (
      p_estado = 'todos'
      OR (p_estado = 'abandonados' AND l.campana ILIKE '%abandon%')
      OR (p_estado = 'activos' AND (l.campana IS NULL OR l.campana NOT ILIKE '%abandon%'))
    )
  GROUP BY l.etapa_id;
$$;
REVOKE ALL ON FUNCTION public.kibah_crm_pipeline_resumen(uuid, text) FROM PUBLIC, anon, authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';

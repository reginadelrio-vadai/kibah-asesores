-- ============================================================================
-- 020 · "Compra Largo Plazo" se muestra justo después de Remarketing.
-- El orden visual es del CRM: la sincronización con Whaapy ya no lo sobrescribe
-- (solo lo pone al crear etapas nuevas). Correr DESPUÉS del deploy de ese cambio.
-- Solo toca kibah_crm_lead_etapas. Idempotente.
-- ============================================================================
UPDATE public.kibah_crm_lead_etapas
SET orden = orden + 1, updated_at = now()
WHERE id <> 'largo_plazo' AND orden >= 1
  AND (SELECT orden FROM public.kibah_crm_lead_etapas WHERE id = 'largo_plazo') <> 1;

UPDATE public.kibah_crm_lead_etapas SET orden = 1, updated_at = now() WHERE id = 'largo_plazo';

-- ============================================================================
-- 022 · Equipo de leads: quién sale en las listas de asesores del CRM.
-- Dirección/Gerencia lo prende o apaga en /dashboard/admin/equipo-leads.
-- Se arranca con Julio, Jessica, Jair, Iñaki y Roberto (pedido 2026-12-18).
-- Solo agrega una columna a profiles. Idempotente.
-- ============================================================================
BEGIN;

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS en_leads boolean NOT NULL DEFAULT false;

UPDATE public.profiles SET en_leads = true
WHERE lower(email) IN (
  'julio.roldan@kibah.com.mx',
  'jessica.badillo@kibah.com.mx',
  'jair.mendez@kibah.com.mx',
  'inaki.gonzalez@kibah.com.mx',
  'admin@kibah.com.mx'
);

COMMIT;

-- ============================================================================
-- 019 · Citas: id del evento en Google Calendar del asesor (recordatorio de la cita).
-- Proyecto Supabase compartido: solo toca kibah_crm_lead_citas. Idempotente.
-- ============================================================================
ALTER TABLE public.kibah_crm_lead_citas ADD COLUMN IF NOT EXISTS google_event_id text;

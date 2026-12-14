-- ============================================================================
-- 015 · Captación: campos de la "Solicitud de información" (pestaña 1-2) y datos
--       para llenar el contrato de corretaje (pestaña 6).
-- Proyecto Supabase compartido: solo toca kibah_crm_captaciones. Idempotente.
-- Todo es opcional: en Captación nada es obligatorio.
-- ============================================================================

-- ── Solicitud de información ────────────────────────────────────────────────
ALTER TABLE public.kibah_crm_captaciones
  ADD COLUMN IF NOT EXISTS estado                text,
  ADD COLUMN IF NOT EXISTS codigo_postal         text,
  ADD COLUMN IF NOT EXISTS zona                  text,
  ADD COLUMN IF NOT EXISTS horario_contacto      text,
  ADD COLUMN IF NOT EXISTS superficie_construida numeric,
  ADD COLUMN IF NOT EXISTS m2_habitables         numeric,
  ADD COLUMN IF NOT EXISTS m2_balcon             numeric,
  ADD COLUMN IF NOT EXISTS m2_terraza            numeric,
  ADD COLUMN IF NOT EXISTS recamaras             numeric,
  ADD COLUMN IF NOT EXISTS banos                 numeric,
  ADD COLUMN IF NOT EXISTS estacionamientos      numeric,
  ADD COLUMN IF NOT EXISTS bodegas               numeric,
  ADD COLUMN IF NOT EXISTS niveles               numeric,
  ADD COLUMN IF NOT EXISTS orientacion           text,
  ADD COLUMN IF NOT EXISTS antiguedad_anos       numeric,
  ADD COLUMN IF NOT EXISTS cuarto_servicio       boolean,
  ADD COLUMN IF NOT EXISTS adicionales           text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS precio_renta          numeric;

-- ── Datos del contrato de corretaje ─────────────────────────────────────────
ALTER TABLE public.kibah_crm_captaciones
  ADD COLUMN IF NOT EXISTS tipo_persona          text,      -- física | moral
  ADD COLUMN IF NOT EXISTS rfc_propietario       text,
  ADD COLUMN IF NOT EXISTS domicilio_propietario text,
  ADD COLUMN IF NOT EXISTS representante         text,
  ADD COLUMN IF NOT EXISTS datos_registrales     text,
  ADD COLUMN IF NOT EXISTS cuenta_predial        text,
  ADD COLUMN IF NOT EXISTS vigencia_meses        int,
  ADD COLUMN IF NOT EXISTS periodicidad_informes text,
  ADD COLUMN IF NOT EXISTS contrato_checklist    jsonb NOT NULL DEFAULT '{}'::jsonb; -- 7 pasos del manual (paso 6)

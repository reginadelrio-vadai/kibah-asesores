-- ============================================================================
-- 014 · Captación: etapa del pipeline y actividad de Whaapy (quién etiquetó a quién).
-- Proyecto Supabase compartido: solo objetos con prefijo kibah_crm_.
-- Idempotente. RLS activo sin políticas (la app escribe con service role).
-- ============================================================================

-- ── Etapa del pipeline (independiente de las pestañas del modal) ────────────
ALTER TABLE public.kibah_crm_captaciones ADD COLUMN IF NOT EXISTS etapa text NOT NULL DEFAULT 'prospecto';
ALTER TABLE public.kibah_crm_captaciones ADD COLUMN IF NOT EXISTS etapa_cambiada_at timestamptz;

ALTER TABLE public.kibah_crm_captaciones DROP CONSTRAINT IF EXISTS kibah_crm_captaciones_etapa_chk;
ALTER TABLE public.kibah_crm_captaciones ADD CONSTRAINT kibah_crm_captaciones_etapa_chk CHECK (etapa IN (
  'prospecto', 'primer_contacto', 'presentacion_servicios', 'modalidad_comision', 'documentacion',
  'contrato_corretaje', 'grabacion_contenido', 'integracion_informacion', 'alta_crm_web', 'lista_comercializar'
));
CREATE INDEX IF NOT EXISTS kibah_crm_captaciones_etapa_idx ON public.kibah_crm_captaciones (etapa, estatus);

-- ── Actividad de Whaapy: cada vez que alguien pone el tag #captacion ────────
CREATE TABLE IF NOT EXISTS public.kibah_crm_captacion_actividad (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  captacion_id       uuid REFERENCES public.kibah_crm_captaciones(id) ON DELETE SET NULL,
  whaapy_contact_id  text NOT NULL,
  contacto_nombre    text,
  telefono           text,
  tag                text NOT NULL,
  whaapy_usuario_id  text,          -- updated_by del webhook contact.updated
  usuario_nombre     text,          -- resuelto con GET /team/v1; null = sincronización manual
  ocurrido_at        timestamptz NOT NULL DEFAULT now(),
  created_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kibah_crm_captacion_actividad_fecha_idx ON public.kibah_crm_captacion_actividad (ocurrido_at DESC);
CREATE INDEX IF NOT EXISTS kibah_crm_captacion_actividad_contacto_idx ON public.kibah_crm_captacion_actividad (whaapy_contact_id);

ALTER TABLE public.kibah_crm_captacion_actividad ENABLE ROW LEVEL SECURITY;

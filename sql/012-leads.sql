-- ============================================================================
-- 012 · Leads, Mi Día, tareas, notas, propiedades ligadas y expediente
-- Proyecto Supabase compartido (ukgb...): solo crea objetos nuevos con prefijo kibah_crm_,
-- no toca tablas existentes. Idempotente (se puede correr 2 veces).
-- La app escribe con service role desde lib/dal; RLS queda activo sin políticas
-- para que nadie lea estas tablas directo con la anon key.
-- ============================================================================

-- ── Etapas del pipeline (mismas de Whaapy; se sincronizan por whaapy_stage_id) ──
CREATE TABLE IF NOT EXISTS public.kibah_crm_lead_etapas (
  id               text PRIMARY KEY,
  nombre           text NOT NULL,
  color            text NOT NULL DEFAULT '#94A3B8',
  orden            int  NOT NULL DEFAULT 0,
  whaapy_stage_id  text UNIQUE,
  -- Días sin actividad para avisar en Mi Día. NULL = esta etapa no genera aviso.
  alerta_dias      int,
  -- Actividad sugerida cuando el lead no tiene tareas pendientes en esta etapa.
  sugerencia       text,
  sugerencia_tipo  text,
  activa           boolean NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.kibah_crm_lead_etapas (id, nombre, color, orden, alerta_dias, sugerencia, sugerencia_tipo) VALUES
  ('remarketing',     'Remarketing',             '#94A3B8',  1, NULL, 'Enviar una opción nueva para reactivar el interés', 'WhatsApp'),
  ('nuevo',           'Nuevo Lead',              '#3B82F6',  2, 1,    'Llamar en los primeros 15 minutos y validar presupuesto', 'Llamada'),
  ('intento',         'Intento sin respuesta',   '#F59E0B',  3, 2,    'Segundo intento: llamada y mensaje de WhatsApp', 'Llamada'),
  ('llamada',         'Llamada contestada',      '#06B6D4',  4, 2,    'Perfilar: presupuesto, zona, recámaras y forma de pago', 'Llamada'),
  ('perfilado',       'Perfilado',               '#8B5CF6',  5, 3,    'Enviar PDF con 3 opciones que encajen con su presupuesto', 'WhatsApp'),
  ('seg_cita',        'Seguimiento para cita',   '#6366F1',  6, 3,    'Proponer dos horarios para visitar la propiedad favorita', 'WhatsApp'),
  ('cita_agendada',   'Cita agendada',           '#0EA5E9',  7, 2,    'Confirmar la cita un día antes', 'WhatsApp'),
  ('cita_concretada', 'Cita concretada',         '#14B8A6',  8, 2,    'Preguntar qué le pareció y enviar la carta propuesta', 'Llamada'),
  ('largo_plazo',     'Compra Largo Plazo',      '#A8A29E',  9, NULL, 'Compartir novedades de preventa cada mes', 'WhatsApp'),
  ('seg_cierre',      'Seguimiento para cierre', '#E8892B', 10, 3,    'Resolver objeciones y acordar fecha de apartado', 'Llamada'),
  ('apartado',        'Apartado',                '#22C55E', 11, 5,    'Pedir comprobante de apartado y documentos al expediente', 'Seguimiento'),
  ('firma',           'Firma de Contrato',       '#15803D', 12, NULL, NULL, NULL),
  ('brokers',         'Brokers',                 '#64748B', 13, NULL, NULL, NULL),
  ('asesores',        'Asesores',                '#475569', 14, NULL, NULL, NULL)
ON CONFLICT (id) DO NOTHING;

-- ── Leads ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.kibah_crm_leads (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Consecutivo para paginar por cursor.
  folio                  bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  nombre                 text NOT NULL,
  telefono               text,
  email                  text,
  etapa_id               text NOT NULL DEFAULT 'nuevo' REFERENCES public.kibah_crm_lead_etapas(id) ON UPDATE CASCADE,
  asesor_id              uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  -- Formulario de presupuesto (lo usa la IA para recomendar desarrollos).
  presupuesto            numeric,
  tiempo_compra          text,
  motivo                 text,
  zona                   text,
  recamaras              int,
  forma_pago             text,
  comentarios            text,
  origen                 text,
  campana                text,
  -- Whaapy
  whaapy_contact_id      text UNIQUE,
  whaapy_conversation_id text,
  no_leido               boolean NOT NULL DEFAULT false,
  ultimo_mensaje_at      timestamptz,
  -- Seguimiento
  etapa_cambiada_at      timestamptz NOT NULL DEFAULT now(),
  ultima_actividad_at    timestamptz NOT NULL DEFAULT now(),
  created_by             uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kibah_crm_leads_asesor_idx    ON public.kibah_crm_leads (asesor_id);
CREATE INDEX IF NOT EXISTS kibah_crm_leads_etapa_idx     ON public.kibah_crm_leads (etapa_id);
CREATE INDEX IF NOT EXISTS kibah_crm_leads_actividad_idx ON public.kibah_crm_leads (ultima_actividad_at);
CREATE INDEX IF NOT EXISTS kibah_crm_leads_telefono_idx  ON public.kibah_crm_leads (telefono);

-- ── Tareas (alimentan Mi Día; opcionalmente con evento en Google Calendar) ──
CREATE TABLE IF NOT EXISTS public.kibah_crm_lead_tareas (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id             uuid REFERENCES public.kibah_crm_leads(id) ON DELETE CASCADE,
  asesor_id           uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  titulo              text NOT NULL,
  tipo                text NOT NULL,
  vence_at            timestamptz NOT NULL,
  duracion_min        int NOT NULL DEFAULT 30,
  recordatorio_google boolean NOT NULL DEFAULT false,
  google_event_id     text,
  completada          boolean NOT NULL DEFAULT false,
  completada_at       timestamptz,
  origen              text NOT NULL DEFAULT 'manual',
  descripcion         text,
  created_by          uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kibah_crm_lead_tareas_asesor_idx ON public.kibah_crm_lead_tareas (asesor_id, completada, vence_at);
CREATE INDEX IF NOT EXISTS kibah_crm_lead_tareas_lead_idx   ON public.kibah_crm_lead_tareas (lead_id);

-- ── Notas ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.kibah_crm_lead_notas (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id    uuid NOT NULL REFERENCES public.kibah_crm_leads(id) ON DELETE CASCADE,
  autor_id   uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  texto      text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kibah_crm_lead_notas_lead_idx ON public.kibah_crm_lead_notas (lead_id, created_at DESC);

-- ── Desarrollos (padres) ligados al lead ───────────────────────────────────
CREATE TABLE IF NOT EXISTS public.kibah_crm_lead_desarrollos (
  lead_id       uuid NOT NULL REFERENCES public.kibah_crm_leads(id) ON DELETE CASCADE,
  desarrollo_id bigint NOT NULL,
  origen        text NOT NULL DEFAULT 'manual',
  razon         text,
  created_by    uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (lead_id, desarrollo_id)
);

-- ── Expediente (archivos en Storage, bucket privado "kibah_crm_expedientes") ─────────
CREATE TABLE IF NOT EXISTS public.kibah_crm_lead_documentos (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id      uuid NOT NULL REFERENCES public.kibah_crm_leads(id) ON DELETE CASCADE,
  categoria    text NOT NULL DEFAULT 'otro',
  nombre       text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  mime_type    text,
  size_bytes   bigint,
  metadata     jsonb NOT NULL DEFAULT '{}'::jsonb,
  subido_por   uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kibah_crm_lead_documentos_lead_idx ON public.kibah_crm_lead_documentos (lead_id, created_at DESC);

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('kibah_crm_expedientes', 'kibah_crm_expedientes', false, 52428800)
ON CONFLICT (id) DO NOTHING;

-- ── Vista con contadores de tareas (filtros "vencidas", "sin tareas"...) ───
CREATE OR REPLACE VIEW public.kibah_crm_leads_view
WITH (security_invoker = true)
AS
SELECT
  l.*,
  p.full_name AS asesor_nombre,
  (SELECT count(*) FROM public.kibah_crm_lead_tareas t WHERE t.lead_id = l.id AND NOT t.completada)::int AS tareas_pendientes,
  (SELECT count(*) FROM public.kibah_crm_lead_tareas t WHERE t.lead_id = l.id AND NOT t.completada AND t.vence_at < now())::int AS tareas_vencidas,
  (SELECT min(t.vence_at) FROM public.kibah_crm_lead_tareas t WHERE t.lead_id = l.id AND NOT t.completada) AS proxima_tarea_at
FROM public.kibah_crm_leads l
LEFT JOIN public.profiles p ON p.id = l.asesor_id;

-- ── RLS: activo y sin políticas (solo service role) ────────────────────────
ALTER TABLE public.kibah_crm_lead_etapas     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kibah_crm_leads           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kibah_crm_lead_tareas     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kibah_crm_lead_notas      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kibah_crm_lead_desarrollos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kibah_crm_lead_documentos ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 013 · Valor en pipeline, Reparto de comisiones, Finanzas (operaciones y flujo)
--       y Captación de propiedades.
-- Proyecto Supabase compartido: solo objetos nuevos con prefijo kibah_crm_.
-- Idempotente. RLS activo sin políticas (la app escribe con service role).
-- ============================================================================

-- ── Valor del cliente en el pipeline ────────────────────────────────────────
ALTER TABLE public.kibah_crm_leads ADD COLUMN IF NOT EXISTS valor numeric;

-- La vista usa l.*: hay que recrearla para que incluya la columna nueva.
DROP VIEW IF EXISTS public.kibah_crm_leads_view;
CREATE VIEW public.kibah_crm_leads_view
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

-- Total de leads y valor por etapa (valor del cliente; si no hay, su presupuesto).
CREATE OR REPLACE FUNCTION public.kibah_crm_pipeline_resumen(p_asesor uuid DEFAULT NULL)
RETURNS TABLE (etapa_id text, leads bigint, valor numeric)
LANGUAGE sql STABLE
AS $$
  SELECT l.etapa_id, count(*), coalesce(sum(coalesce(l.valor, l.presupuesto, 0)), 0)
  FROM public.kibah_crm_leads l
  WHERE p_asesor IS NULL OR l.asesor_id = p_asesor
  GROUP BY l.etapa_id;
$$;
REVOKE ALL ON FUNCTION public.kibah_crm_pipeline_resumen(uuid) FROM PUBLIC, anon, authenticated;

-- ── Reparto de comisiones por desarrollo (padre de pagina_web_kibah) ────────
-- Porcentajes de asesor/director/captación son sobre la comisión total.
-- Lo que queda es de Kibah y se reparte entre socios (jsonb [{nombre, pct}]).
CREATE TABLE IF NOT EXISTS public.kibah_crm_reparto (
  desarrollo_id  bigint PRIMARY KEY,
  pct_comision   numeric,          -- NULL = usar "% Comisión" del desarrollo
  pct_asesor     numeric NOT NULL DEFAULT 0,
  pct_director   numeric NOT NULL DEFAULT 0,
  pct_captacion  numeric NOT NULL DEFAULT 0,
  socios         jsonb   NOT NULL DEFAULT '[]'::jsonb,
  esquema_cobro  text,
  notas          text,
  updated_by     uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

-- ── Operaciones (una por cliente que llega a Apartado) ──────────────────────
CREATE TABLE IF NOT EXISTS public.kibah_crm_operaciones (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  folio                bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  lead_id              uuid UNIQUE REFERENCES public.kibah_crm_leads(id) ON DELETE SET NULL,
  cliente              text NOT NULL,
  desarrollo_id        bigint,
  propiedad            text,
  id_propiedad         text,
  unidad               text,
  desarrollador        text,
  asesor_id            uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  captador_id          uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  director_nombre      text,
  valor_operacion      numeric NOT NULL DEFAULT 0,
  pct_comision         numeric NOT NULL DEFAULT 0,
  pct_asesor           numeric NOT NULL DEFAULT 0,
  pct_director         numeric NOT NULL DEFAULT 0,
  pct_captacion        numeric NOT NULL DEFAULT 0,
  socios               jsonb   NOT NULL DEFAULT '[]'::jsonb,
  esquema_cobro        text,
  fecha_apartado       date,
  fecha_entrega        date,
  fecha_cobro_estimada date,
  estatus              text NOT NULL DEFAULT 'pendiente',   -- pendiente | cobrada | cancelada
  cobrada_at           timestamptz,
  reparto_pagado       boolean NOT NULL DEFAULT false,
  reparto_pagado_at    timestamptz,
  notas                text,
  created_by           uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kibah_crm_operaciones_asesor_idx  ON public.kibah_crm_operaciones (asesor_id, estatus);
CREATE INDEX IF NOT EXISTS kibah_crm_operaciones_cobro_idx   ON public.kibah_crm_operaciones (fecha_cobro_estimada);

-- ── Flujo de efectivo: ingresos y gastos ────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.kibah_crm_movimientos (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  folio         bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  tipo          text NOT NULL,                         -- ingreso | gasto
  concepto      text NOT NULL,
  categoria     text,
  monto         numeric NOT NULL CHECK (monto >= 0),
  fecha         date NOT NULL DEFAULT current_date,
  estatus       text NOT NULL DEFAULT 'realizado',     -- realizado | programado
  operacion_id  uuid REFERENCES public.kibah_crm_operaciones(id) ON DELETE SET NULL,
  notas         text,
  created_by    uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kibah_crm_movimientos_fecha_idx ON public.kibah_crm_movimientos (fecha);

-- ── Captación de propiedades ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.kibah_crm_captaciones (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  folio                bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  paso                 int  NOT NULL DEFAULT 1,
  estatus              text NOT NULL DEFAULT 'activa',      -- activa | publicada | descartada
  asesor_id            uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  -- 1 · Origen
  origen               text,
  -- 2 · Primer contacto
  propietario          text NOT NULL,
  telefono             text,
  email                text,
  colonia              text,
  calle                text,
  alcaldia             text,
  precio_esperado      numeric,
  tipo_propiedad       text,
  operacion            text,                                -- venta | renta
  situacion            text,                                -- desocupada | habilitada | rentada
  caracteristicas      text,
  -- 3-4 · Servicios y modalidad
  servicios            text[] NOT NULL DEFAULT '{}',
  modalidad            text,                                -- exclusiva | cartera
  pct_comision         numeric,
  -- 6 · Contrato
  contrato_firmado_at  date,
  -- 7 · Sesión de grabación
  sesion_fecha         date,
  sesion_hora          time,
  sesion_checklist     jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- 8 · Ficha comercial (propiedad en base_kibah)
  id_propiedad         text,
  -- 9-10 · Alta y publicación
  alta_checklist       jsonb NOT NULL DEFAULT '{}'::jsonb,
  publicaciones        jsonb NOT NULL DEFAULT '{}'::jsonb,  -- {portal: url | ""}
  publicada_at         timestamptz,
  -- Whaapy
  whaapy_contact_id    text UNIQUE,
  whaapy_conversation_id text,
  notas                text,
  created_by           uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kibah_crm_captaciones_asesor_idx ON public.kibah_crm_captaciones (asesor_id, estatus);
CREATE INDEX IF NOT EXISTS kibah_crm_captaciones_tel_idx    ON public.kibah_crm_captaciones (telefono);

CREATE TABLE IF NOT EXISTS public.kibah_crm_captacion_documentos (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  captacion_id  uuid NOT NULL REFERENCES public.kibah_crm_captaciones(id) ON DELETE CASCADE,
  categoria     text NOT NULL DEFAULT 'otro',
  nombre        text NOT NULL,
  storage_path  text NOT NULL UNIQUE,
  mime_type     text,
  size_bytes    bigint,
  subido_por    uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kibah_crm_captacion_docs_idx ON public.kibah_crm_captacion_documentos (captacion_id, created_at DESC);

-- ── RLS ─────────────────────────────────────────────────────────────────────
ALTER TABLE public.kibah_crm_reparto              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kibah_crm_operaciones          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kibah_crm_movimientos          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kibah_crm_captaciones          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kibah_crm_captacion_documentos ENABLE ROW LEVEL SECURITY;

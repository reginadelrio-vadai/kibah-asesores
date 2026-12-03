-- ============================================================
-- 011 — Historial de cambios de propiedades/unidades (quién cambió qué)
--        + permiso de editar y eliminar propiedades para todos los roles
--
-- Seguro de correr más de una vez. Solo crea una tabla nueva de este CRM
-- y actualiza la tabla roles de este CRM; no toca base_kibah.
-- ============================================================

-- 1. Tabla de historial -------------------------------------------------
-- Sin llave foránea a base_kibah: el historial debe sobrevivir al borrado de la unidad.
CREATE TABLE IF NOT EXISTS public.historial_propiedades (
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  propiedad_id   BIGINT,                 -- base_kibah.id (NULL en cargas por PDF, que son por desarrollo)
  id_propiedad   TEXT,
  nombre_kibah   TEXT,                   -- liga con el desarrollo, como estaba al momento del cambio
  unidad         TEXT,
  torre          TEXT,                   -- "Nombre Desarrollador"
  accion         TEXT NOT NULL CHECK (accion IN ('crear', 'editar', 'eliminar', 'importar_pdf')),
  cambios        JSONB,                  -- editar: { "Columna": { "antes": ..., "despues": ... } }
  respaldo       JSONB,                  -- eliminar: la fila completa de base_kibah antes de borrarla
  resumen        TEXT,                   -- importar_pdf: "12 nuevas, 30 actualizadas"
  usuario_id     UUID,
  usuario_nombre TEXT,                   -- copia: se conserva aunque el usuario se elimine
  usuario_email  TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_historial_propiedades_kibah
  ON public.historial_propiedades (lower(nombre_kibah), id DESC);
CREATE INDEX IF NOT EXISTS idx_historial_propiedades_propiedad
  ON public.historial_propiedades (propiedad_id, id DESC);

-- RLS activo y SIN políticas: nadie lee ni escribe con la anon key ni con sesión de usuario.
-- El CRM entra solo desde el servidor con la service role, después de verificar permisos.
ALTER TABLE public.historial_propiedades ENABLE ROW LEVEL SECURITY;

-- 2. Editar y eliminar propiedades para todos los roles -----------------
-- Después se puede apagar por rol en Admin > Roles. El rol admin siempre puede.
UPDATE public.roles
SET permissions = permissions || '{"propiedades.edit": true, "propiedades.delete": true}'::jsonb,
    updated_at  = now()
WHERE name <> 'admin';

-- Verificación
SELECT name, permissions->'propiedades.edit' AS editar, permissions->'propiedades.delete' AS eliminar,
       permissions->'desarrollos.view' AS ve_desarrollos
FROM public.roles ORDER BY name;

-- Para RESTAURAR una unidad borrada: su fila completa queda en "respaldo".
-- SELECT id, unidad, usuario_nombre, created_at, respaldo
-- FROM public.historial_propiedades WHERE accion = 'eliminar' ORDER BY id DESC;

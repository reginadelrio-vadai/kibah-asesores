-- ============================================================================
-- 016 · Captación → Whaapy: al insertar una captación (p. ej. desde la web) con teléfono,
--       avisa al CRM para que cree el contacto en Whaapy (tag captacion, etapa "Captación").
-- Proyecto Supabase compartido: solo crea objetos con prefijo kibah_crm_. Idempotente.
--
-- ANTES de correrlo, guardar el secreto en el Vault (mismo valor que CAPTACION_WEBHOOK_SECRET
-- en Vercel). Correr esto UNA sola vez, por separado, sin guardarlo en el repo:
--   select vault.create_secret('<valor>', 'kibah_crm_captacion_webhook_secret');
-- Para cambiarlo después:
--   select vault.update_secret(id, '<nuevo>') from vault.secrets where name = 'kibah_crm_captacion_webhook_secret';
-- ============================================================================

-- pg_net: peticiones HTTP asíncronas desde Postgres (no bloquea el INSERT).
CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE OR REPLACE FUNCTION public.kibah_crm_captacion_a_whaapy()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_secret text;
BEGIN
  -- Sin teléfono o ya ligada a Whaapy (p. ej. creada desde el tag en Whaapy): nada que hacer.
  IF NEW.telefono IS NULL OR btrim(NEW.telefono) = '' OR NEW.whaapy_contact_id IS NOT NULL THEN
    RETURN NEW;
  END IF;

  SELECT decrypted_secret INTO v_secret
  FROM vault.decrypted_secrets
  WHERE name = 'kibah_crm_captacion_webhook_secret'
  LIMIT 1;
  IF v_secret IS NULL THEN
    RETURN NEW;
  END IF;

  PERFORM net.http_post(
    url := 'https://crm.kibah.com.mx/api/captaciones/whaapy-alta',
    body := jsonb_build_object('record', jsonb_build_object('id', NEW.id)),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-webhook-secret', v_secret),
    timeout_milliseconds := 10000
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Nunca impedir que la web guarde la captación; el botón "Sincronizar desde Whaapy" la manda después.
  RAISE WARNING 'kibah_crm_captacion_a_whaapy: %', SQLERRM;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.kibah_crm_captacion_a_whaapy() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS kibah_crm_captacion_a_whaapy ON public.kibah_crm_captaciones;
CREATE TRIGGER kibah_crm_captacion_a_whaapy
  AFTER INSERT ON public.kibah_crm_captaciones
  FOR EACH ROW EXECUTE FUNCTION public.kibah_crm_captacion_a_whaapy();

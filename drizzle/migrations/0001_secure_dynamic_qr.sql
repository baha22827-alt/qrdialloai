ALTER TABLE public.dynamic_qr ADD COLUMN scan_token uuid NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE public.dynamic_qr ALTER COLUMN slug SET DEFAULT replace(gen_random_uuid()::text, '-', '');
REVOKE ALL ON public.dynamic_qr FROM authenticated;
GRANT SELECT, DELETE ON public.dynamic_qr TO authenticated;
GRANT INSERT (name, destination), UPDATE (name, destination) ON public.dynamic_qr TO authenticated;
REVOKE EXECUTE ON FUNCTION public.register_scan(text) FROM anon, authenticated;
CREATE OR REPLACE FUNCTION public.register_scan_secure(p_slug text, p_token uuid)
RETURNS text LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
 UPDATE public.dynamic_qr SET scans = scans + 1 WHERE slug = p_slug AND scan_token = p_token RETURNING destination;
$$;
REVOKE ALL ON FUNCTION public.register_scan_secure(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_scan_secure(text, uuid) TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.validate_dynamic_destination() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
 IF length(NEW.destination) > 2048 OR NEW.destination !~ '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$' THEN
  RAISE EXCEPTION 'Invalid destination';
 END IF;
 IF length(NEW.name) > 100 OR length(trim(NEW.name)) = 0 THEN RAISE EXCEPTION 'Invalid name'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER dynamic_qr_validate BEFORE INSERT OR UPDATE OF name, destination ON public.dynamic_qr FOR EACH ROW EXECUTE FUNCTION public.validate_dynamic_destination();
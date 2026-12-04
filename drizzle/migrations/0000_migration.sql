CREATE TABLE public.dynamic_qr (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  slug text NOT NULL UNIQUE DEFAULT substr(replace(gen_random_uuid()::text,'-',''),1,8),
  name text NOT NULL DEFAULT 'Mon QR dynamique',
  destination text NOT NULL,
  scans integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.dynamic_qr TO authenticated;
GRANT ALL ON public.dynamic_qr TO service_role;
ALTER TABLE public.dynamic_qr ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own select" ON public.dynamic_qr FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "own insert" ON public.dynamic_qr FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "own update" ON public.dynamic_qr FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "own delete" ON public.dynamic_qr FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.register_scan(p_slug text)
RETURNS text LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.dynamic_qr SET scans = scans + 1 WHERE slug = p_slug RETURNING destination;
$$;
REVOKE ALL ON FUNCTION public.register_scan(text) FROM public;
GRANT EXECUTE ON FUNCTION public.register_scan(text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.touch_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER dynamic_qr_touch BEFORE UPDATE ON public.dynamic_qr FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
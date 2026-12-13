-- All role, order, payment, product, and settings records are accessed only
-- through the Edge Function after it validates the caller's Supabase session.
CREATE TABLE IF NOT EXISTS public.kv_store_6aa5e583 (
  key text PRIMARY KEY,
  value jsonb NOT NULL
);

ALTER TABLE IF EXISTS public.kv_store_6aa5e583 ENABLE ROW LEVEL SECURITY;

GRANT ALL ON TABLE public.kv_store_6aa5e583 TO service_role;
REVOKE ALL ON TABLE public.kv_store_6aa5e583 FROM anon;
REVOKE ALL ON TABLE public.kv_store_6aa5e583 FROM authenticated;

DROP POLICY IF EXISTS "anon_access" ON public.kv_store_6aa5e583;
DROP POLICY IF EXISTS "authenticated_access" ON public.kv_store_6aa5e583;

NOTIFY pgrst, 'reload schema';

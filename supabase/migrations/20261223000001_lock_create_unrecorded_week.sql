-- Lock create_unrecorded_week to the server.
--
-- The function is SECURITY DEFINER and has no access check of its own, and
-- Postgres lets everyone execute a new function by default. So anyone holding
-- the public browser key could call it through /rest/v1/rpc and add an empty
-- "unrecorded" week to any league. The app only ever calls it with the
-- service-role client (lib/fetchers.ts), so nobody else needs it.
REVOKE EXECUTE ON FUNCTION public.create_unrecorded_week(uuid, text, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_unrecorded_week(uuid, text, integer, text) TO service_role;

-- Pin the search path of the updated_at trigger function, like every other function here.
ALTER FUNCTION public.set_updated_at() SET search_path = public;

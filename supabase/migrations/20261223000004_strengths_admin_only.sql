-- Strength ratings are for league admins only.
--
-- Run this AFTER the app change in the same pull request is deployed: until
-- then the admin players list still calls get_player_stats_public as the
-- signed-in admin, and would lose its games-played counts.
--
-- The app reads players and weeks on the server with the service role and
-- hides strengths from everyone but admins (lib/fetchers.ts). These close the
-- ways round that through the data API.

-- 1. The stats functions return every player's rating. Server only.
REVOKE EXECUTE ON FUNCTION public.get_player_stats_public(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_player_stats_public(uuid) TO service_role;
REVOKE EXECUTE ON FUNCTION public.get_player_stats(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_player_stats(uuid) TO service_role;

-- 2. player_attributes holds the rating itself. "Admins manage
--    player_attributes" already lets admins read it; members no longer can.
--    The player_stats view runs as the caller, so it follows this rule too.
DROP POLICY IF EXISTS "Members read player_attributes" ON public.player_attributes;

-- 3. weeks.lineup_metadata remembers guests' strengths and each player's
--    rating as the team builder saw it. Nothing in the app reads weeks as a
--    signed-in member, so only admins may read the table directly.
DROP POLICY IF EXISTS "Game members read weeks" ON public.weeks;
CREATE POLICY "Admins read weeks" ON public.weeks
  FOR SELECT TO authenticated
  USING (is_game_admin(game_id));

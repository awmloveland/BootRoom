-- Tighten the row rules found loose in the December 2026 security review.

-- 1. Invites. Any member of a league could read its invite rows (tokens and
--    invitees' emails) and update them. A member could point an old invite at
--    themselves, set its role to admin, push its expiry forward and accept
--    it, making themselves an admin. Only admins create invites
--    (POST /api/invites), so only admins may read or change them.
--    accept_game_invite and preview_invite are SECURITY DEFINER and read the
--    table themselves, so accepting an invite is unaffected.
DROP POLICY IF EXISTS "Members read game_invites" ON public.game_invites;
DROP POLICY IF EXISTS "Members update invites" ON public.game_invites;

CREATE POLICY "Admins read game_invites" ON public.game_invites
  FOR SELECT TO authenticated
  USING (is_game_admin(game_id));

CREATE POLICY "Admins update invites" ON public.game_invites
  FOR UPDATE TO authenticated
  USING (is_game_admin(game_id))
  WITH CHECK (invited_by = auth.uid() AND is_game_admin(game_id));

-- 2. Config. Any member could add a league's config row, which sets the
--    points for a win, draw and loss in the stats functions. The app never
--    writes this table, so keep the door for admins only.
DROP POLICY IF EXISTS "Game members insert config" ON public.config;

CREATE POLICY "Admins insert config" ON public.config
  FOR INSERT TO authenticated
  WITH CHECK (is_game_admin(game_id));

-- 3. is_game_member(p_game_id, p_user_id) let anyone ask whether another user
--    belongs to a league by passing their id. Every policy and function calls
--    the one-argument form, so always check the caller, as is_game_admin does
--    (see 20261117000001). The signature stays because policies are bound to it.
CREATE OR REPLACE FUNCTION public.is_game_member(
  p_game_id uuid,
  p_user_id uuid DEFAULT auth.uid()
)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM game_members
    WHERE game_id = p_game_id AND user_id = auth.uid()
  );
$$;

-- 4. Two functions left over from the old public-results switch. They read a
--    games column that no longer exists, so they only ever fail, and the app
--    does not call them. join_public_league would add the caller to any league
--    if that column ever came back, so remove both.
DROP FUNCTION IF EXISTS public.join_public_league(uuid);
DROP FUNCTION IF EXISTS public.get_public_weeks(uuid);

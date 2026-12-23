-- Close the ways an account could plant another user's id in a league it
-- admins, or rewrite stored email addresses. Found in the December 2026 review.
--
-- get_league_members and get_player_claims return profiles.email for every
-- user id attached to a league. Anyone can create a league and admin it, so
-- any way for an admin to attach an arbitrary user id is a way to read that
-- user's email.

-- 1. game_members. Members are only ever added by SECURITY DEFINER functions
--    (create_game, accept_game_invite, review_join_request and the approvals),
--    never by a direct insert, so the insert policy only served the attack.
DROP POLICY IF EXISTS "Admins add members" ON public.game_members;

--    A member needs their own row; only admins need the whole list.
DROP POLICY IF EXISTS "Members read game_members" ON public.game_members;
CREATE POLICY "Members read own membership" ON public.game_members
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR is_game_admin(game_id));

-- 2. player_claims and game_join_requests. Reviews go through
--    review_player_claim, approve_player_claim, review_join_request and
--    approve_join_request, which are SECURITY DEFINER. The direct update
--    policies let an admin rewrite any column, user_id and email included.
DROP POLICY IF EXISTS "Admins update claims" ON public.player_claims;
DROP POLICY IF EXISTS "Admins update join request status" ON public.game_join_requests;

-- 3. assign_player_link linked any user id to a player. Require a member.
CREATE OR REPLACE FUNCTION public.assign_player_link(p_game_id uuid, p_user_id uuid, p_player_name text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_game_admin(p_game_id) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM game_members WHERE game_id = p_game_id AND user_id = p_user_id
  ) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  INSERT INTO player_claims (game_id, user_id, player_name, status, reviewed_by)
  VALUES (p_game_id, p_user_id, p_player_name, 'approved', auth.uid())
  ON CONFLICT (game_id, user_id) DO UPDATE
    SET player_name         = EXCLUDED.player_name,
        admin_override_name = NULL,
        status              = 'approved',
        reviewed_by         = EXCLUDED.reviewed_by,
        updated_at          = now();
END;
$$;

-- 4. profiles. A user could set their own profile's email (and id) to
--    anything. Profiles are created by claim_profile (SECURITY DEFINER) from
--    the sign-in address; the app only ever edits the names.
DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
REVOKE INSERT, UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (display_name, first_name, last_name) ON public.profiles TO authenticated;

-- 5. games. An admin could write any column through the data API, such as
--    created_by and fee_per_player, skipping the routes' checks. The app
--    edits these five as the admin; fees and creation use the server.
REVOKE INSERT, UPDATE ON public.games FROM anon, authenticated;
GRANT UPDATE (name, location, day, kickoff_time, bio) ON public.games TO authenticated;

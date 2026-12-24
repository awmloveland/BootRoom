-- claim_profile read only the names the email sign-up form sends. Google sends
-- full_name/name (and sometimes given_name/family_name), and the iOS app saves
-- Apple's name as full_name. Read those too. Same function otherwise; only new
-- profiles are written. Safe to run twice.
CREATE OR REPLACE FUNCTION public.claim_profile()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta jsonb;
  full_text text;
  first_text text;
  last_text text;
BEGIN
  meta := COALESCE(auth.jwt()->'user_metadata', '{}'::jsonb);
  full_text := nullif(trim(COALESCE(meta->>'full_name', meta->>'name', auth.jwt()->>'name', '')), '');
  first_text := COALESCE(
    nullif(trim(meta->>'first_name'), ''),
    nullif(trim(meta->>'given_name'), ''),
    split_part(full_text, ' ', 1)
  );
  last_text := COALESCE(
    nullif(trim(meta->>'last_name'), ''),
    nullif(trim(meta->>'family_name'), ''),
    nullif(trim(substr(full_text, length(split_part(full_text, ' ', 1)) + 1)), '')
  );

  INSERT INTO profiles (id, email, display_name, first_name, last_name)
  SELECT auth.uid(), auth.email(),
         COALESCE(nullif(trim(meta->>'display_name'), ''), full_text, split_part(auth.email(), '@', 1)),
         first_text, last_text
  WHERE auth.uid() IS NOT NULL
    AND auth.email() IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid())
  ON CONFLICT (id) DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_profile() TO authenticated;

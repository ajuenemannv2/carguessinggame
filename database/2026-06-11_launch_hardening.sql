-- Launch hardening (applied to production 2026-06-11 via Supabase MCP; kept here for the record)

-- 1) leaderboard view: respect querier's RLS (underlying tables are public-read; behavior unchanged)
ALTER VIEW public.leaderboard SET (security_invoker = on);

-- 2) trigger function should not be callable via the REST API
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- 3) anti-cheat: get_daily_car only answers for today +/- 1 day (timezone skew allowance),
--    instead of generating/revealing the answer for any arbitrary future date
CREATE OR REPLACE FUNCTION public.get_daily_car(d date DEFAULT CURRENT_DATE)
 RETURNS SETOF cars
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  picked UUID;
  total INTEGER;
  idx INTEGER;
BEGIN
  IF d < CURRENT_DATE - 1 OR d > CURRENT_DATE + 1 THEN
    RAISE EXCEPTION 'date out of range';
  END IF;
  SELECT car_id INTO picked FROM daily_selection WHERE date = d;
  IF picked IS NULL THEN
    SELECT count(*) INTO total FROM cars;
    idx := (('x' || substr(md5(d::text || 'wheels-of-fortune'), 1, 8))::bit(32)::bigint % total)::int;
    SELECT id INTO picked FROM cars ORDER BY id OFFSET idx LIMIT 1;
    INSERT INTO daily_selection (date, car_id, brand)
      SELECT d, id, brand FROM cars WHERE id = picked
      ON CONFLICT (date) DO NOTHING;
    SELECT car_id INTO picked FROM daily_selection WHERE date = d;
  END IF;
  RETURN QUERY SELECT * FROM cars WHERE id = picked;
END $function$;

-- 4) daily_selection direct reads: don't expose future answers
DROP POLICY IF EXISTS "Public read daily" ON public.daily_selection;
CREATE POLICY "Public read daily" ON public.daily_selection
  FOR SELECT USING (date <= CURRENT_DATE + 1);

-- 5) RLS perf: evaluate auth.uid() once per query, not per row
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE USING ((SELECT auth.uid()) = id);
DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = id);
DROP POLICY IF EXISTS results_insert_own ON public.game_results;
CREATE POLICY results_insert_own ON public.game_results
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS friends_read_own ON public.friends;
CREATE POLICY friends_read_own ON public.friends
  FOR SELECT USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS friends_insert_own ON public.friends;
CREATE POLICY friends_insert_own ON public.friends
  FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS friends_delete_own ON public.friends;
CREATE POLICY friends_delete_own ON public.friends
  FOR DELETE USING ((SELECT auth.uid()) = user_id);

-- 6) FK covering indexes
CREATE INDEX IF NOT EXISTS idx_daily_selection_car_id ON public.daily_selection (car_id);
CREATE INDEX IF NOT EXISTS idx_friends_friend_id ON public.friends (friend_id);

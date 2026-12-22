DROP POLICY IF EXISTS "Stories are public" ON public.stories;

CREATE POLICY "Signed-in users read published stories"
  ON public.stories
  FOR SELECT
  TO authenticated
  USING (published = true);
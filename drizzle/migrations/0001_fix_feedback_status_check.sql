DROP POLICY IF EXISTS "Authenticated submit feedback" ON public.screen_feedback;
CREATE POLICY "Authenticated submit feedback" ON public.screen_feedback
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() IS NOT NULL
  AND status = 'open'
  AND (author IS NULL OR length(author) <= 80)
  AND length(content) BETWEEN 1 AND 5000
  AND length(screen_key) <= 200
  AND length(screen_label) <= 300
  AND length(category) <= 50
);
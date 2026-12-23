-- One current choice per child and category. Existing wallets, awards and
-- purchases stay in coins_ledger and owned_collectibles. No starting credits.
CREATE TABLE public.storypros_outfit (
  child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  slot text NOT NULL CHECK (slot IN ('Tops','Shoes','Hats','Extras','Moves','Dances','Trails')),
  item_id text NOT NULL,
  PRIMARY KEY (child_id, slot)
);
ALTER TABLE public.storypros_outfit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.storypros_outfit FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.storypros_outfit TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.storypros_outfit TO service_role;
CREATE POLICY "Parents see their children's outfits" ON public.storypros_outfit FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.children c WHERE c.id = child_id AND c.profile_id = (SELECT auth.uid())));
--> statement-breakpoint
-- Only the authenticated app server supplies the account, catalogue price and
-- optional story requirements. Clients cannot pass a price to this function.
CREATE FUNCTION public.storypros_shop_checkout(
  p_parent uuid, p_child uuid, p_item text, p_slot text, p_price integer,
  p_confirmed boolean, p_stories text[]
) RETURNS TABLE (success boolean, balance integer)
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  cost integer := p_price;
BEGIN
  IF p_price IS NULL OR p_price < 0 OR p_item IS NULL OR p_item = '' THEN
    RAISE EXCEPTION 'Invalid shop item';
  END IF;
  -- Serialize purchases for one child, including purchases from another device.
  PERFORM 1 FROM public.children WHERE id = p_child AND profile_id = p_parent FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Child unavailable' USING ERRCODE = '42501';
  END IF;
  SELECT coalesce(sum(amount),0)::integer INTO balance FROM public.coins_ledger WHERE child_id = p_child;
  IF cost > 0 AND NOT EXISTS (
    SELECT 1 FROM public.owned_collectibles WHERE child_id = p_child AND collectible_id = p_item
  ) THEN
    IF p_item = 'outfit:storybookWings' AND cardinality(p_stories) > 0 AND NOT EXISTS (
      SELECT 1 FROM unnest(p_stories) AS needed(id) WHERE NOT EXISTS (
        SELECT 1 FROM public.story_completions sc WHERE sc.child_id = p_child AND sc.story_id = needed.id
      )
    ) THEN
      cost := 0;
    END IF;
    IF cost > 0 AND (p_confirmed IS NOT TRUE OR balance < cost) THEN
      RETURN QUERY SELECT false, balance;
      RETURN;
    END IF;
    INSERT INTO public.owned_collectibles (child_id, collectible_id) VALUES (p_child, p_item)
      ON CONFLICT (child_id, collectible_id) DO NOTHING;
    IF FOUND AND cost > 0 THEN
      INSERT INTO public.coins_ledger (child_id, amount, reason) VALUES (p_child, -cost, 'shop_purchase');
      balance := balance - cost;
    END IF;
  END IF;
  IF p_slot <> '' THEN
    INSERT INTO public.storypros_outfit (child_id, slot, item_id) VALUES (p_child, p_slot, p_item)
      ON CONFLICT (child_id, slot) DO UPDATE SET item_id = EXCLUDED.item_id;
  END IF;
  RETURN QUERY SELECT true, balance;
END;
$$;
REVOKE ALL ON FUNCTION public.storypros_shop_checkout(uuid,uuid,text,text,integer,boolean,text[])
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.storypros_shop_checkout(uuid,uuid,text,text,integer,boolean,text[])
  TO service_role;
NOTIFY pgrst, 'reload schema';

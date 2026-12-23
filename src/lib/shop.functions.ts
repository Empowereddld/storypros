import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { findOutfitItem, FINAL_ITEM } from "@/services/outfit";
import { getCatalog } from "@/services/collectibles";
import { getStoriesByLevel } from "@/services/stories";

// The browser sends an item key and the price it explicitly confirmed. Resolve
// the actual price, slot and any story requirement from the server catalogue.
export const shopCheckout = createServerFn({ method: "POST" })
  .middleware([attachSupabaseAuth, requireSupabaseAuth])
  .validator(
    z.object({
      childId: z.string().uuid(),
      key: z.string().max(80),
      confirmedPrice: z.number().int().min(0),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const outfit = findOutfitItem(data.key);
    const item =
      outfit ??
      getCatalog().find(
        (i) =>
          i.id === data.key && (i.category === "airplane_design" || i.category === "wallpaper"),
      );
    if (!item) throw new Error("Unknown shop item");
    const { data: result, error } = await supabaseAdmin
      .rpc("storypros_shop_checkout", {
        p_parent: context.userId,
        p_child: data.childId,
        p_item: data.key,
        p_slot: outfit?.slot ?? "",
        p_price: item.price,
        p_confirmed: data.confirmedPrice === item.price,
        p_stories: outfit?.id === FINAL_ITEM ? getStoriesByLevel(1).map((b) => b.id) : [],
      })
      .single();
    if (error || !result) throw new Error("Checkout unavailable");
    return result;
  });

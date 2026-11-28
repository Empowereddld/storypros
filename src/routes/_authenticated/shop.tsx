import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CollectibleShopScreen } from "@/components/empowered/CollectibleShopScreen";

export const Route = createFileRoute("/_authenticated/shop")({
  head: () => ({ meta: [
    {"title": "Collectible Shop | Story Pros"},
    {"name": "description", "content": "Browse planes, badges, and backgrounds in the Story Pros coin shop."},
    {"property": "og:title", "content": "Collectible Shop | Story Pros"},
    {"property": "og:description", "content": "Browse planes, badges, and backgrounds in the Story Pros coin shop."},
    {"property": "og:type", "content": "website"},
    {"name": "twitter:card", "content": "summary_large_image"},
  ] }),
  component: ShopPage,
});

function ShopPage() {
  const navigate = useNavigate();
  return <CollectibleShopScreen onClose={() => navigate({ to: "/home" })} />;
}

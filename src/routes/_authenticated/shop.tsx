import { RoomLoading } from "@/components/empowered/village/RoomLoading";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CollectibleShopScreen } from "@/components/empowered/CollectibleShopScreen";

export const Route = createFileRoute("/_authenticated/shop")({
  pendingComponent: RoomLoading,
  pendingMs: 220,
  pendingMinMs: 0,
  head: () => ({
    meta: [
      { title: "Village Shop | Story Pros" },
      {
        name: "description",
        content:
          "Try on clothes, practise moves and choose new looks for your Story Village avatar.",
      },
      { property: "og:title", content: "Village Shop | Story Pros" },
      {
        property: "og:description",
        content:
          "Try on clothes, practise moves and choose new looks for your Story Village avatar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopPage,
});

function ShopPage() {
  const navigate = useNavigate();
  return <CollectibleShopScreen onClose={() => navigate({ to: "/home" })} />;
}

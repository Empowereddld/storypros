import { enterRoom } from "@/components/empowered/village/useRoomEntrance";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CollectibleShopScreen } from "@/components/empowered/CollectibleShopScreen";

export const Route = createFileRoute("/_authenticated/shop")({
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
  return <CollectibleShopScreen onClose={() => enterRoom(() => navigate({ to: "/home" }))} />;
}

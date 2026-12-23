import { useAuth } from "@/contexts/AuthContext";
import { VillageShop } from "./boutique/VillageShop";

export function CollectibleShopScreen({ onClose }: { onClose: () => void }) {
  const { activeChild, children } = useAuth();
  const childId = activeChild?.id ?? children[0]?.id ?? "";
  return <VillageShop key={childId} childId={childId} onClose={onClose} />;
}

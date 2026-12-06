import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ProfileSelectionScreen } from "@/components/empowered/ProfileSelectionScreen";

export const Route = createFileRoute("/_authenticated/select-child")({
  head: () => ({ meta: [
    { title: "Choose a Child Profile | Story Pros" },
    { name: "description", content: "Choose who is practicing stories in Story Pros today." },
    { property: "og:title", content: "Choose a Child Profile | Story Pros" },
    { property: "og:description", content: "Choose who is practicing stories in Story Pros today." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: SelectChildPage,
});

function SelectChildPage() {
  const navigate = useNavigate();
  return (
    <ProfileSelectionScreen
      onSelected={() => navigate({ to: "/home" })}
      onAddChild={() => navigate({ to: "/settings" })}
    />
  );
}

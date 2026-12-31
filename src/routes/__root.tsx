import { Outlet, createRootRoute, HeadContent, Scripts, useNavigate } from "@tanstack/react-router";
import { ProfileDraft, useProfileDraftState } from "@/components/empowered/onboarding/ProfileDraft";
import { AuthProvider } from "@/contexts/AuthContext";
import { PhoneFrame } from "@/components/empowered/PhoneFrame";
import { NotFoundState } from "@/components/empowered/StateScreens";
import { AdminQuickNav } from "@/components/empowered/AdminQuickNav";

import appCss from "../styles.css?url";

const description =
  "Help your child learn new words, understand stories and practise retelling through interactive activities. Designed for ages 5–12, with DLD in mind.";
const shareImage = "https://storypros.lovable.app/story-pros-dan-daria-ipad.jpg";
const imageAlt = "Dan and Daria explore a Story Pros comprehension question together on an iPad.";

function NotFoundComponent() {
  const navigate = useNavigate();

  return (
    <PhoneFrame>
      <NotFoundState onHome={() => navigate({ to: "/" })} />
    </PhoneFrame>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      // Keep the site title explicit for Lovable’s publish preview.
      { title: "Story Pros | Supporting Language Through Stories" },
      { name: "description", content: description },
      { name: "author", content: "Empowered DLD" },
      { property: "og:site_name", content: "Story Pros" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Story Pros | Supporting Language Through Stories" },
      { property: "og:description", content: description },
      { property: "og:image", content: shareImage },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: imageAlt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Story Pros | Supporting Language Through Stories" },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: shareImage },
      { name: "twitter:image:alt", content: imageAlt },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", sizes: "16x16 32x32 48x48 64x64" },
      { rel: "icon", type: "image/png", href: "/story-pros-icon.png", sizes: "180x180" },
      { rel: "apple-touch-icon", href: "/story-pros-icon.png", sizes: "180x180" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Lexend:wght@400;500;600;700;800&family=Caveat:wght@500;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

function AppRoutes() {
  const setup = useProfileDraftState();
  return (
    <ProfileDraft.Provider value={setup}>
      <Outlet />
      <AdminQuickNav />
    </ProfileDraft.Provider>
  );
}

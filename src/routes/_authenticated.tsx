import { createFileRoute, Outlet, useMatches } from "@tanstack/react-router";
import { RoomLoading } from "@/components/empowered/village/RoomLoading";
import { RedirectOnce } from "@/components/empowered/RedirectOnce";
import { useEffect } from "react";
import { DesktopNav } from "@/components/empowered/AppChrome";
import { useAuth } from "@/contexts/AuthContext";
import { processExpiredSubscriptions } from "@/services/subscription";
import { hasSeenIntro } from "@/lib/introSeen";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { user, profile, loading } = useAuth();
  // The requested URL can change while the old scene is still on screen.
  // Match the layout to the mounted outlet so pending routes cannot reset it.
  const path = useMatches({ select: (matches) => matches.at(-1)?.pathname ?? "" });

  useEffect(() => {
    processExpiredSubscriptions();
  }, []);

  if (loading) {
    if (/^\/(home|library|shop)\/?$/.test(path)) return <RoomLoading />;
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-gradient-to-b from-white via-accent/20 to-accent/45">
        <div
          className="h-10 w-10 animate-spin rounded-full border-4 border-accent border-t-primary"
          aria-label="Loading"
        />
      </div>
    );
  }

  if (!user) {
    return <RedirectOnce to="/login" />;
  }

  const isHome = path === "/home" || path === "/home/";
  const isProfileSetup = path === "/onboarding/profile" || path === "/onboarding/profile/";
  const role = profile?.role;
  const isSlpRole = role === "slp" || role === "teacher";
  // The editor-only local workspace can inspect every screen, regardless of
  // which role is currently selected. Real accounts keep their normal gates.
  const isAdmin = role === "admin" || profile?.isWorkspace === true;

  // Admins and the local workspace bypass role / onboarding gating.
  if (!isAdmin) {
    // SLPs/teachers go to /slp; redirect them off parent-only paths
    if (
      isSlpRole &&
      !path.startsWith("/slp") &&
      !path.startsWith("/settings") &&
      !path.startsWith("/dashboard")
    ) {
      return <RedirectOnce to="/slp" />;
    }

    // Parents who haven't onboarded must finish onboarding first —
    // starting with the welcome at /intro.
    if (!isSlpRole && profile && !profile.onboarded && !isProfileSetup) {
      return <RedirectOnce to={hasSeenIntro() ? "/onboarding/profile" : "/intro"} />;
    }
  }

  // Profile setup, Story Village, Shop and the portal own their full-width layouts and navigation.
  const isShop = path === "/shop" || path === "/shop/";
  if (isProfileSetup || isHome || isShop || path === "/library" || path === "/library/")
    return <Outlet />;

  // Onboarding and story reading are focused flows — hide the full app navigation there.
  const isOnboarding = path.startsWith("/onboarding");
  const isStory = path.startsWith("/story");
  const hideDesktopNav = isOnboarding || isStory;

  // Website layout: full-bleed canvas. Laptop (lg+) gets a top nav;
  // tablets/phones keep the screens' own bottom tabs + top-left menu.
  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-gradient-to-b from-white via-accent/20 to-accent/45">
      {!hideDesktopNav && <DesktopNav />}

      <div className="relative flex-1 overflow-y-auto no-scrollbar">
        <div className="relative mx-auto h-full w-full lg:max-w-5xl has-[[data-read-along]]:max-w-none">
          <div key={path} className={isStory ? "h-full" : "h-full animate-slide-up"}>
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}

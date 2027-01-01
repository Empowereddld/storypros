import { createFileRoute, Outlet, useMatches } from "@tanstack/react-router";
import { AccountPending } from "@/components/empowered/AccountPending";
import { RoomProgress } from "@/components/empowered/village/RoomLoading";
import { waitForHandoff } from "@/components/empowered/village/roomHandoff";
import { ProfilePending } from "@/components/empowered/onboarding/ProfilePending";
import { RedirectOnce } from "@/components/empowered/RedirectOnce";
import { useEffect } from "react";
import { DesktopNav } from "@/components/empowered/AppChrome";
import { useAuth } from "@/contexts/AuthContext";
import { processExpiredSubscriptions } from "@/services/subscription";
import { hasSeenIntro } from "@/lib/introSeen";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: waitForHandoff,
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { user, profile, loading } = useAuth();
  // The requested URL can change while the old scene is still on screen.
  // Match the layout to the mounted outlet so pending routes cannot reset it.
  const path = useMatches({ select: (matches) => matches.at(-1)?.pathname ?? "" });
  const isProfileSetup = path === "/onboarding/profile" || path === "/onboarding/profile/";

  useEffect(() => {
    processExpiredSubscriptions();
  }, []);

  if (loading || (user && profile?.id !== user.id)) {
    if (isProfileSetup) return <ProfilePending />;
    return <AccountPending />;
  }

  if (!user) {
    return <RedirectOnce to="/login">{isProfileSetup && <ProfilePending />}</RedirectOnce>;
  }

  const isHome = path === "/home" || path === "/home/";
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
      return <RedirectOnce to="/slp">{isProfileSetup && <ProfilePending />}</RedirectOnce>;
    }

    // Parents who haven't onboarded must finish onboarding first —
    // starting with the welcome at /intro.
    if (!isSlpRole && profile && !profile.onboarded && !isProfileSetup) {
      return <RedirectOnce to={hasSeenIntro() ? "/onboarding/profile" : "/intro"} />;
    }
  }

  // Profile setup, Story Village, Shop and the portal own their full-width layouts and navigation.
  const isShop = path === "/shop" || path === "/shop/";
  const screen = (
    <>
      <RoomProgress />
      <Outlet />
    </>
  );
  if (isProfileSetup || isHome || isShop || path === "/library" || path === "/library/")
    return screen;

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
          <div key={path} className="h-full">
            {screen}
          </div>
        </div>
      </div>
    </div>
  );
}

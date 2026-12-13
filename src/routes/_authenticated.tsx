import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { RedirectOnce } from "@/components/empowered/RedirectOnce";
import { useEffect, useState } from "react";
import { DesktopNav, DemoBanner } from "@/components/empowered/AppChrome";
import { useAuth } from "@/contexts/AuthContext";
import { processExpiredSubscriptions } from "@/services/subscription";
import { hasSeenIntro } from "@/lib/introSeen";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { user, profile, loading, activeChild } = useAuth();
  const location = useLocation();

  useEffect(() => {
    processExpiredSubscriptions();
  }, []);

  // AuthProvider switches its child-scoped store in a passive effect. Mount
  // consumers after that commit, including on direct links and child switches.
  const child = activeChild?.id ?? null;
  const [readyChild, setReadyChild] = useState<string | null>(null);
  useEffect(() => setReadyChild(child), [child]);
  if (loading || readyChild !== child) {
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

  const path = location.pathname;
  const role = profile?.role;
  const isSlpRole = role === "slp" || role === "teacher";
  // Demo accounts bypass gating the same way admins do, regardless of which
  // role they're currently previewing (see AuthContext's setDemoRole).
  const isAdmin = role === "admin" || profile?.isDemo === true;

  // Admins (and demo accounts) bypass all role / onboarding gating — free to browse any page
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
    // starting with the four child-friendly intro screens at /intro.
    if (!isSlpRole && profile && !profile.onboarded && !path.startsWith("/onboarding")) {
      return <RedirectOnce to={hasSeenIntro() ? "/onboarding/profile" : "/intro"} />;
    }
  }

  // Onboarding and story reading are focused flows — hide the full app navigation there.
  const isOnboarding = path.startsWith("/onboarding");
  const isStory = path.startsWith("/story");
  const hideDesktopNav = isOnboarding || isStory;

  // Website layout: full-bleed canvas. Laptop (lg+) gets a top nav;
  // tablets/phones keep the screens' own bottom tabs + top-left menu.
  return (
    <div className="story-shell relative flex h-dvh w-full flex-col overflow-hidden bg-gradient-to-b from-white via-accent/20 to-accent/45">
      <DemoBanner />
      {!hideDesktopNav && <DesktopNav />}

      <div className="relative min-h-0 flex-1 overflow-y-auto no-scrollbar">
        <div className={`relative mx-auto h-full w-full ${isStory ? "" : "max-w-[1360px]"}`}>
          <div key={path} data-route={path} className="route-entry h-full">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}

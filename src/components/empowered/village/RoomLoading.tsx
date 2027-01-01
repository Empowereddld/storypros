import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import logo from "@/assets/story-pros-logo.png";
import "./RoomEntrance.css";

// A direct visit has no previous scene to keep on screen. Never run the
// welcome flight here, and never set a minimum time to show this fallback.
export function RoomLoading() {
  return (
    <div data-room-loading="" className="room-loading" role="status">
      <img
        src={logo}
        alt=""
        width={880}
        height={317}
        onError={(event) => {
          event.currentTarget.hidden = true;
        }}
      />
      <span>Loading Story Pros…</span>
    </div>
  );
}

// Keep the current room mounted while the next route's code downloads.
// The router's pending component takes over only if the navigation stalls.
export function RoomProgress() {
  const target = useRouterState({
    select: ({ location, resolvedLocation, status }) =>
      status === "pending" &&
      resolvedLocation &&
      resolvedLocation.pathname !== location.pathname &&
      /^\/(home|library|shop|story)(\/|$)/.test(location.pathname)
        ? location.pathname
        : null,
  });
  const [waiting, setWaiting] = useState<string | null>(null);
  useEffect(() => {
    if (!target) return;
    const timer = window.setTimeout(() => setWaiting(target), 450);
    return () => {
      window.clearTimeout(timer);
      setWaiting(null);
    };
  }, [target]);
  if (!target || waiting !== target) return null;
  return (
    <div role="status" className="room-progress">
      Loading Story Pros…
    </div>
  );
}

export function RoomRetry() {
  return (
    <main className="room-loading">
      <p role="status">Still connecting to Story Pros</p>
      <button type="button" onClick={() => window.location.reload()}>
        Try again
      </button>
    </main>
  );
}

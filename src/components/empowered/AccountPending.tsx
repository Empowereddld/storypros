import { useEffect, useState } from "react";
import { BookPlaneMark } from "./StoryProsBrand";
import { RoomLoading } from "./village/RoomLoading";
import { TactileButton } from "./TactileButton";

// A session can arrive before the matching family profile. Keep the previous
// account out of view, and offer a way to recover if the request stalls.
export function AccountPending({ room = false }: { room?: boolean }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 9000);
    return () => window.clearTimeout(timer);
  }, []);

  if (!slow) return <RoomLoading reduce={room ? undefined : true} />;
  return (
    <main className="grid min-h-dvh place-items-center bg-[#f5f0ff] px-5 py-10">
      <div className="w-full max-w-sm rounded-[28px] bg-white p-7 text-center shadow-card">
        <BookPlaneMark className="mx-auto mb-5 w-20" />
        <h1 className="text-xl font-bold text-primary" role="status">
          Still connecting to Story Pros
        </h1>
        <p className="my-5">Check your connection, then try again.</p>
        <TactileButton type="button" onClick={() => window.location.reload()}>
          Try again
        </TactileButton>
      </div>
    </main>
  );
}

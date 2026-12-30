import { BookPlaneMark } from "../StoryProsBrand";
import "./RoomEntrance.css";

export function RoomLoading({ reduce, ready = false }: { reduce?: boolean; ready?: boolean }) {
  if (ready) return null;
  // Router pending screens mount before the destination has read its settings.
  if (reduce === undefined && typeof window !== "undefined") {
    try {
      reduce = window.localStorage.getItem("storypros_village_reduce_motion") === "true";
    } catch {
      // CSS still respects the device's motion setting.
    }
  }
  return (
    <div
      data-room-loading=""
      className={reduce ? "room-loading still" : "room-loading"}
      role="status"
    >
      <BookPlaneMark />
      <span>Loading Story Pros…</span>
    </div>
  );
}

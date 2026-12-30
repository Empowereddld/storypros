import { BookPlaneMark } from "../StoryProsBrand";
import "./RoomEntrance.css";

export function RoomLoading({
  reduce = false,
  ready = false,
}: {
  reduce?: boolean;
  ready?: boolean;
}) {
  return (
    <div
      data-room-loading={ready ? undefined : ""}
      aria-hidden={ready}
      className={reduce ? "room-loading still" : "room-loading"}
      role="status"
    >
      <BookPlaneMark />
      <span className="sr-only">Loading Story Pros</span>
    </div>
  );
}

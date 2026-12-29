export type Moment = "idle" | "welcome" | "think" | "calm" | "cheer";
export const durations: Record<Moment, number>;
export const stills: Record<Moment, number>;
export function action(moment: Moment, seconds: number): Record<string, unknown> & { yaw?: number };

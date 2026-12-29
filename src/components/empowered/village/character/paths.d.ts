export interface WalkPose {
  x: number;
  y: number;
  height: number;
  yaw: number;
  phase: number;
  walk: number;
  wave: number;
}
export type Point = [number, number];
export interface Route {
  duration: number;
  sample(seconds: number): WalkPose;
}
export function plan(tall: boolean, from: Point, to: Point | number): Route;
export function plan(tall: boolean, from: number, to: number): Route;

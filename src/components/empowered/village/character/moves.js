const pi = Math.PI;
export const limit = (x) => Math.min(1, Math.max(x, 0));
export const smooth = (x) => limit(x) ** 2 * (3 - 2 * limit(x));
export const gate = (t, a, b, c, d) => smooth((t - a) / (b - a)) * smooth((d - t) / (d - c));
export const bell = (t, a, b) => Math.sin(pi * limit((t - a) / (b - a))) ** 2;
export const durations = { idle: 0, welcome: 3.75, think: 4.25, calm: 6.5, cheer: 4.75 };
export const stills = { idle: 0, welcome: 1.3, think: 1.71, calm: 2.06, cheer: 1.14 };
export function action(moment, t) {
  // Each gesture happens once. A smile and an unhurried pause follow the movement.
  const pose = { time: t + 0.08 };
  if (moment === "welcome") {
    pose.wave = gate(t, 0.22, 0.83, 2.26, 2.99);
    pose.nod = 0.085 * bell(t, 0.1, 0.6) + 0.121 * bell(t, 2.72, 3.38);
    pose.yaw = -0.19 + 0.24 * smooth(t / 0.84) - 0.08 * smooth((t - 2.65) / 0.68);
    pose.joy = gate(t, 0.1, 0.5, 2.72, 3.51);
  } else if (moment === "think") {
    pose.think = gate(t, 0.29, 0.94, 2.7, 3.32);
    pose.yaw = 0.22 * gate(t, 0.12, 0.91, 2.54, 3.43);
    pose.nod = 0.122 * bell(t, 3.26, 3.87);
    pose.expression = {
      think: gate(t, 0.18, 0.82, 2.72, 3.26),
      joy: 0.51 * bell(t, 3.23, 4.13),
    };
  } else if (moment === "calm") {
    pose.calm = gate(t, 0.15, 1.02, 5.31, 6.23);
    pose.nod = -0.061 * bell(t, 0.4, 4.36) + 0.042 * bell(t, 3.45, 6.09);
    pose.yaw = 0.054 * pose.calm;
    pose.expression = { calm: gate(t, 0.52, 1.49, 4.89, 5.89) };
    // One shared breath with the illustration.
    pose.time = 0.22 + 0.6 * t;
  } else if (moment === "cheer") {
    pose.cheer = gate(t, 0.44, 1.07, 2.23, 3.09) * (1 - 0.075 * bell(t, 1.29, 1.8));
    pose.nod =
      0.108 * bell(t, 0.09, 0.75) - 0.052 * bell(t, 1.08, 1.69) + 0.122 * bell(t, 3.24, 3.97);
    pose.yaw = 0.065 * Math.sin(2.35 * t);
    pose.expression = {
      cheer: gate(t, 0.38, 0.94, 2.04, 2.84),
      joy: gate(t, 2.66, 3.15, 4.02, 4.72),
    };
  }
  return pose;
}

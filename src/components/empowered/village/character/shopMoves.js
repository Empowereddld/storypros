// Both the fitting room and the map pass one normalized move at a time.
// Ease each one back to the underlying pose, including when previewing a sample.
const { PI, sin, cos, min, max } = Math;
const ease = (t) => t * t * (3 - 2 * t);
export function shopPose(id, t) {
  if (!id || !(t > 0 && t < 1)) return;
  const mix = ease(min(1, t * 4.8, (1 - t) * 4.8));
  const beat = t * PI * 4;
  const side = sin(beat);
  const bend = (mix * (1 - cos(beat * 2))) / 2;
  const pose = {
    id,
    mix,
    side,
    beat,
    joy: mix,
    lean: 0,
    tilt: 0,
    sink: 0,
    step: 0,
    yaw: 0,
    lift: 0,
  };
  switch (id) {
    case "Wave":
      pose.wave = mix;
      break;
    case "Hop": {
      const air = max(0, 1 - ((t - 0.5) / 0.2) ** 2);
      pose.lift = 0.235 * air;
      pose.sink = 0.17 * max(0, 1 - ((Math.abs(t - 0.5) - 0.27) / 0.105) ** 2) ** 2;
      pose.cheer = min(1, mix * air * 1.4);
      break;
    }
    case "Peek":
      pose.cover = ease(min(1, max(0, (0.66 - t) * 9)));
      pose.tilt = 0.012 * mix * side;
      break;
    case "Clap":
      pose.sink = 0.036 * bend;
      break;
    case "Heart":
      pose.tilt = -0.09 * mix;
      break;
    case "Flex":
      pose.yaw = 0.2 * mix * side;
      break;
    case "Dance":
      pose.sink = 0.147 * bend;
      pose.lean = 0.082 * side * mix;
      break;
    case "Robot":
      pose.yaw = 0.23 * mix * Math.tanh(side * 5);
      pose.sink = 0.09 * bend;
      break;
    case "Disco":
      pose.tilt = 0.075 * mix * side;
      pose.lean = 0.085 * mix * side;
      pose.sink = 0.072 * bend;
      break;
    case "Shuffle":
      pose.step = 0.72 * mix;
      pose.phase = beat;
      pose.lean = 0.05 * side * mix;
      break;
    case "Sway":
      pose.tilt = -0.115 * side * mix;
      pose.lean = 0.122 * side * mix;
      break;
    case "Hula":
      pose.lean = 0.127 * side * mix;
      pose.yaw = 0.185 * cos(beat) * mix;
      pose.sink = 0.09 * mix;
      break;
    default:
      return;
  }
  return pose;
}

// Joint angles are mirrored at the shoulder pivot. Keep palms ahead of
// the head or chest when hands come together, even on the approach.
export function shopArm(pose, s, shoulder, elbow, wrist) {
  const { mix, side, beat } = pose;
  const swing = s * side;
  const arc = sin(PI * mix);
  function aim(sx, sz, ex, ez, wx, wy, wz, curl = 0) {
    const blend = (a, b) => a + mix * (b - a);
    shoulder.rotation.x = blend(shoulder.rotation.x, sx) - 0.28 * arc;
    shoulder.rotation.z = blend(shoulder.rotation.z, sz);
    elbow.rotation.x = blend(elbow.rotation.x, ex) - 0.35 * arc;
    elbow.rotation.z = blend(elbow.rotation.z, ez);
    wrist.rotation.x = blend(wrist.rotation.x, wx);
    wrist.rotation.y = blend(wrist.rotation.y, wy);
    wrist.rotation.z = blend(wrist.rotation.z, wz);
    for (let i = 0; i < 4; i++) {
      const finger = wrist.children[i].rotation;
      finger.x = blend(finger.x, curl);
      finger.z = blend(finger.z, (0.28 - 0.176 * i) * 0.44);
    }
  }
  switch (pose.id) {
    case "Clap": {
      const contact = sin(beat * 0.75) ** 2;
      aim(
        -0.894,
        0.526,
        -0.855 - 0.049 * contact,
        -0.016 - 1.316 * contact,
        -0.7 - 0.397 * contact,
        -0.87 - 1.712 * contact,
        0.613 - 0.57 * contact,
      );
      break;
    }
    case "Heart":
      aim(-0.56, 0.51, -1.043, -1.878, 0.148, -2.165, -0.934, -0.2);
      break;
    case "Peek": {
      const k = pose.cover;
      aim(
        -1.299 + 0.028 * k,
        2.536 + 0.348 * k,
        0.963 - 0.393 * k,
        -0.173 + 0.838 * k,
        0.348 + 0.198 * k,
        -3.169 - 0.607 * k,
        0.551 - 0.547 * k,
      );
      break;
    }
    case "Flex":
      aim(-0.275, 1.364 + 0.06 * swing, -0.353, 1.803, 0.085, -3.388, -0.091, -1.56);
      break;
    case "Dance":
      aim(-0.47, 0.68 + 0.33 * swing, -0.86, 0.74 - 0.55 * swing, 0, -0.74, 0.08, -0.4);
      break;
    case "Robot":
      aim(-0.12, 1.21, -0.27, 1.56 * Math.tanh(5 * swing), 0.05, -1.57, 0.03);
      break;
    case "Disco":
      if (s > 0) aim(-0.525, 2.27 + 0.44 * side, -0.26, 0.37, 0.06, -0.22, 0.09, -0.37);
      else aim(-0.25, 0.56, -0.87, -1.9, 0.25, -1.67, 0.35, -0.54);
      break;
    case "Sway":
      aim(-0.22, 0.77 + 0.29 * swing, -0.38, 0.06, 0.22, -2.25, 0.18 * swing);
      break;
    case "Hula":
      aim(-0.6, 0.51 + swing * 0.31, -0.83, -0.92 + swing * 0.91, -0.14, -1.5, 0.25 * cos(beat));
      break;
  }
}

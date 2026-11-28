import type { Pose } from './choreography';

type Motion = {
  period: number;
  sway: number;
  bob: number;
  pitch: number;
  yaw: number;
  roll: number;
  depth: number;
  fold: number;
};

const hero: Motion = { period: 9.6, sway: .006, bob: .018, pitch: .022, yaw: .045, roll: .012, depth: .03, fold: .004 };
const gallery: Motion = { period: 10.4, sway: .004, bob: .012, pitch: .018, yaw: .033, roll: .009, depth: .02, fold: .006 };
const corner: Motion = { period: 12.8, sway: .002, bob: .005, pitch: .01, yaw: .018, roll: .005, depth: .01, fold: .002 };
const profiles: Record<string, Motion> = {
  cover: hero,
  product: gallery,
  internal: { ...hero, period: 11.2, sway: .003, bob: .01, yaw: .028, fold: .006 },
  external: corner,
  value: { ...hero, fold: 0 },
  premium: { period: 16, sway: .006, bob: .009, pitch: .008, yaw: .016, roll: .005, depth: .02, fold: 0 },
  payment: { ...hero, period: 10.8, fold: .003 },
  fit: { ...gallery, period: 11.6 },
  takeaways: corner,
  game: { ...corner, period: 11.6 },
};

// Add motion to a render pose, keeping the slide's framing and transition poses
// unchanged. Passing a reusable result avoids allocating objects every frame.
export function idlePose(
  base: Pose,
  slide: string,
  slot: number,
  elapsed: number,
  amount: number,
  compact: boolean,
  result: Pose = { ...base },
): Pose {
  const motion = profiles[slide];
  if (!motion || amount <= 0 || base.size <= .001) return Object.assign(result, base);

  const { x, y, size, depth, pitch, yaw, roll, fold } = base;
  const gain = Math.min(1, amount) * (compact ? .65 : 1);
  const phase = elapsed * Math.PI * 2 / (motion.period + slot * .7) + slot * 1.53;
  const hinge = (.5 - .5 * Math.cos(phase)) * motion.fold * gain;
  result.x = x + Math.sin(phase * 2) * motion.sway * gain;
  result.y = y + Math.sin(phase) * motion.bob * gain;
  result.size = size;
  result.depth = depth + Math.cos(phase) * motion.depth * gain;
  result.pitch = pitch + Math.sin(phase + .7) * motion.pitch * gain;
  result.yaw = yaw + Math.sin(phase - .3) * motion.yaw * gain;
  result.roll = roll + Math.sin(phase + .9) * motion.roll * gain;
  // Closed devices breathe slightly towards open, staying inside the clip's
  // first open/close pass. The open value/premium hero remains fully open.
  result.fold = Math.max(0, Math.min(.499, fold + (fold > .42 ? -hinge : hinge)));
  return result;
}

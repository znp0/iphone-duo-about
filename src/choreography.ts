import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(CustomEase);
// Gentle acceleration, followed by a long approach with zero endpoint speed.
const arrivalEase = CustomEase.create('phone-arrival', '.22,0,.18,1', { precision: 4 });

export type Pose = {
  x: number;
  y: number;
  size: number;
  depth: number;
  pitch: number;
  yaw: number;
  roll: number;
  fold: number;
};

type Slot = 0 | 1 | 2 | 3;
type Exit = 'left' | 'right' | 'bottom';
type Device = { pose: Pose; exit: Exit };
type Shot = { distance: number; angle: number; opacity?: number; devices: Partial<Record<Slot, Device>> };
export const slots = [0, 1, 2, 3] as const;

const device = (x: number, y: number, size: number, fold: number, yaw: number, options: Partial<Pose> = {}, exit: Exit = x < 0 ? 'left' : 'right'): Device => ({
  pose: { x, y, size, fold, yaw, depth: 0, pitch: .08, roll: 0, ...options },
  exit,
});

const corners = {
  0: device(-.86, .75, 2.05, .16, .32, { roll: .4 }),
  1: device(.99, .72, 2.4, .48, -.32, { roll: -.43 }),
  2: device(-.84, -.73, 2.15, .25, .5, { roll: -.35 }),
  3: device(.99, -.73, 2.4, .15, -.4, { roll: .4 }),
};

const defaultShot: Shot = { distance: 7.6, angle: 0, devices: {} };
const shots: Record<string, Shot> = {
  cover: {
    distance: 7.4, angle: .13,
    devices: { 0: device(.55, .02, 2.95, .15, -.45, { roll: -.12 }) },
  },
  product: {
    distance: 8, angle: 0,
    devices: {
      0: device(.42, -.43, 2.15, .31, -.33, { roll: -.1 }, 'bottom'),
      1: device(-.42, -.43, 2.15, .499, -.39, { roll: .13 }),
    },
  },
  internal: {
    distance: 7.6, angle: -.25,
    devices: { 0: device(-.6, 0, 3.35, .34, 1.05, { pitch: .16, roll: .16 }) },
  },
  external: {
    distance: 8.4, angle: -.06,
    devices: { 0: device(-.82, -.7, 2.3, .25, .6, { roll: -.32 }) },
  },
  value: {
    distance: 7.45, angle: .23,
    devices: { 0: device(.55, 0, 3.05, .07, -.28, { roll: -.1 }) },
  },
  premium: {
    distance: 8.8, angle: .1, opacity: .2,
    devices: { 0: device(.27, .1, 4.9, .07, -.28, { depth: -4.4, roll: -.1 }) },
  },
  payment: {
    distance: 7.8, angle: -.08,
    devices: { 0: device(-.53, 0, 3.4, .485, .95, { roll: .16 }) },
  },
  fit: {
    distance: 8, angle: 0,
    devices: {
      0: device(-.46, -.5, 1.95, .11, .4, { roll: .1 }, 'bottom'),
      1: device(.46, -.5, 1.95, .49, -.43, { roll: -.1 }, 'bottom'),
    },
  },
  takeaways: { ...defaultShot, devices: { 1: corners[1], 2: corners[2] } },
  game: { ...defaultShot, devices: corners },
  'ending-peek': {
    ...defaultShot,
    devices: { 0: device(-1.03, -.83, 2.45, .32, .55, { pitch: .16, roll: -.22 }, 'left') },
  },
};

export const getShot = (id: string) => shots[id] ?? defaultShot;
const absentPose: Pose = { x: 0, y: 0, size: 0, depth: 0, pitch: 0, yaw: 0, roll: 0, fold: .1 };

export function newStage() {
  return {
    phones: slots.map(() => ({ ...absentPose })),
    camera: { distance: defaultShot.distance, angle: defaultShot.angle },
    appearance: { opacity: 1 },
    idle: { active: false, elapsed: 0, amount: 0 },
  };
}

export type Stage = ReturnType<typeof newStage>;

export function animateEndingPrompt(stage: Stage, draw: () => void) {
  const phone = stage.phones[0];
  const { yaw, roll } = phone;
  return gsap.timeline({ onUpdate: draw })
    .to(phone, { yaw: yaw + .04, roll: roll + .025, duration: .65, ease: 'sine.inOut' })
    .to(phone, { yaw, roll, duration: .9, ease: 'sine.inOut' });
}

function mobilePose(id: string, pose: Pose, exit: Exit, ratio: number): Pose {
  if (id === 'ending-peek') {
    return { ...pose, x: -1.13, size: Math.min(pose.size, ratio * 3.6), roll: -.15, fold: .28 };
  }
  if (id === 'premium') {
    return { ...pose, x: .2, y: -.23, size: ratio * 6.2 };
  }
  if (id === 'product' || id === 'fit') {
    return { ...pose, x: Math.sign(pose.x) * .48, y: id === 'product' ? -.58 : -.52, size: Math.min(pose.size, ratio * 2.05) };
  }
  if (id === 'payment') {
    return { ...pose, x: 0, y: -.46, size: Math.min(pose.size, ratio * 3.2) };
  }
  if (id === 'game' || id === 'takeaways' || id === 'external') {
    return { ...pose, x: exit === 'left' ? -.88 : .88, size: Math.min(pose.size, ratio * 2.75) };
  }
  return { ...pose, x: 0, y: -.46, size: Math.min(pose.size, ratio * 3.2) };
}

function getPose(id: string, slot: Slot, compact: boolean, ratio: number) {
  const phone = getShot(id).devices[slot];
  if (!phone) return absentPose;
  if (compact) return mobilePose(id, phone.pose, phone.exit, ratio);
  // Keep each gallery model inside its own lane on narrow projection screens.
  if (id === 'product' || id === 'fit') {
    return { ...phone.pose, size: Math.min(phone.pose.size, ratio * 1.57) };
  }
  return { ...phone.pose, size: phone.pose.size * Math.min(1, ratio / (16 / 9)) };
}

function outside(pose: Pose, exit: Exit, ratio: number): Pose {
  // Include the projected radius at this scale so the device fully clears the view.
  const side = exit === 'left' ? -1 : 1;
  return exit === 'bottom'
    ? { ...pose, y: -2.15 }
    : { ...pose, x: side * (1.35 + .9 / ratio) };
}

export function contentDelay(from: string | null, to: string) {
  if (from === 'cover' && to === 'agenda') return .3;
  if (from === 'value' && to === 'premium') return flyoverTiming.copyAt;
  if (from === 'product' && to === 'prices') return .78;
  if (to === 'value' && from === 'external') return .7;
  if (to === 'quiz-price' && from === 'game') return .31;
  if (to === 'internal') return .25;
  return .045;
}

export const flyoverTiming = { duration: 2.1, backgroundAt: 1.02, copyAt: 1.1 };

export function orbitPose(start: Pose, target: Pose, progress: number, compact: boolean): Pose {
  const t = Math.max(0, Math.min(1, progress));
  const blend = t * t * (3 - 2 * t);
  const angle = Math.PI * 2 * t;
  const mix = (a: number, b: number) => a + (b - a) * blend;
  // A projected ellipse: right → near/lower left → far/upper left → backdrop.
  // Depth brings the near arc towards the lens; the far arc recedes behind copy.
  const near = Math.max(0, Math.sin(angle));
  const smooth = (value: number) => {
    const v = Math.max(0, Math.min(1, value));
    return v * v * (3 - 2 * v);
  };
  // Fold on approach, reopen on the far arc, then hold fully open as it settles.
  const foldBeat = smooth((t - .04) / .24) * (1 - smooth((t - .36) / .4));
  const baseFold = mix(start.fold, target.fold);
  return {
    x: mix(start.x, target.x) + (compact ? .68 : .88) * (Math.cos(angle) - 1),
    y: mix(start.y, target.y) - (compact ? .4 : .52) * Math.sin(angle),
    depth: mix(start.depth, target.depth) + 3.4 * Math.sin(angle),
    size: mix(start.size, target.size) + start.size * .34 * near,
    yaw: start.yaw + (target.yaw + Math.PI * 2 - start.yaw) * t,
    pitch: mix(start.pitch, target.pitch) + .14 * Math.sin(angle) + .045 * Math.sin(angle * 2),
    roll: mix(start.roll, target.roll) + .14 * Math.sin(angle) * Math.sin(Math.PI * t),
    fold: baseFold + (.44 - baseFold) * foldBeat,
  };
}

export function setStage(stage: Stage, id: string, compact: boolean, ratio: number) {
  const { distance, angle, opacity = 1 } = getShot(id);
  Object.assign(stage.camera, { distance, angle });
  stage.appearance.opacity = opacity;
  for (const slot of slots) Object.assign(stage.phones[slot], getPose(id, slot, compact, ratio));
}

export function animateStage(
  stage: Stage,
  from: string | null,
  to: string,
  compact: boolean,
  ratio: number,
  draw: () => void,
) {
  const next = getShot(to);
  const previous = from ? getShot(from) : defaultShot;
  const timeline = gsap.timeline({ onUpdate: draw });
  if (to === 'ending-peek') {
    // The one-second wait has already elapsed. Reveal a visible edge now,
    // rather than adding the normal offscreen flight after that deadline.
    timeline.set(stage.camera, { distance: next.distance, angle: next.angle }, 0);
    timeline.set(stage.appearance, { opacity: 0 }, 0);
    timeline.to(stage.appearance, { opacity: next.opacity ?? 1, duration: .22, ease: 'sine.out' }, 0);
    for (const slot of slots) {
      if (!next.devices[slot]) { timeline.set(stage.phones[slot], { size: 0 }, 0); continue; }
      const target = getPose(to, slot, compact, ratio);
      timeline.set(stage.phones[slot], { ...target, x: target.x - .04 }, 0);
      timeline.to(stage.phones[slot], { x: target.x, duration: .32, ease: 'sine.out' }, 0);
    }
    return timeline;
  }
  const priceExit = from === 'product' && to === 'prices';
  const productReturn = from === 'prices' && to === 'product';
  const cameraStart = priceExit ? .78 : 0;
  const flyover = from === 'value' && to === 'premium';
  if (flyover) {
    timeline.to(stage.appearance, {
      opacity: next.opacity ?? 1, duration: .5, ease: 'sine.inOut',
    }, flyoverTiming.backgroundAt - .12);
  } else if (slots.some(slot => next.devices[slot])) {
    timeline.to(stage.appearance, {
      opacity: next.opacity ?? 1, duration: .5, ease: 'sine.inOut',
    }, 0);
  } else {
    // Preserve the backdrop exposure until every departing phone is offscreen.
    timeline.set(stage.appearance, { opacity: next.opacity ?? 1 }, priceExit ? .78 : .4);
  }
  timeline.to(stage.camera, {
    distance: next.distance,
    angle: next.angle,
    duration: .6,
    ease: 'sine.inOut',
  }, cameraStart);

  for (const slot of slots) {
    const current = stage.phones[slot];
    const leaving = previous.devices[slot];
    const entering = next.devices[slot];
    if (!entering && !leaving) continue;

    if (flyover && slot === 0 && entering) {
      const target = getPose(to, slot, compact, ratio);
      const start = { ...current };
      const flight = { progress: 0 };
      timeline.to(flight, {
        progress: 1,
        duration: flyoverTiming.duration,
        ease: 'sine.inOut',
        onUpdate: () => Object.assign(current, orbitPose(start, target, flight.progress, compact)),
      }, 0);
      // A full Y turn has the same final orientation; normalize before navigation.
      timeline.set(current, target, flyoverTiming.duration);
      continue;
    }

    if (priceExit) {
      if (slot === 1) {
        timeline.to(current, { ...outside(current, 'left', ratio), duration: .29, ease: 'power2.in' }, 0);
        timeline.set(current, { size: 0 }, .29);
      } else {
        timeline.to(current, {
          ...outside(current, 'bottom', ratio),
          fold: .13,
          duration: .47,
          ease: 'sine.in',
        }, .3);
        timeline.set(current, { size: 0 }, .77);
      }
      continue;
    }

    if (!entering && leaving) {
      const duration = from === 'game' ? .3 : .38;
      timeline.to(current, { ...outside(current, leaving.exit, ratio), yaw: current.yaw + .65, pitch: current.pitch + .18, duration, ease: 'power2.in' }, 0);
      timeline.set(current, { size: 0 }, duration);
      continue;
    }

    if (!entering) continue;
    const target = getPose(to, slot, compact, ratio);
    if (to === 'game') {
      const direction = Math.sign(target.x);
      const darkArrival = slot % 2 === 1 && !leaving;
      const approach = darkArrival ? .64 : .36;
      const release = darkArrival ? .42 : .34;
      if (!leaving) timeline.set(current, outside(target, entering.exit, ratio), 0);
      timeline.to(current, { ...target, x: target.x - direction * .085, duration: approach, ease: darkArrival ? arrivalEase : 'power2.out' }, 0);
      timeline.to(current, { x: target.x, duration: release, ease: 'sine.inOut' }, approach);
      continue;
    }

    if (from === 'external' && to === 'value' && slot === 0 && !compact) {
      timeline.to(current, {
        ...target,
        x: -.16,
        y: -.09,
        depth: 3.5,
        size: 5.9,
        roll: -.34,
        yaw: -.59,
        duration: .47,
        ease: 'power2.in',
      }, 0);
      timeline.to(current, { ...target, duration: .53, ease: 'power3.out' }, .47);
      continue;
    }

    if (!from && to === 'cover') {
      timeline.set(current, { ...target, pitch: .2, yaw: target.yaw - .22 }, 0);
    } else if (!leaving) {
      let startingPose = { ...outside(target, entering.exit, ratio), yaw: target.yaw - .8, pitch: target.pitch + .25 };
      if (productReturn && slot === 0) startingPose = { ...startingPose, fold: .13 };
      if (to === 'takeaways') {
        startingPose = {
          ...target,
          x: target.x + Math.sign(target.x) * .55,
          yaw: target.yaw - (slot % 2 === 1 ? .12 : 0),
          pitch: target.pitch + (slot % 2 === 1 ? .06 : 0),
        };
      }
      timeline.set(current, startingPose, 0);
    }
    const stagger = slot === 1 && (to === 'product' || to === 'fit');
    const start = stagger ? .16 : 0;
    if (slot % 2 === 1 && !leaving) {
      const { pitch, yaw, roll, ...position } = target;
      const duration = to === 'takeaways' ? .8 : .92;
      timeline.to(current, { ...position, duration, ease: arrivalEase }, start);
      // Rotation follows through after the main travel has slowed, avoiding a
      // single rigid stop of every axis at the same moment.
      timeline.to(current, { pitch, yaw, roll, duration: duration + .16, ease: arrivalEase }, start);
      continue;
    }
    const duration = to === 'takeaways' ? .5 : .58;
    timeline.to(current, { ...target, duration, ease: 'power2.out' }, start);
  }
  return timeline;
}

import * as THREE from 'three';
import { gsap } from 'gsap';
import { newStage, setStage, slots, type Pose, type Stage } from './choreography';

export const cinemaDistance = 7.6;
const halfFov = Math.tan(THREE.MathUtils.degToRad(35 / 2));

export function cinemaPose(ratio: number): Pose {
  const halfHeight = cinemaDistance * halfFov;
  const widthFraction = ratio < .6 ? .94 : .86;
  return {
    x: 0, y: 0, depth: 0,
    // Both open bodies have a height/width ratio of about .72. Keep a bezel
    // around the player on landscape, narrow projectors, and portrait screens.
    size: 2 * halfHeight * Math.min(ratio * widthFraction, .76 / .72),
    pitch: 0, yaw: 0, roll: 0, fold: 0,
  };
}

export function animateCinema(
  stage: Stage, activePhone: number | null, slide: string, compact: boolean, ratio: number,
  reduced: boolean, draw: () => void, onComplete: () => void,
) {
  const target = newStage();
  setStage(target, slide, compact, ratio);
  if (activePhone !== null) {
    if (stage.phones[activePhone].size <= .001) {
      const entry = newStage();
      setStage(entry, 'ending-peek', compact, ratio);
      Object.assign(stage.phones[activePhone], entry.phones[0], { x: entry.phones[0].x - .75 });
    }
    for (const slot of slots) target.phones[slot].size = 0;
    Object.assign(target.phones[activePhone], cinemaPose(ratio));
    Object.assign(target.camera, { distance: cinemaDistance, angle: 0 });
    target.appearance.opacity = 1;
  }
  const timeline = gsap.timeline({ onUpdate: draw, onComplete });
  const duration = reduced ? 0 : activePhone === null ? .7 : 1.05;
  timeline.to(stage.camera, { ...target.camera, duration, ease: 'power3.inOut' }, 0);
  timeline.to(stage.appearance, { ...target.appearance, duration: reduced ? 0 : .45 }, 0);
  for (const slot of slots) {
    const current = stage.phones[slot];
    if (activePhone !== null && slot !== activePhone && current.size > .001) {
      const selected = stage.phones[activePhone];
      const cinema = target.phones[activePhone];
      // A folded panel can extend well in front of its model's origin. Keep
      // enough clearance for the whole opening phone. Recede and shrink with
      // one easing curve so the companion never pauses between the motions.
      const clearance = Math.max(selected.size, cinema.size) + current.size + .5;
      const retreat = Math.min(current.depth, selected.depth - clearance, cinema.depth - clearance);
      timeline.to(current, {
        ...target.phones[slot], depth: retreat, duration, ease: 'power3.inOut',
      }, 0);
      continue;
    }
    if (activePhone === null && target.phones[slot].size <= .001 && current.size > .001) {
      // A summoned ending phone has no resting pose on this slide. Keep its
      // size as it flies left, then hide it only after its full body clears.
      const halfHeight = (target.camera.distance - current.depth) * halfFov;
      const outsideX = -1.2 - current.size / (2 * halfHeight * ratio);
      timeline.to(current, {
        x: outsideX, y: -.2, pitch: .08, yaw: .35, roll: -.12,
        fold: Math.max(current.fold, .18), duration, ease: 'power2.in',
      }, 0);
      timeline.set(current, { size: 0 }, duration);
      continue;
    }
    timeline.to(stage.phones[slot], {
      ...target.phones[slot], duration, ease: 'power3.inOut',
    }, 0);
  }
  return timeline;
}

function innerScreen(model: THREE.Object3D) {
  const screen = model.getObjectByName('Display_Inner_Flexible') ?? model.getObjectByName('Front_Screen');
  if (!(screen instanceof THREE.Mesh)) throw new Error('Phone inner screen not found');
  return screen;
}

export function innerScreenBounds(model: THREE.Object3D) {
  return new THREE.Box3().setFromObject(innerScreen(model), true);
}

export function innerScreenClip(model: THREE.Object3D, bounds: THREE.Box3) {
  const screen = innerScreen(model);
  const size = bounds.getSize(new THREE.Vector3());
  const vertex = new THREE.Vector3();
  const unique = new Map<string, { x: number; y: number }>();
  // The fully open display is planar. Its outer hull gives each variant's
  // actual rounded corners, instead of guessing a CSS border radius.
  for (let i = 0; i < screen.geometry.attributes.position.count; i++) {
    screen.getVertexPosition(i, vertex).applyMatrix4(screen.matrixWorld);
    const x = Number(((vertex.x - bounds.min.x) / size.x * 100).toFixed(3));
    const y = Number(((bounds.max.y - vertex.y) / size.y * 100).toFixed(3));
    unique.set(`${x},${y}`, { x, y });
  }
  const points = [...unique.values()].sort((a, b) => a.x - b.x || a.y - b.y);
  type Point = typeof points[number];
  const cross = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const half = (vertices: Point[]) => {
    const hull: Point[] = [];
    for (const point of vertices) {
      while (hull.length > 1 && cross(hull[hull.length - 2], hull[hull.length - 1], point) <= 0) hull.pop();
      hull.push(point);
    }
    return hull.slice(0, -1);
  };
  const outline = [...half(points), ...half([...points].reverse())];
  return `polygon(${outline.map(point => `${point.x}% ${point.y}%`).join(', ')})`;
}

export function projectScreen(
  bounds: THREE.Box3,
  anchor: THREE.Object3D,
  camera: THREE.Camera,
  width: number,
  height: number,
) {
  const corners = [
    new THREE.Vector3(bounds.min.x, bounds.min.y, bounds.max.z),
    new THREE.Vector3(bounds.min.x, bounds.max.y, bounds.max.z),
    new THREE.Vector3(bounds.max.x, bounds.min.y, bounds.max.z),
    new THREE.Vector3(bounds.max.x, bounds.max.y, bounds.max.z),
  ].map(point => anchor.localToWorld(point).project(camera));
  const left = (Math.min(...corners.map(point => point.x)) + 1) * width / 2;
  const right = (Math.max(...corners.map(point => point.x)) + 1) * width / 2;
  const top = (1 - Math.max(...corners.map(point => point.y))) * height / 2;
  const bottom = (1 - Math.min(...corners.map(point => point.y))) * height / 2;
  return { left, top, width: right - left, height: bottom - top };
}

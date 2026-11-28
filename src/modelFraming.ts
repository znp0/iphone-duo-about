import * as THREE from 'three';

// Cache one calibration per asset, shared by all instances of the same phone.
// Sampling happens before the clone joins the scene, so camera/slide transforms
// cannot affect the measured anchor. Playback only interpolates two vectors.
const cache = new WeakMap<THREE.Object3D, ModelFraming>();
type ModelFraming = { scale: number; centers: THREE.Vector3[] };
const samples = 64;
const bounds = new THREE.Box3();

export function measureFraming(
  source: THREE.Object3D,
  model: THREE.Object3D,
  mixer: THREE.AnimationMixer,
  action: THREE.AnimationAction | null,
): ModelFraming {
  const cached = cache.get(source);
  if (cached) return cached;

  model.updateMatrixWorld(true);
  bounds.setFromObject(model, true);
  const scale = 1 / Math.max(...bounds.getSize(new THREE.Vector3()).toArray());
  const centers: THREE.Vector3[] = [];
  const initialTime = action?.time ?? 0;
  for (let i = 0; i <= samples; i++) {
    if (action) {
      action.time = i / samples * action.getClip().duration;
      mixer.update(0);
    }
    model.updateMatrixWorld(true);
    centers.push(bounds.setFromObject(model, true).getCenter(new THREE.Vector3()));
  }
  if (action) {
    action.time = initialTime;
    mixer.update(0);
  }
  const framing = { scale, centers };
  cache.set(source, framing);
  return framing;
}

export function anchorAt(framing: ModelFraming, fold: number, target: THREE.Vector3) {
  const at = THREE.MathUtils.clamp(fold, 0, 1) * samples;
  const index = Math.floor(at);
  return target.copy(framing.centers[index])
    .lerp(framing.centers[Math.min(index + 1, samples)], at - index)
    .multiplyScalar(-framing.scale);
}

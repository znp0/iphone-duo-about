import * as THREE from 'three';
import { events, type RootState } from '@react-three/fiber';

const htmlControls = 'button, a, input, textarea, select, h1, p, dt, dd, li, td, th, .topbar, .bottom-bar, .is-cinema, .is-cinema-returning';

// Reject HTML interactions before R3F descends into any phone, rather than
// paying for a hit test and ignoring the result in the click handler.
export const phoneEvents: typeof events = store => ({
  ...events(store),
  compute(event: { target: EventTarget | null; clientX: number; clientY: number }, state: RootState) {
    state.events.enabled = !(event.target instanceof Element && event.target.closest(htmlControls));
    if (!state.events.enabled) return;
    state.pointer.set(
      (event.clientX - state.size.left) / state.size.width * 2 - 1,
      -(event.clientY - state.size.top) / state.size.height * 2 + 1,
    );
    state.raycaster.setFromCamera(state.pointer, state.camera);
  },
});

// Picking needs the phone's panels, not its detailed cameras, ports and seals.
// Bind-space boxes follow the live bones, including both halves and the hinge,
// without skinning every triangle on every pointer move. Build them only during
// startup; nothing is added to the rendered scene or its draw calls.
export function createPhoneHitTest(model: THREE.Object3D) {
  const parts: { bounds: THREE.Box3; mesh: THREE.Mesh; bone?: THREE.Bone }[] = [];
  const point = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  model.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    const positions = node.geometry.getAttribute('position');
    if (!(node instanceof THREE.SkinnedMesh)) {
      if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
      parts.push({ bounds: node.geometry.boundingBox!.clone(), mesh: node });
      return;
    }
    const indices = node.geometry.getAttribute('skinIndex');
    const weights = node.geometry.getAttribute('skinWeight');
    const bounds = node.skeleton.bones.map(() => new THREE.Box3());
    for (let i = 0; i < positions.count; i++) {
      vertex.fromBufferAttribute(positions, i).applyMatrix4(node.bindMatrix);
      for (let influence = 0; influence < 4; influence++) {
        if (weights.getComponent(i, influence) <= 0) continue;
        const index = indices.getComponent(i, influence);
        point.copy(vertex).applyMatrix4(node.skeleton.boneInverses[index]);
        bounds[index].expandByPoint(point);
      }
    }
    bounds.forEach((box, index) => {
      if (!box.isEmpty()) parts.push({ bounds: box, mesh: node, bone: node.skeleton.bones[index] });
    });
  });

  const matrix = new THREE.Matrix4();
  const inverse = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const closest = new THREE.Vector3();
  return (raycaster: THREE.Raycaster, intersections: THREE.Intersection[], owner: THREE.Object3D) => {
    let nearest = Infinity;
    for (const { bounds, mesh, bone } of parts) {
      matrix.copy(mesh.matrixWorld);
      if (bone && mesh instanceof THREE.SkinnedMesh) {
        matrix.multiply(mesh.bindMatrixInverse).multiply(bone.matrixWorld);
      }
      inverse.copy(matrix).invert();
      ray.copy(raycaster.ray).applyMatrix4(inverse);
      if (!ray.intersectBox(bounds, point)) continue;
      point.applyMatrix4(matrix);
      const distance = raycaster.ray.origin.distanceTo(point);
      if (distance < raycaster.near || distance > raycaster.far || distance >= nearest) continue;
      nearest = distance;
      closest.copy(point);
    }
    if (nearest !== Infinity) intersections.push({ distance: nearest, point: closest.clone(), object: owner });
  };
}

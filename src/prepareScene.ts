import * as THREE from 'three';

const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

async function waitForGPU(renderer: THREE.WebGLRenderer, signal: AbortSignal) {
  const context = renderer.getContext();
  if (!('fenceSync' in context)) {
    context.finish();
    return;
  }
  const sync = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!sync) throw new Error('Could not prepare the graphics context');
  context.flush();
  const started = performance.now();
  try {
    await new Promise<void>((resolve, reject) => {
      const poll = () => {
        if (signal.aborted) return reject(new DOMException('Cancelled', 'AbortError'));
        const status = context.clientWaitSync(sync, 0, 0);
        if (status === context.ALREADY_SIGNALED || status === context.CONDITION_SATISFIED) return resolve();
        if (status === context.WAIT_FAILED || context.isContextLost() || performance.now() - started > 10_000) {
          return reject(new Error('Could not finish preparing the graphics context'));
        }
        setTimeout(poll, 16);
      };
      poll();
    });
  } finally {
    context.deleteSync(sync);
  }
}

// Run after all four clones, their framing tables, and studio lighting exist.
// Hidden phones must actually draw once: fetching/compiling alone does not
// upload geometry, mipmaps, and each instance's bone texture to the GPU.
export async function prepareScene(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  signal: AbortSignal,
) {
  const visibility = new Map<THREE.Object3D, boolean>();
  const culling = new Map<THREE.Mesh, boolean>();
  const textures = new Set<THREE.Texture>();
  const target = renderer.getRenderTarget();
  const check = () => { if (signal.aborted) throw new DOMException('Cancelled', 'AbortError'); };
  const restoreScene = () => {
    visibility.forEach((visible, object) => { object.visible = visible; });
    culling.forEach((culled, mesh) => { mesh.frustumCulled = culled; });
  };

  // Let the loading screen paint before starting GPU work.
  await nextFrame();
  check();
  try {
    scene.traverse(object => {
      visibility.set(object, object.visible);
      object.visible = true;
      if (!(object instanceof THREE.Mesh)) return;
      culling.set(object, object.frustumCulled);
      object.frustumCulled = false;
      for (const material of [object.material].flat()) {
        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) textures.add(value);
        }
      }
    });
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    // Compile for the actual canvas, camera, lighting, and output color space.
    renderer.setRenderTarget(null);
    await renderer.compileAsync(scene, camera);
    check();
    let uploaded = 0;
    for (const texture of textures) {
      renderer.initTexture(texture);
      if (++uploaded % 4 === 0) {
        await nextFrame();
        check();
      }
    }
    await nextFrame();
    check();
    // The startup cover hides these overlapping warm-up poses.
    renderer.render(scene, camera);
    await waitForGPU(renderer, signal);
    check();
    // Clear the warm-up poses before the startup cover can be removed.
    restoreScene();
    renderer.render(scene, camera);
    await waitForGPU(renderer, signal);
    check();
  } finally {
    restoreScene();
    renderer.setRenderTarget(target);
  }
}

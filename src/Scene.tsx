/// <reference types="vite/client" />
import { Component, Suspense, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gsap } from 'gsap';
import { animateEndingPrompt, animateStage, getShot, newStage, setStage, slots, type Stage } from './choreography';
import { anchorAt, measureFraming } from './modelFraming';
import { idlePose } from './idleMotion';
import { modelPaths } from './modelPaths';
import { prepareScene } from './prepareScene';
import { animateCinema, innerScreenBounds, innerScreenClip, projectScreen } from './phoneCinema';
import { createPhoneHitTest, phoneEvents } from './phonePicking';

const modelUrls = modelPaths.map(path => import.meta.env.BASE_URL + path);
// Use the same individual cache keys as the rendering hooks.
modelUrls.forEach(url => useGLTF.preload(url));

const fov = 35;
const halfFov = Math.tan(THREE.MathUtils.degToRad(fov / 2));

function Studio() {
  const { gl, scene, invalidate } = useThree();
  useLayoutEffect(() => {
    const room = new RoomEnvironment();
    const generator = new THREE.PMREMGenerator(gl);
    const environment = generator.fromScene(room, .04);
    scene.environment = environment.texture;
    room.dispose();
    generator.dispose();
    invalidate();
    return () => {
      scene.environment = null;
      environment.dispose();
    };
  }, [gl, scene, invalidate]);
  return null;
}

type PhoneProps = {
  slot: number; stage: Stage; slide: string; compact: boolean; prepared: boolean;
  activePhone: number | null; onPhoneClick: (slot: number) => void;
  onHover: (slot: number) => void; onHoverEnd: (slot: number) => void;
  playerSurface: RefObject<HTMLDivElement | null>;
};

function Phone({ slot, stage, slide, compact, prepared, activePhone, onPhoneClick, onHover, onHoverEnd, playerSurface }: PhoneProps) {
  const gltf = useGLTF(modelUrls[slot % 2]);
  const group = useRef<THREE.Group>(null);
  const anchor = useRef<THREE.Group>(null);
  const lastFold = useRef(-1);
  const renderPose = useRef({ ...stage.phones[slot] });

  const { model, mixer, action, framing, screenBounds, screenClip } = useMemo(() => {
    // The screen and hinge must bind to this instance's cloned skeleton.
    const model = clone(gltf.scene);
    const mixer = new THREE.AnimationMixer(model);
    const clip = gltf.animations[0];
    const action = clip ? mixer.clipAction(clip) : null;
    if (action) {
      action.play();
      action.paused = true;
      action.time = .08 * action.getClip().duration;
      mixer.update(0);
    }
    model.updateMatrixWorld(true);
    model.traverse(node => {
      if (node instanceof THREE.SkinnedMesh) {
        node.skeleton.update();
        node.frustumCulled = false;
      }
    });
    const framing = measureFraming(gltf.scene, model, mixer, action);
    const initialTime = action?.time ?? 0;
    if (action) { action.time = 0; mixer.update(0); }
    model.updateMatrixWorld(true);
    const screenBounds = innerScreenBounds(model);
    const screenClip = innerScreenClip(model, screenBounds);
    if (action) { action.time = initialTime; mixer.update(0); }
    return { model, mixer, action, framing, screenBounds, screenClip };
  }, [gltf]);
  const hitTest = useMemo(() => createPhoneHitTest(model), [model]);

  useFrame(({ camera, size }) => {
    if (!prepared || !group.current) return;
    const base = stage.phones[slot];
    const pose = stage.idle.amount > 0
      ? idlePose(base, slide, slot, stage.idle.elapsed, stage.idle.amount, compact, renderPose.current)
      : base;
    const visible = pose.size > .001;
    group.current.visible = visible;
    if (!visible) { onHoverEnd(slot); return; }

    const depth = stage.camera.distance - pose.depth;
    const height = depth * halfFov;
    group.current.position
      .set(pose.x * height * (size.width / size.height), pose.y * height, -depth)
      .applyMatrix4(camera.matrixWorld);
    group.current.rotation.set(pose.pitch, pose.yaw, pose.roll);
    group.current.scale.setScalar(pose.size);

    if (anchor.current && pose.fold !== lastFold.current) {
      if (action) {
        action.time = pose.fold * action.getClip().duration;
        mixer.update(0);
      }
      anchorAt(framing, pose.fold, anchor.current.position);
      lastFold.current = pose.fold;
    }
    if (activePhone === slot && anchor.current && playerSurface.current) {
      group.current.updateMatrixWorld(true);
      const rect = projectScreen(screenBounds, anchor.current, camera, size.width, size.height);
      Object.assign(playerSurface.current.style, {
        left: `${rect.left}px`, top: `${rect.top}px`,
        width: `${rect.width}px`, height: `${rect.height}px`,
        clipPath: screenClip,
      });
    }
  });

  useLayoutEffect(() => {
    lastFold.current = -1;
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
    };
  }, [mixer, model]);

  const canPick = (event: ThreeEvent<MouseEvent>) => {
    if (!prepared || activePhone !== null || !group.current?.visible) return false;
    // The shared event source lets exposed models receive clicks through empty
    // HTML layout space, while slide text and controls keep their own behavior.
    const target = event.nativeEvent.target;
    return !(target instanceof Element && target.closest('button, a, input, textarea, select, h1, p, dt, dd, li, td, th, .topbar, .bottom-bar'));
  };

  const pick = (event: ThreeEvent<MouseEvent>) => {
    if (!canPick(event)) return;
    event.stopPropagation();
    onPhoneClick(slot);
  };

  return (
    <group
      ref={group}
      visible={false}
      raycast={(raycaster, intersections) => {
        if (prepared && activePhone === null && group.current?.visible) {
          hitTest(raycaster, intersections, group.current);
        }
        // Three's raycaster otherwise traverses even invisible descendants.
        return false;
      }}
      onClick={pick}
      onPointerMove={event => {
        if (!canPick(event)) { onHoverEnd(slot); return; }
        onHover(slot);
        event.stopPropagation();
      }}
      onPointerOut={() => onHoverEnd(slot)}
    >
      <group ref={anchor} scale={framing.scale}>
        <primitive object={model} />
      </group>
    </group>
  );
}

type SceneProps = {
  from: string | null; slide: string; reduced: boolean; onReady: () => void;
  activePhone: number | null; onPhoneClick: (slot: number) => void; onCinemaReady: () => void;
  onPhoneHover: (slot: number | null) => void;
  onCinemaReturned: () => void;
  eventSource: RefObject<HTMLElement | null>; playerSurface: RefObject<HTMLDivElement | null>;
  endingPrompt: boolean;
};

function StageView({ from, slide, reduced, surface, onReady, activePhone, onPhoneClick, onPhoneHover, onCinemaReady, onCinemaReturned, playerSurface, eventSource, endingPrompt }: SceneProps & { surface: RefObject<HTMLDivElement | null> }) {
  // A single Suspense boundary waits for both variants before mounting clones.
  useGLTF(modelUrls[0]);
  useGLTF(modelUrls[1]);
  const stage = useMemo(newStage, []);
  const [prepared, setPrepared] = useState(false);
  const [peekSettled, setPeekSettled] = useState(false);
  const [failure, setFailure] = useState<Error | null>(null);
  const lastSlide = useRef<string | null>(null);
  const interrupted = useRef(false);
  const inCinema = useRef(false);
  const hoveredPhone = useRef<number | null>(null);
  const endingPromptPlayed = useRef(false);
  const { size, invalidate, gl, scene, camera } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const ratio = aspect || 1;
  const compact = size.width < 760 || ratio < 1.12;

  const hoverPhone = (slot: number) => {
    if (hoveredPhone.current === slot && eventSource.current?.classList.contains('is-phone-hovered')) return;
    if (hoveredPhone.current !== slot) onPhoneHover(slot);
    hoveredPhone.current = slot;
    eventSource.current?.classList.add('is-phone-hovered');
  };
  const endHover = (slot: number) => {
    if (hoveredPhone.current !== slot) return;
    hoveredPhone.current = null;
    onPhoneHover(null);
    eventSource.current?.classList.remove('is-phone-hovered');
  };
  useLayoutEffect(() => {
    const clearHover = () => {
      hoveredPhone.current = null;
      onPhoneHover(null);
      eventSource.current?.classList.remove('is-phone-hovered');
    };
    clearHover();
    return clearHover;
  }, [slide, activePhone, prepared, eventSource, onPhoneHover]);

  useLayoutEffect(() => {
    const controller = new AbortController();
    void prepareScene(gl, scene, camera, controller.signal).then(() => {
      if (controller.signal.aborted) return;
      setPrepared(true);
      onReady();
      invalidate();
    }).catch(error => {
      if (!controller.signal.aborted) setFailure(error instanceof Error ? error : new Error(String(error)));
    });
    return () => controller.abort();
  }, [gl, scene, camera, onReady, invalidate]);

  useLayoutEffect(() => {
    if (!prepared) return;
    setPeekSettled(false);
    let idleTween: ReturnType<typeof gsap.to> | undefined;
    let timeline: ReturnType<typeof animateStage> | undefined;
    let startFrame = 0;
    const draw = () => {
      surface.current?.style.setProperty('--scene-opacity', String(stage.appearance.opacity));
      invalidate();
    };
    const startIdle = () => {
      if (reduced || slide === 'ending-peek' || !slots.some(slot => getShot(slide).devices[slot])) return;
      stage.idle.active = true;
      stage.idle.elapsed = 0;
      idleTween = gsap.to(stage.idle, {
        amount: 1, duration: 1.2, ease: 'sine.inOut', onUpdate: draw,
      });
      invalidate();
    };
    const stopIdle = () => {
      idleTween?.kill();
      // Start navigation from the pose the audience is actually seeing.
      // Removing the additive loop must not snap the phone back to its anchor.
      for (const slot of slots) {
        idlePose(stage.phones[slot], slide, slot, stage.idle.elapsed, stage.idle.amount, compact, stage.phones[slot]);
      }
      stage.idle.active = false;
      stage.idle.amount = 0;
      stage.idle.elapsed = 0;
    };
    const sameSlide = lastSlide.current === slide;
    const transitionFrom = lastSlide.current ?? from;
    lastSlide.current = slide;
    const returning = inCinema.current && activePhone === null;
    if (activePhone !== null) inCinema.current = true;

    if (activePhone !== null || returning) {
      interrupted.current = false;
      timeline = animateCinema(stage, activePhone, slide, compact, ratio, reduced, draw, activePhone !== null ? onCinemaReady : () => {
        // Keep the foreground layer until the return actually finishes, even
        // when a resize or motion preference change restarts this timeline.
        inCinema.current = false;
        startIdle();
        onCinemaReturned();
      });
      draw();
      return () => { timeline?.kill(); stopIdle(); };
    }

    if (reduced || sameSlide || interrupted.current) {
      interrupted.current = false;
      setStage(stage, slide, compact, ratio);
      setPeekSettled(slide === 'ending-peek');
      draw();
      startIdle();
      return stopIdle;
    }

    draw();
    // Render one settled frame before starting synchronous GSAP animation.
    startFrame = requestAnimationFrame(() => {
      timeline = animateStage(stage, transitionFrom, slide, compact, ratio, draw);
      timeline.eventCallback('onComplete', () => {
        if (slide === 'ending-peek') setPeekSettled(true);
      });
      // Blend the first hint of floating into the arrival's final slowdown.
      timeline.call(startIdle, [], Math.max(0, timeline.duration() - .3));
      draw();
    });
    return () => {
      cancelAnimationFrame(startFrame);
      interrupted.current = timeline ? timeline.progress() < 1 : false;
      timeline?.kill();
      stopIdle();
    };
  }, [from, slide, reduced, compact, ratio, stage, surface, prepared, invalidate, activePhone, onCinemaReady, onCinemaReturned]);

  useLayoutEffect(() => {
    if (!endingPrompt) { endingPromptPlayed.current = false; return; }
    if (!prepared || !peekSettled || reduced || activePhone !== null || slide !== 'ending-peek' || endingPromptPlayed.current) return;
    endingPromptPlayed.current = true;
    const prompt = animateEndingPrompt(stage, invalidate);
    return () => { prompt.kill(); };
  }, [endingPrompt, prepared, peekSettled, reduced, activePhone, slide, stage, invalidate, compact, ratio]);

  useLayoutEffect(() => {
    const resume = () => { if (!document.hidden) invalidate(); };
    document.addEventListener('visibilitychange', resume);
    return () => document.removeEventListener('visibilitychange', resume);
  }, [invalidate]);

  useFrame(({ camera }, delta) => {
    const { distance, angle } = stage.camera;
    camera.position.set(Math.sin(angle) * distance, 0, Math.cos(angle) * distance);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    if (prepared && stage.idle.active && !reduced && !document.hidden) {
      // Limit elapsed time after a hidden tab or a long pause to avoid a jump.
      stage.idle.elapsed += Math.min(delta, .05);
      invalidate();
    }
  }, -1);

  if (failure) throw failure;

  return (
    <>
      <Studio />
      <ambientLight intensity={.6} />
      <directionalLight position={[4, 5, 5]} intensity={3} />
      <directionalLight position={[-4, 0, 3]} intensity={2} color="#a6c4ff" />
      {slots.map(slot => (
        <Phone key={slot} slot={slot} stage={stage} slide={slide} compact={compact} prepared={prepared} activePhone={activePhone} onPhoneClick={onPhoneClick} onHover={hoverPhone} onHoverEnd={endHover} playerSurface={playerSurface} />
      ))}
    </>
  );
}

class SceneBoundary extends Component<{ children: ReactNode; onReady: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onReady();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function Scene(props: SceneProps) {
  const surface = useRef<HTMLDivElement>(null);
  return (
    <div ref={surface} className="scene" aria-hidden="true">
      <SceneBoundary onReady={props.onReady}>
        <Canvas
          fallback={null}
          eventSource={props.eventSource}
          events={phoneEvents}
          frameloop="demand"
          camera={{ position: [0, 0, 7.6], fov, near: .1, far: 50 }}
          dpr={[1, 1.5]}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        >
          <Suspense fallback={null}>
            <StageView {...props} surface={surface} />
          </Suspense>
        </Canvas>
      </SceneBoundary>
    </div>
  );
}

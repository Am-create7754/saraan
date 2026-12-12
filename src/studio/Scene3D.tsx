import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { ACESFilmicToneMapping, Vector3, type PerspectiveCamera } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import Room from './Room';
import Furniture from './Furniture';
import { useStudio } from '../store/useStore';
import { runtime } from './runtime';
import type { SurfaceId } from '../types';

function Lights() {
  const d = useStudio((s) => s.dims);
  const W = d.widthCm / 100;
  const L = d.lengthCm / 100;
  const H = d.heightCm / 100;
  const mobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const span = Math.max(W, L);
  return (
    <>
      <ambientLight intensity={0.42} />
      <hemisphereLight args={['#fff6ea', '#b8a990', 0.55]} />
      <directionalLight
        position={[W * 0.9 + 2, H * 2.2, L * 0.9 + 1.5]}
        intensity={1.7}
        color="#fff3e2"
        castShadow
        shadow-mapSize={mobile ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-span}
        shadow-camera-right={span}
        shadow-camera-top={span}
        shadow-camera-bottom={-span}
        shadow-camera-near={0.5}
        shadow-camera-far={span * 6 + 10}
      />
      <pointLight position={[0, H - 0.25, 0]} intensity={6} distance={span * 2.2} decay={1.6} color="#ffe2b8" />
      <pointLight position={[-W * 0.3, H - 0.3, -L * 0.3]} intensity={3} distance={span * 1.6} decay={1.8} color="#fff0da" />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#fff6ea" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#ffffff" position={[6, 2, 2]} rotation-y={-Math.PI / 2} scale={[4, 3, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#f3e3cc" position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[4, 3, 1]} />
        <Lightformer form="ring" intensity={1.2} color="#ffe6c4" position={[0, 3, 6]} scale={2} />
      </Environment>
    </>
  );
}

function CameraRig() {
  const { camera, controls, size } = useThree() as unknown as { camera: PerspectiveCamera; controls: OrbitControlsImpl | null; size: { width: number; height: number } };
  const nonce = useStudio((s) => s.camNonce);
  const view = useStudio((s) => s.view);
  const selected = useStudio((s) => s.selected);
  const d = useStudio((s) => s.dims);
  const goal = useRef<{ pos: Vector3; tgt: Vector3; t: number } | null>(null);

  useEffect(() => {
    const W = d.widthCm / 100;
    const L = d.lengthCm / 100;
    const H = d.heightCm / 100;
    const aspect = size.width / Math.max(1, size.height);
    const tan = Math.tan(((camera.fov ?? 45) * Math.PI) / 360);
    const fitDist = (w: number, h: number) => Math.max(h / 2 / tan, w / 2 / (tan * aspect)) * 1.12;
    let pos: Vector3;
    let tgt: Vector3;
    if (view === 'top' || (view === 'front' && selected === 'floor')) {
      tgt = new Vector3(0, 0, 0);
      pos = new Vector3(0, fitDist(W, L) + 0.2, 0.001);
    } else if (view === 'front') {
      const s: SurfaceId = selected;
      const wallLen = s === 'left' || s === 'right' ? L : W;
      const dist = fitDist(wallLen, H);
      if (s === 'back') { tgt = new Vector3(0, H / 2, -L / 2); pos = new Vector3(0, H / 2, -L / 2 + dist); }
      else if (s === 'front') { tgt = new Vector3(0, H / 2, L / 2); pos = new Vector3(0, H / 2, L / 2 - dist); }
      else if (s === 'left') { tgt = new Vector3(-W / 2, H / 2, 0); pos = new Vector3(-W / 2 + dist, H / 2, 0); }
      else { tgt = new Vector3(W / 2, H / 2, 0); pos = new Vector3(W / 2 - dist, H / 2, 0); }
    } else {
      const span = Math.max(W, L, H * 1.2);
      const mobile = aspect < 0.9;
      tgt = new Vector3(0, H * 0.38, -L * 0.08);
      pos = new Vector3(W * 0.55, H * 1.15 + span * 0.15, L / 2 + span * (mobile ? 1.55 : 1.0));
    }
    goal.current = { pos, tgt, t: 0 };
    // In front-facing view the camera follows the selected surface; in other views selecting a wall doesn't move it.
  }, [nonce, d.widthCm, d.lengthCm, d.heightCm, view === 'front' ? selected : null]); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, dt) => {
    const g = goal.current;
    if (!g || !controls) return;
    g.t += dt;
    const k = 1 - Math.pow(0.0025, dt);
    camera.position.lerp(g.pos, k);
    controls.target.lerp(g.tgt, k);
    controls.update();
    if (g.t > 1.6 || (camera.position.distanceTo(g.pos) < 0.005 && controls.target.distanceTo(g.tgt) < 0.005)) goal.current = null;
  });
  return null;
}

function Bridge() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    runtime.gl = gl;
    runtime.scene = scene;
    runtime.camera = camera;
    return () => {
      runtime.gl = null;
      runtime.scene = null;
      runtime.camera = null;
    };
  }, [gl, scene, camera]);
  return null;
}

export default function Scene3D() {
  const d = useStudio((s) => s.dims);
  const maxDist = useMemo(() => Math.max(d.widthCm, d.lengthCm) / 100 * 3 + 6, [d.widthCm, d.lengthCm]);
  const mobile = typeof window !== 'undefined' && window.innerWidth < 768;
  return (
    <Canvas
      shadows
      dpr={mobile ? [1, 1.4] : [1, 2]}
      gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.02 }}
      camera={{ fov: 42, position: [4, 4, 8], near: 0.05, far: 200 }}
      onPointerMissed={() => undefined}
      style={{ touchAction: 'none' }}
    >
      <color attach="background" args={['#e9e3d8']} />
      <fog attach="fog" args={['#e9e3d8', maxDist * 1.2, maxDist * 3]} />
      <Suspense fallback={null}>
        <Lights />
        <Room />
        <Furniture />
      </Suspense>
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={0.6} maxDistance={maxDist} maxPolarAngle={Math.PI * 0.495} screenSpacePanning />
      <CameraRig />
      <Bridge />
    </Canvas>
  );
}

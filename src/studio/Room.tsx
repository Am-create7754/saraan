import { useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Edges, useCursor } from '@react-three/drei';
import { CanvasTexture, DoubleSide, RepeatWrapping, SRGBColorSpace, type Group, type MeshBasicMaterial } from 'three';
import type { Product, SurfaceId } from '../types';
import { productById } from '../data/products';
import { useStudio } from '../store/useStore';
import { useTileTexture } from './useTileTexture';
import { openingsFor, type Opening } from '../lib/room';
import { solidCanvas } from '../lib/tileCanvas';

type V3 = [number, number, number];

function finishProps(p?: Product) {
  if (!p) return { roughness: 0.92, clearcoat: 0, clearcoatRoughness: 0, envMapIntensity: 0.35 };
  if (p.finish === 'Glossy') return { roughness: 0.16, clearcoat: 0.75, clearcoatRoughness: 0.06, envMapIntensity: 1.05 };
  if (p.finish === 'Rustic') return { roughness: 0.88, clearcoat: 0, clearcoatRoughness: 0, envMapIntensity: 0.4 };
  return { roughness: 0.62, clearcoat: 0.08, clearcoatRoughness: 0.5, envMapIntensity: 0.6 };
}

const paintCache = new Map<string, CanvasTexture>();
function paintTexture(color: string) {
  if (!paintCache.has(color)) {
    const t = new CanvasTexture(solidCanvas(color, 0.025));
    t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(4, 4);
    paintCache.set(color, t);
  }
  return paintCache.get(color)!;
}

/** One tileable surface (wall band or floor). Size in metres, positioned at its centre. */
function TiledPlane({ id, w, h, position, rotation, wCm, hCm, isFloor }: { id: SurfaceId; w: number; h: number; position: V3; rotation: V3; wCm: number; hCm: number; isFloor?: boolean }) {
  const a = useStudio((s) => s.surfaces[id]);
  const grout = useStudio((s) => s.grout);
  const before = useStudio((s) => s.showBefore);
  const selected = useStudio((s) => s.selected === id);
  const select = useStudio((s) => s.select);
  const paint = useStudio((s) => (isFloor ? s.floorBase : s.wallPaint));
  const product = before ? undefined : productById(a.productId);
  const { tex } = useTileTexture(product, a, grout, wCm, hCm);
  const [hover, setHover] = useState(false);
  useCursor(hover);
  const overlay = useRef<MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (overlay.current) overlay.current.opacity = selected ? 0.07 + Math.sin(clock.elapsedTime * 3) * 0.04 : hover ? 0.06 : 0;
  });
  const fp = finishProps(tex ? product : undefined);
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    select(id);
  };
  const map = tex?.map ?? paintTexture(paint);
  return (
    <group position={position} rotation={rotation}>
      <mesh receiveShadow onClick={onClick} onPointerOver={(e) => (e.stopPropagation(), setHover(true))} onPointerOut={() => setHover(false)} name={`surface-${id}`}>
        <planeGeometry args={[w, h]} />
        <meshPhysicalMaterial key={tex ? 'tile' : 'paint'} map={map} bumpMap={tex?.bump ?? null} bumpScale={tex ? 1.2 : 0} {...fp} />
      </mesh>
      <mesh position={[0, 0, 0.003]} renderOrder={2} raycast={() => null}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial ref={overlay} color="#A66F4D" transparent opacity={0} depthWrite={false} />
        {selected && <Edges color="#A66F4D" lineWidth={2.5} />}
      </mesh>
    </group>
  );
}

/** Wall = tiled band from the floor + painted band above (when tile height < wall height). */
function Wall({ id, length, H, position, rotation }: { id: SurfaceId; length: number; H: number; position: V3; rotation: V3 }) {
  const a = useStudio((s) => s.surfaces[id]);
  const paint = useStudio((s) => s.wallPaint);
  const band = Math.min(H, (a.tileHeightCm ?? H * 100) / 100);
  const hasTile = !!a.productId;
  const tiledH = hasTile ? band : H;
  return (
    <group position={position} rotation={rotation}>
      <TiledPlane id={id} w={length} h={tiledH} position={[0, tiledH / 2 - H / 2, 0]} rotation={[0, 0, 0]} wCm={length * 100} hCm={tiledH * 100} />
      {tiledH < H - 0.001 && (
        <>
          <mesh position={[0, tiledH + (H - tiledH) / 2 - H / 2, 0]} receiveShadow>
            <planeGeometry args={[length, H - tiledH]} />
            <meshStandardMaterial map={paintTexture(paint)} roughness={0.95} />
          </mesh>
          {/* slim trim at the top of the tiled band */}
          <mesh position={[0, tiledH - H / 2, 0.006]}>
            <boxGeometry args={[length, 0.012, 0.012]} />
            <meshStandardMaterial color="#b9a27e" metalness={0.6} roughness={0.35} />
          </mesh>
        </>
      )}
    </group>
  );
}

function Door({ o, W, L }: { o: Opening; W: number; L: number }) {
  const w = o.wCm / 100;
  const h = o.hCm / 100;
  const z = L / 2 - o.xCm / 100;
  const ref = useRef<Group>(null);
  useFrame(({ camera }) => ref.current && (ref.current.visible = camera.position.x > -W / 2));
  return (
    <group ref={ref} position={[-W / 2 + 0.02, 0, z]} rotation={[0, Math.PI / 2, 0]}>
      <mesh position={[0, h / 2, 0]} castShadow>
        <boxGeometry args={[w, h, 0.04]} />
        <meshStandardMaterial color="#5b4636" roughness={0.55} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * (w + 0.06)) / 2, h / 2 + 0.02, 0.01]}>
          <boxGeometry args={[0.06, h + 0.04, 0.06]} />
          <meshStandardMaterial color="#efe9df" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, h + 0.05, 0.01]}>
        <boxGeometry args={[w + 0.12, 0.06, 0.06]} />
        <meshStandardMaterial color="#efe9df" roughness={0.6} />
      </mesh>
      <mesh position={[w / 2 - 0.1, 1.02, 0.045]}>
        <boxGeometry args={[0.14, 0.02, 0.03]} />
        <meshStandardMaterial color="#2b2b2b" metalness={0.8} roughness={0.25} />
      </mesh>
      {/* panel grooves */}
      {[0.55, 1.45].map((y) => (
        <mesh key={y} position={[0, y, 0.021]}>
          <boxGeometry args={[w * 0.7, 0.008, 0.004]} />
          <meshStandardMaterial color="#3e3026" />
        </mesh>
      ))}
    </group>
  );
}

function Window({ o, W, L }: { o: Opening; W: number; L: number }) {
  const w = o.wCm / 100;
  const h = o.hCm / 100;
  const z = -L / 2 + o.xCm / 100;
  const y = o.yCm / 100 + h / 2;
  const ref = useRef<Group>(null);
  useFrame(({ camera }) => ref.current && (ref.current.visible = camera.position.x < W / 2));
  return (
    <group ref={ref} position={[W / 2 - 0.02, y, z]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color="#f3f1ea" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.005]}>
        <planeGeometry args={[w, h]} />
        <meshPhysicalMaterial color="#cfe0e6" transparent opacity={0.25} roughness={0.05} />
      </mesh>
      {[
        [0, h / 2, w + 0.08, 0.05],
        [0, -h / 2, w + 0.08, 0.05],
        [-w / 2, 0, 0.05, h],
        [w / 2, 0, 0.05, h],
        [0, 0, 0.03, h],
      ].map(([x, yy, bw, bh], i) => (
        <mesh key={i} position={[x, yy, 0.02]}>
          <boxGeometry args={[bw, bh, 0.05]} />
          <meshStandardMaterial color="#2f2f2c" roughness={0.4} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, -h / 2 - 0.03, 0.06]}>
        <boxGeometry args={[w + 0.16, 0.03, 0.14]} />
        <meshStandardMaterial color="#e6e0d5" roughness={0.5} />
      </mesh>
    </group>
  );
}

export default function Room() {
  const dims = useStudio((s) => s.dims);
  const roomType = useStudio((s) => s.roomType);
  const W = dims.widthCm / 100;
  const L = dims.lengthCm / 100;
  const H = dims.heightCm / 100;
  const openings = useMemo(() => openingsFor(roomType, dims), [roomType, dims]);
  const paint = useStudio((s) => s.wallPaint);

  return (
    <group>
      {/* plinth */}
      <mesh position={[0, -0.08, 0]} receiveShadow>
        <boxGeometry args={[W + 0.24, 0.16, L + 0.24]} />
        <meshStandardMaterial color="#d8d0c2" roughness={0.9} />
      </mesh>
      <TiledPlane id="floor" isFloor w={W} h={L} position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} wCm={dims.widthCm} hCm={dims.lengthCm} />
      <Wall id="back" length={W} H={H} position={[0, H / 2, -L / 2]} rotation={[0, 0, 0]} />
      <Wall id="front" length={W} H={H} position={[0, H / 2, L / 2]} rotation={[0, Math.PI, 0]} />
      <Wall id="left" length={L} H={H} position={[-W / 2, H / 2, 0]} rotation={[0, Math.PI / 2, 0]} />
      <Wall id="right" length={L} H={H} position={[W / 2, H / 2, 0]} rotation={[0, -Math.PI / 2, 0]} />
      {/* ceiling (visible only from inside) */}
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, L]} />
        <meshStandardMaterial color={paint} roughness={1} side={0} />
      </mesh>
      {/* wall caps for an architectural cut-away look */}
      <mesh position={[0, H + 0.03, -L / 2 - 0.06]} castShadow>
        <boxGeometry args={[W + 0.24, 0.06, 0.12]} />
        <meshStandardMaterial color="#f1ece3" roughness={0.8} />
      </mesh>
      {openings.map((o, i) => (o.kind === 'door' ? <Door key={i} o={o} W={W} L={L} /> : <Window key={i} o={o} W={W} L={L} />))}
      {/* invisible catcher so a click on empty space doesn't select through */}
      <mesh visible={false} position={[0, -0.5, 0]} onClick={(e) => e.stopPropagation()}>
        <boxGeometry args={[0.01, 0.01, 0.01]} />
        <meshBasicMaterial side={DoubleSide} />
      </mesh>
    </group>
  );
}

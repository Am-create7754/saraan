import { RoundedBox } from '@react-three/drei';
import { useMemo, type ReactNode } from 'react';
import { LatheGeometry, Vector2 } from 'three';
import { useStudio } from '../store/useStore';

type V3 = [number, number, number];
const M = {
  white: { color: '#f4f1ea', roughness: 0.25 },
  ceramic: { color: '#fbfaf7', roughness: 0.12, metalness: 0 },
  oak: { color: '#b48a5f', roughness: 0.6 },
  walnut: { color: '#5e4331', roughness: 0.55 },
  black: { color: '#262624', roughness: 0.35, metalness: 0.5 },
  brass: { color: '#b9955c', roughness: 0.3, metalness: 0.9 },
  linen: { color: '#e9e3d7', roughness: 0.95 },
  sand: { color: '#c9bba7', roughness: 0.95 },
  taupe: { color: '#8c7863', roughness: 0.9 },
  charcoal: { color: '#3a3b37', roughness: 0.85 },
  stone: { color: '#2d2e2b', roughness: 0.3 },
  green: { color: '#5d7553', roughness: 0.8 },
  glass: { color: '#dfe9ea', roughness: 0.05, transparent: true, opacity: 0.18 },
};
type Mat = keyof typeof M;

function B({ p, s, m, r = 0.015, rot }: { p: V3; s: V3; m: Mat; r?: number; rot?: V3 }) {
  return (
    <RoundedBox args={s} radius={Math.min(r, ...s.map((v) => v / 2.2))} smoothness={3} position={p} rotation={rot} castShadow receiveShadow>
      <meshStandardMaterial {...M[m]} />
    </RoundedBox>
  );
}
function Cyl({ p, r, h, m, rt, seg = 32 }: { p: V3; r: number; h: number; m: Mat; rt?: number; seg?: number }) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <cylinderGeometry args={[rt ?? r, r, h, seg]} />
      <meshStandardMaterial {...M[m]} />
    </mesh>
  );
}

function Plant({ p, s = 1 }: { p: V3; s?: number }) {
  const leaves = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ a: (i / 9) * Math.PI * 2, t: 0.5 + (i % 3) * 0.18 })), []);
  return (
    <group position={p} scale={s}>
      <Cyl p={[0, 0.2, 0]} r={0.16} rt={0.2} h={0.4} m="charcoal" />
      {leaves.map((l, i) => (
        <mesh key={i} position={[Math.cos(l.a) * 0.12, 0.4 + l.t * 0.45, Math.sin(l.a) * 0.12]} rotation={[Math.cos(l.a) * 0.5, l.a, Math.sin(l.a) * 0.5]} castShadow>
          <sphereGeometry args={[0.13, 10, 8]} />
          <meshStandardMaterial {...M.green} color={i % 2 ? '#4f6a48' : '#6c8a5f'} />
        </mesh>
      ))}
    </group>
  );
}

function Basin({ p }: { p: V3 }) {
  const g = useMemo(() => new LatheGeometry([new Vector2(0, 0), new Vector2(0.12, 0.005), new Vector2(0.2, 0.05), new Vector2(0.21, 0.13), new Vector2(0.195, 0.13), new Vector2(0.185, 0.06), new Vector2(0.1, 0.02), new Vector2(0, 0.02)], 40), []);
  return (
    <mesh geometry={g} position={p} castShadow receiveShadow>
      <meshStandardMaterial {...M.ceramic} />
    </mesh>
  );
}

function Bathroom({ W, L }: { W: number; L: number }) {
  const z = -L / 2;
  const vx = Math.min(0.15, W / 2 - 0.6);
  return (
    <group>
      {/* floating vanity */}
      <B p={[vx, 0.62, z + 0.25]} s={[1.1, 0.32, 0.48]} m="walnut" />
      <B p={[vx, 0.8, z + 0.26]} s={[1.16, 0.035, 0.52]} m="stone" r={0.005} />
      <Basin p={[vx, 0.818, z + 0.26]} />
      <Cyl p={[vx, 1.0, z + 0.06]} r={0.012} h={0.36} m="black" />
      <B p={[vx, 1.16, z + 0.12]} s={[0.025, 0.025, 0.14]} m="black" r={0.008} />
      {/* round mirror */}
      <mesh position={[vx, 1.62, z + 0.025]} castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.02, 64]} />
        <meshStandardMaterial {...M.brass} />
      </mesh>
      <mesh position={[vx, 1.62, z + 0.037]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.32, 64]} />
        <meshStandardMaterial color="#d9dfe0" metalness={1} roughness={0.04} />
      </mesh>
      {/* wall-hung WC */}
      <group position={[Math.max(-W / 2 + 0.45, vx - 0.95), 0, z]}>
        <B p={[0, 0.42, 0.3]} s={[0.38, 0.32, 0.54]} m="ceramic" r={0.12} />
        <B p={[0, 0.6, 0.3]} s={[0.39, 0.03, 0.52]} m="ceramic" r={0.015} />
        <B p={[0, 0.95, 0.012]} s={[0.24, 0.16, 0.012]} m="white" r={0.004} />
      </group>
      {/* shower glass + rain head on the right */}
      <group position={[W / 2 - 0.5, 0, z + 0.55]}>
        <mesh position={[-0.45, 1.05, 0.3]}>
          <boxGeometry args={[0.01, 2.0, 0.9]} />
          <meshStandardMaterial {...M.glass} />
        </mesh>
        <B p={[-0.45, 2.06, 0.3]} s={[0.02, 0.02, 0.9]} m="black" r={0.005} />
        <Cyl p={[0.1, 2.2, -0.3]} r={0.14} h={0.015} m="black" />
        <B p={[0.1, 2.2, -0.45]} s={[0.02, 0.02, 0.3]} m="black" r={0.006} />
      </group>
      <B p={[-W / 2 + 0.25, 0.25, L / 2 - 0.9]} s={[0.42, 0.04, 0.32]} m="oak" />
      <Plant p={[vx + 0.8, 0, z + 0.25]} s={0.7} />
    </group>
  );
}

function Bedroom({ W, L }: { W: number; L: number }) {
  const z = -L / 2;
  return (
    <group>
      <B p={[0, 0.006, z + 1.25]} s={[Math.min(3, W - 0.6), 0.012, Math.min(2.6, L - 0.6)]} m="sand" r={0.004} />
      {/* headboard */}
      <B p={[0, 0.65, z + 0.06]} s={[1.9, 1.1, 0.1]} m="taupe" r={0.04} />
      {/* bed */}
      <B p={[0, 0.2, z + 1.1]} s={[1.8, 0.3, 2.05]} m="walnut" r={0.03} />
      <B p={[0, 0.43, z + 1.1]} s={[1.72, 0.2, 1.98]} m="linen" r={0.06} />
      <B p={[0, 0.55, z + 1.45]} s={[1.76, 0.07, 1.3]} m="sand" r={0.03} />
      {[-0.42, 0.42].map((x) => <B key={x} p={[x, 0.62, z + 0.36]} s={[0.7, 0.16, 0.36]} m="white" r={0.07} />)}
      {/* side tables + lamps */}
      {[-1.25, 1.25].map((x) => (
        <group key={x} position={[x, 0, z + 0.3]}>
          <B p={[0, 0.27, 0]} s={[0.48, 0.54, 0.42]} m="oak" />
          <Cyl p={[0, 0.66, 0]} r={0.035} h={0.24} m="brass" />
          <mesh position={[0, 0.86, 0]}>
            <cylinderGeometry args={[0.13, 0.17, 0.2, 32, 1, true]} />
            <meshStandardMaterial color="#f6e7cf" emissive="#f3d7a8" emissiveIntensity={0.8} side={2} />
          </mesh>
        </group>
      ))}
      <B p={[0, 0.24, z + 2.4]} s={[1.3, 0.42, 0.42]} m="charcoal" r={0.05} />
      <Plant p={[W / 2 - 0.4, 0, z + 0.4]} />
    </group>
  );
}

function Kitchen({ W, L }: { W: number; L: number }) {
  const z = -L / 2;
  const run = Math.min(W - 0.3, 3.6);
  return (
    <group>
      <B p={[0, 0.44, z + 0.3]} s={[run, 0.8, 0.58]} m="charcoal" r={0.01} />
      <B p={[0, 0.88, z + 0.31]} s={[run + 0.04, 0.04, 0.62]} m="white" r={0.004} />
      <B p={[0, 1.88, z + 0.18]} s={[run, 0.7, 0.35]} m="oak" r={0.01} />
      {Array.from({ length: Math.floor(run / 0.6) }, (_, i) => (
        <mesh key={i} position={[-run / 2 + 0.3 + i * 0.6, 0.62, z + 0.595]}>
          <boxGeometry args={[0.2, 0.012, 0.012]} />
          <meshStandardMaterial {...M.brass} />
        </mesh>
      ))}
      <B p={[-run / 4, 0.905, z + 0.3]} s={[0.6, 0.01, 0.5]} m="stone" r={0.003} />
      <B p={[run / 4, 0.9, z + 0.3]} s={[0.55, 0.02, 0.42]} m="black" r={0.004} />
      <Cyl p={[run / 4, 1.05, z + 0.1]} r={0.012} h={0.3} m="black" />
      {L > 2.8 && (
        <group position={[0, 0, z + Math.min(2.0, L * 0.58)]}>
          <B p={[0, 0.45, 0]} s={[Math.min(1.8, W - 1.2), 0.88, 0.85]} m="oak" />
          <B p={[0, 0.9, 0]} s={[Math.min(1.86, W - 1.14), 0.04, 0.9]} m="white" r={0.004} />
          {[-0.5, 0, 0.5].map((x) => (
            <group key={x} position={[x, 0, 0.75]}>
              <Cyl p={[0, 0.66, 0]} r={0.17} h={0.05} m="walnut" />
              <Cyl p={[0, 0.33, 0]} r={0.02} h={0.64} m="black" />
            </group>
          ))}
        </group>
      )}
      {[-0.5, 0, 0.5].map((x) => (
        <group key={x} position={[x, 2.15, z + Math.min(2.0, L * 0.58)]}>
          <Cyl p={[0, 0.3, 0]} r={0.004} h={0.6} m="black" />
          <mesh>
            <sphereGeometry args={[0.11, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#2a2a28" emissive="#f6dcae" emissiveIntensity={0.25} side={2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Living({ W, L }: { W: number; L: number }) {
  const z = -L / 2;
  const sofaZ = Math.min(L / 2 - 0.7, z + 3.1);
  return (
    <group>
      <B p={[0, 0.25, z + 0.24]} s={[Math.min(2.4, W - 1), 0.42, 0.42]} m="walnut" />
      <B p={[0, 1.15, z + 0.04]} s={[1.5, 0.86, 0.05]} m="black" r={0.008} />
      <B p={[0, 0.006, (z + sofaZ) / 2 + 0.2]} s={[Math.min(3.2, W - 0.8), 0.012, 2.2]} m="linen" r={0.004} />
      <Cyl p={[0, 0.2, (z + sofaZ) / 2 + 0.2]} r={0.48} h={0.06} m="stone" seg={48} />
      <Cyl p={[0, 0.09, (z + sofaZ) / 2 + 0.2]} r={0.08} h={0.18} m="brass" />
      {/* sofa facing the feature wall */}
      <group position={[0, 0, sofaZ]}>
        <B p={[0, 0.24, 0]} s={[2.4, 0.36, 0.95]} m="sand" r={0.06} />
        <B p={[0, 0.6, 0.38]} s={[2.4, 0.5, 0.2]} m="sand" r={0.08} />
        {[-1.12, 1.12].map((x) => <B key={x} p={[x, 0.42, 0]} s={[0.2, 0.42, 0.95]} m="sand" r={0.08} />)}
        {[-0.6, 0, 0.6].map((x) => <B key={x} p={[x, 0.47, -0.02]} s={[0.56, 0.12, 0.7]} m="linen" r={0.05} />)}
      </group>
      <group position={[W / 2 - 0.6, 0, z + 1.2]}>
        <Cyl p={[0, 0.8, 0]} r={0.015} h={1.6} m="black" />
        <mesh position={[0, 1.6, 0]}>
          <sphereGeometry args={[0.16, 24, 16]} />
          <meshStandardMaterial color="#f8eedd" emissive="#f6dcae" emissiveIntensity={0.9} />
        </mesh>
      </group>
      <Plant p={[-W / 2 + 0.45, 0, z + 0.45]} s={1.1} />
    </group>
  );
}

function Commercial({ W, L }: { W: number; L: number }) {
  const z = -L / 2;
  return (
    <group>
      <B p={[0, 0.55, z + 1.6]} s={[Math.min(3, W - 2), 1.05, 0.7]} m="white" r={0.02} />
      <B p={[0, 1.1, z + 1.6]} s={[Math.min(3.1, W - 1.9), 0.04, 0.8]} m="stone" r={0.006} />
      <B p={[0, 0.06, z + 1.97]} s={[Math.min(3, W - 2), 0.12, 0.04]} m="brass" r={0.005} />
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * Math.min(2.2, W / 2 - 0.8), 0, z + 3.4]}>
          <B p={[0, 0.22, 0]} s={[0.8, 0.36, 0.8]} m="taupe" r={0.08} />
          <B p={[0, 0.5, 0.32]} s={[0.8, 0.4, 0.16]} m="taupe" r={0.07} />
        </group>
      ))}
      <Plant p={[-W / 2 + 0.6, 0, z + 0.6]} s={1.6} />
      <Plant p={[W / 2 - 0.6, 0, z + 0.6]} s={1.6} />
    </group>
  );
}

function Custom({ W, L }: { W: number; L: number }) {
  return (
    <group>
      <B p={[0, 0.22, -L / 2 + 0.4]} s={[Math.min(1.6, W - 0.8), 0.44, 0.42]} m="oak" />
      <Plant p={[W / 2 - 0.4, 0, -L / 2 + 0.4]} />
    </group>
  );
}

export default function Furniture() {
  // Front-facing view is for seeing the tiled surface square-on; furniture would sit between it and the camera.
  const show = useStudio((s) => s.showFurniture && s.view !== 'front');
  const type = useStudio((s) => s.roomType);
  const d = useStudio((s) => s.dims);
  if (!show) return null;
  const W = d.widthCm / 100;
  const L = d.lengthCm / 100;
  const map: Record<string, ReactNode> = {
    bathroom: <Bathroom W={W} L={L} />,
    bedroom: <Bedroom W={W} L={L} />,
    kitchen: <Kitchen W={W} L={L} />,
    living: <Living W={W} L={L} />,
    commercial: <Commercial W={W} L={L} />,
    custom: <Custom W={W} L={L} />,
  };
  return <group>{map[type]}</group>;
}

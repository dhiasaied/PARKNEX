import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, Matrix4, PlaneGeometry, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useStore } from '../state/store.js';
import { BAYS } from './layout.js';
import { glowTexture } from './textures.js';
import { mood } from './mood.js';

export const TONES = { free: '#25f08d', taken: '#ff3236', reserved: '#4595ff', arriving: '#4595ff', member: '#c4d4e2' };
const COLORS = Object.fromEntries(Object.entries(TONES).map(([k, v]) => [k, new Color(v)]));
const POWER = { free: 1, taken: 1.05, reserved: 1.2, arriving: 1.5, member: 1.1 };
const HEIGHT = 0.95;
const none = () => null;

/** The mast the lights spread out from when the rooftop opens. */
const reach = BAYS.map((b) => Math.hypot(b.x - 6, b.z - 4));
const FAR = Math.max(...reach);

/** A small post with a lamp at the head of every bay, plus its glow on the ground. */
export default function BayLights({ map }) {
  const bulbs = useRef();
  const pools = useRef();
  const halo = useRef();
  const tiles = useRef();
  const N = BAYS.length;

  const lampZ = (b) => b.head - b.dir * 0.22;
  const geo = useMemo(() => {
    const posts = mergeGeometries(BAYS.map((b) => new BoxGeometry(0.05, HEIGHT, 0.05).translate(b.x, HEIGHT / 2, lampZ(b))));
    const points = new BufferGeometry();
    points.setAttribute('position', new BufferAttribute(new Float32Array(BAYS.flatMap((b) => [b.x, HEIGHT + 0.06, lampZ(b)])), 3));
    points.setAttribute('color', new BufferAttribute(new Float32Array(N * 3), 3));
    return {
      posts, points,
      bulb: new SphereGeometry(0.1, 12, 8),
      pool: new PlaneGeometry(4.6, 6).rotateX(-Math.PI / 2),
      tile: new PlaneGeometry(2.36, 4.86).rotateX(-Math.PI / 2),
    };
  }, [N]);

  const live = useMemo(() => ({ colors: BAYS.map(() => new Color(0, 0, 0)), tiles: BAYS.map(() => new Color(0, 0, 0)), placed: false }), []);
  const want = useMemo(() => new Color(), []);

  useFrame(({ clock }, dt) => {
    if (!live.placed) {
      const m = new Matrix4();
      BAYS.forEach((b, i) => {
        bulbs.current.setMatrixAt(i, m.makeTranslation(b.x, HEIGHT + 0.06, lampZ(b)));
        pools.current.setMatrixAt(i, m.makeTranslation(b.x, 0.03, b.head - b.dir * 1.3));
        tiles.current.setMatrixAt(i, m.makeTranslation(b.x, 0.035, b.z));
      });
      for (const r of [bulbs, pools, tiles]) r.current.instanceMatrix.needsUpdate = true;
      live.placed = true;
    }
    const { bays, hover, selected } = useStore.getState();
    const k = 1 - Math.exp(-7 * Math.min(dt, 0.1));
    const attr = geo.points.attributes.color;
    let moved = false;
    for (let i = 0; i < N; i++) {
      const bay = bays[i];
      const on = mood.leds * (FAR + 3) > reach[i] ? 1 : 0;
      let power = POWER[bay.status] * on;
      if (bay.id === hover || bay.id === selected) power *= 1.9;
      if (bay.status === 'arriving') power *= 0.65 + 0.5 * Math.sin(clock.elapsedTime * 6);
      want.copy(COLORS[bay.status]).multiplyScalar(power);
      const now = live.colors[i];
      if (Math.abs(now.r - want.r) + Math.abs(now.g - want.g) + Math.abs(now.b - want.b) < 0.002) continue;
      now.lerp(want, k);
      attr.setXYZ(i, now.r, now.g, now.b);
      bulbs.current.setColorAt(i, now);
      pools.current.setColorAt(i, now);
      tiles.current.setColorAt(i, COLORS[bay.status]);
      moved = true;
    }
    if (moved) {
      attr.needsUpdate = true;
      for (const r of [bulbs, pools, tiles]) r.current.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group>
      <mesh geometry={geo.posts} raycast={none}><meshStandardMaterial color="#2a2e33" metalness={0.5} roughness={0.5} /></mesh>
      <instancedMesh ref={bulbs} args={[geo.bulb, null, N]} frustumCulled={false} raycast={none}><meshBasicMaterial toneMapped={false} /></instancedMesh>
      <instancedMesh ref={pools} args={[geo.pool, null, N]} frustumCulled={false} raycast={none}>
        <meshBasicMaterial map={glowTexture()} transparent opacity={0.62} blending={AdditiveBlending} depthWrite={false} />
      </instancedMesh>
      <points ref={halo} geometry={geo.points} frustumCulled={false} raycast={none}>
        <pointsMaterial map={glowTexture()} vertexColors size={4.4} transparent blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
      </points>
      <instancedMesh ref={tiles} args={[geo.tile, null, N]} visible={map} frustumCulled={false} raycast={none}>
        <meshBasicMaterial transparent opacity={0.34} depthWrite={false} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

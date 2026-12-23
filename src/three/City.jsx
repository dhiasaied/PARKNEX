import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seeded } from '../lib/random.js';
import { STREET_Y } from './layout.js';
import { glowTexture, windowTexture } from './textures.js';

const none = () => null;
/** Streets run between blocks: x positions of avenues, z positions of cross streets. */
const AVENUES = [-116, -78, -38, 58, 98, 136];
const STREETS = [-104, -66, -25, 27, 66, 104];
const ROAD = 9;

function buildings() {
  const r = seeded(77);
  const parts = [];
  const xs = [-150, ...AVENUES, 170], zs = [-140, ...STREETS, 140];
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < zs.length - 1; j++) {
      const x0 = xs[i] + ROAD / 2 + 2, x1 = xs[i + 1] - ROAD / 2 - 2;
      const z0 = zs[j] + ROAD / 2 + 2, z1 = zs[j + 1] - ROAD / 2 - 2;
      if (x0 < 20 && x1 > -20 && z0 < 10 && z1 > -10) continue; // our own block
      const nx = Math.max(1, Math.round((x1 - x0) / 19)), nz = Math.max(1, Math.round((z1 - z0) / 17));
      for (let a = 0; a < nx; a++) {
        for (let b = 0; b < nz; b++) {
          if (r() < 0.07) continue;
          const w = (x1 - x0) / nx - 1.2, d = (z1 - z0) / nz - 1.2;
          const x = x0 + (a + 0.5) * ((x1 - x0) / nx), z = z0 + (b + 0.5) * ((z1 - z0) / nz);
          const near = Math.hypot(x, z) < 62;
          const h = near ? r.range(6, 13) : r.range(9, r() < 0.16 ? 44 : 25);
          const g = new BoxGeometry(w, h, d);
          const uv = g.attributes.uv;
          const u0 = r.int(0, 15) / 16, v0 = r.int(0, 15) / 16;
          for (let k = 0; k < uv.count; k++) {
            const side = Math.floor(k / 4);
            const wide = side < 2 ? d : w;
            if (side === 2 || side === 3) uv.setXY(k, 0.5, 0.02);
            else uv.setXY(k, u0 + uv.getX(k) * (Math.round(wide / 3) / 16), v0 + uv.getY(k) * (Math.round(h / 3.1) / 16));
          }
          parts.push(g.translate(x, STREET_Y + h / 2, z));
          if (r() < 0.6) {
            const box = new BoxGeometry(w * 0.3, 1.8, d * 0.3);
            for (let k = 0; k < box.attributes.uv.count; k++) box.attributes.uv.setXY(k, 0.5, 0.02);
            parts.push(box.translate(x + r.range(-2, 2), STREET_Y + h + 0.9, z + r.range(-2, 2)));
          }
        }
      }
    }
  }
  return mergeGeometries(parts);
}

function streetLamps() {
  const position = [];
  for (const x of AVENUES) for (let z = -130; z < 130; z += 15) position.push(x - ROAD / 2, STREET_Y + 6, z);
  for (const z of STREETS) for (let x = -140; x < 160; x += 15) position.push(x, STREET_Y + 6, z - ROAD / 2);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  return g;
}

const CARS = 70;

/** Dark blocks, street lamps and passing headlights around the garage. */
export default function City() {
  const traffic = useRef();
  const blocks = useMemo(buildings, []);
  const lamps = useMemo(streetLamps, []);
  const flow = useMemo(() => {
    const r = seeded(5);
    const roads = [...AVENUES.map((x) => ({ x })), ...STREETS.map((z) => ({ z }))];
    const list = Array.from({ length: CARS }, (_, i) => ({
      road: i < 16 ? { z: -25 } : i < 26 ? { x: 58 } : r.pick(roads),
      way: r() < 0.5 ? 1 : -1, at: r.range(-140, 150), speed: r.range(7, 13),
    }));
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(CARS * 6), 3));
    const color = new Float32Array(CARS * 6);
    const front = new Color('#ffe9c8'), rear = new Color('#ff2b22');
    for (let i = 0; i < CARS; i++) {
      front.toArray(color, i * 6);
      rear.toArray(color, i * 6 + 3);
    }
    g.setAttribute('color', new BufferAttribute(color, 3));
    return { list, g };
  }, []);

  useFrame((_, dt) => {
    const pos = flow.g.attributes.position;
    flow.list.forEach((c, i) => {
      c.at += c.way * c.speed * Math.min(dt, 0.1);
      if (c.at > 160) c.at = -145;
      if (c.at < -145) c.at = 160;
      const side = c.way * 1.9;
      for (let k = 0; k < 2; k++) {
        const a = c.at + (k ? -2.2 : 2.2) * c.way;
        if ('x' in c.road) pos.setXYZ(i * 2 + k, c.road.x - side, STREET_Y + 0.8, a);
        else pos.setXYZ(i * 2 + k, a, STREET_Y + 0.8, c.road.z + side);
      }
    });
    pos.needsUpdate = true;
  });

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[10, STREET_Y, 0]} raycast={none}>
        <planeGeometry args={[700, 700]} />
        <meshLambertMaterial color="#33373e" />
      </mesh>
      <mesh geometry={blocks} raycast={none}>
        <meshLambertMaterial color="#4a5361" emissive="#ffffff" emissiveMap={windowTexture()} emissiveIntensity={0.8} />
      </mesh>
      <points geometry={lamps} raycast={none}>
        <pointsMaterial map={glowTexture()} color="#ffb066" size={15} transparent opacity={0.6} blending={AdditiveBlending} depthWrite={false} />
      </points>
      <points ref={traffic} geometry={flow.g} frustumCulled={false} raycast={none}>
        <pointsMaterial map={glowTexture()} vertexColors size={3.6} transparent blending={AdditiveBlending} depthWrite={false} />
      </points>
    </group>
  );
}

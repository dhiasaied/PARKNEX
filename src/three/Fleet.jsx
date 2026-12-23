import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Color, Euler, Matrix4, PlaneGeometry, Quaternion, Vector3 } from 'three';
import { cars, scene } from './traffic.js';
import { carGeometry } from './carGeometry.js';
import { beamTexture, glowTexture, shadowTexture } from './textures.js';
import { TYPES } from '../data/seed.js';

const MAX = 34;
const PARTS = ['paint', 'glass', 'trim', 'lamps'];
const HALF = { sedan: 2.25, suv: 2.32, hatch: 2, pickup: 2.45 };
const none = () => null;

const m = new Matrix4(), q = new Quaternion(), e = new Euler(0, 0, 0, 'YXZ'), p = new Vector3(), s = new Vector3(), c = new Color();

/** Every car on the roof in 17 draw calls: four instanced parts per body, one shadow. */
export default function Fleet({ low }) {
  const meshes = useRef({});
  const shade = useRef();
  const beams = useRef([]);
  const seen = useRef(-1);
  const flat = useMemo(() => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), []);
  const beam = useMemo(() => new PlaneGeometry(4.6, 9).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0, 4.4), []);

  useFrame(() => {
    let dirty = seen.current !== scene.version;
    for (const car of cars.values()) if (car.dirty) dirty = true;
    if (!dirty) return;
    seen.current = scene.version;

    const count = Object.fromEntries(TYPES.map((t) => [t, 0]));
    let total = 0;
    let lit = 0;
    for (const car of cars.values()) {
      car.dirty = false;
      if (total >= MAX) break;
      e.set(-car.pitch, car.heading, 0);
      q.setFromEuler(e);
      m.compose(p.set(car.x, car.y, car.z), q, s.setScalar(Math.max(0.0001, car.scale)));
      const i = count[car.type]++;
      for (const part of PARTS) meshes.current[`${car.type}.${part}`].setMatrixAt(i, m);
      meshes.current[`${car.type}.paint`].setColorAt(i, c.set(car.color));

      if (car.lights > 0 && lit < 2) {
        const b = beams.current[lit++];
        b.visible = true;
        b.position.set(car.x, car.y, car.z);
        b.quaternion.copy(q);
        b.children.forEach((child) => { if (child.userData.end) child.position.z = child.userData.end * HALF[car.type]; });
      }
      m.compose(p.set(car.x, car.y + 0.02, car.z), q, s.set(3 * car.scale, 1, HALF[car.type] * 2.42 * car.scale));
      shade.current.setMatrixAt(total++, m);
    }
    for (let i = lit; i < 2; i++) beams.current[i].visible = false;
    for (const type of TYPES) {
      for (const part of PARTS) {
        const mesh = meshes.current[`${type}.${part}`];
        mesh.count = count[type];
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }
    shade.current.count = total;
    shade.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={shade} args={[flat, null, MAX]} frustumCulled={false} raycast={none}>
        <meshBasicMaterial map={shadowTexture()} color="#000" transparent opacity={0.85} depthWrite={false} polygonOffset polygonOffsetFactor={-4} />
      </instancedMesh>
      {TYPES.flatMap((type) =>
        PARTS.map((part) => (
          <instancedMesh
            key={`${type}.${part}`}
            ref={(o) => { if (o) meshes.current[`${type}.${part}`] = o; }}
            args={[carGeometry(type)[part], null, MAX]}
            castShadow={part === 'paint' || part === 'glass'} receiveShadow={part === 'paint'} frustumCulled={false} raycast={none}
          >
            {part === 'paint' && (low ? <meshStandardMaterial metalness={0.35} roughness={0.27} /> : <meshPhysicalMaterial metalness={0.3} roughness={0.34} clearcoat={0.8} clearcoatRoughness={0.12} />)}
            {part === 'glass' && <meshStandardMaterial color="#07090c" metalness={0.4} roughness={0.08} envMapIntensity={1.6} />}
            {part === 'trim' && <meshLambertMaterial vertexColors />}
            {part === 'lamps' && <meshLambertMaterial vertexColors />}
          </instancedMesh>
        )),
      )}
      {[0, 1].map((i) => (
        <group key={i} ref={(o) => { beams.current[i] = o; }} visible={false}>
          <mesh geometry={beam} position={[0, 0.05, 2]} raycast={none}>
            <meshBasicMaterial map={beamTexture()} color="#fff0d2" transparent opacity={0.5} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
          {[[-0.62, 1, '#fff2dc'], [0.62, 1, '#fff2dc'], [-0.66, -1, '#ff2a2a'], [0.66, -1, '#ff2a2a']].map(([x, end, color]) => (
            <sprite key={`${x}${end}`} position={[x, 0.74, end * 2.2]} userData={{ end }} scale={end > 0 ? 1.5 : 1} raycast={none}>
              <spriteMaterial map={glowTexture()} color={color} transparent blending={AdditiveBlending} depthWrite={false} />
            </sprite>
          ))}
        </group>
      ))}
    </group>
  );
}

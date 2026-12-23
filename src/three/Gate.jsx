import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, BoxGeometry, DoubleSide } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GATE } from './layout.js';
import { gate, scene } from './traffic.js';
import { signTexture } from './textures.js';

const ARM = 6.1;
const none = () => null;
const at = (w, h, d, x, y, z) => new BoxGeometry(w, h, d).translate(x, y, z);

const paintScreen = (g, w, h, text) => {
  g.fillStyle = '#03100a';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#4dffa6';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${text.length > 9 ? 88 : 116}px "Barlow Condensed", sans-serif`;
  g.fillText(text, w / 2, h / 2 + 6);
};
const paintSign = (g, w, h) => {
  g.fillStyle = '#07120d';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#4dffa6';
  g.font = '800 124px "Barlow Condensed", sans-serif';
  g.textBaseline = 'middle';
  g.fillText('PARKNEX', 40, h / 2 + 8);
  g.fillStyle = '#e9efe9';
  g.font = '600 60px "Barlow Condensed", sans-serif';
  g.textAlign = 'right';
  g.fillText('MAX 2.10 m', w - 40, h / 2 + 6);
};

/** Ramp, height sign, plate camera, screen and barrier. */
export default function Gate() {
  const arm = useRef();
  const beam = useRef();
  const shown = useRef(null);
  const last = useRef(-1);
  const screen = useMemo(() => signTexture(512, 192, paintScreen), []);
  const sign = useMemo(() => {
    const s = signTexture(1024, 192, paintSign);
    s.redraw();
    return s.map;
  }, []);

  const geo = useMemo(() => {
    const { x, z, half } = GATE;
    const steel = mergeGeometries([
      at(0.55, 1.15, 0.5, x + 0.1, 0.575, z + half - 0.25),
      at(0.12, 0.95, 0.12, x + 0.1, 0.475, z - half + 0.25),
      // Island with the screen and the camera pole.
      at(3.4, 0.16, 0.9, x + 2.3, 0.08, z + half + 0.2),
      at(0.62, 1.5, 0.4, x + 2.4, 0.85, z + half + 0.2),
      at(0.1, 2.9, 0.1, x + 1.1, 1.45, z + half + 0.2), at(0.36, 0.2, 0.2, x + 1.24, 2.8, z + half + 0.1),
      // Height sign over the ramp.
      at(0.24, 8.8, 0.24, x + 9.4, 2.4, z - half - 0.1), at(0.26, 0.22, half * 2, x + 9.4, 6.7, z - 0.1),
    ]);
    const stripes = mergeGeometries(Array.from({ length: 5 }, (_, i) => at(0.075, 0.125, 0.56, 0, 0, -0.8 - i * 1.16)));
    const walls = [-1, 1].map((s) => at(24, 1, 0.3, x + 12.4, 0, z + s * (half + 0.85)));
    return { steel, stripes, kerbs: mergeGeometries(walls) };
  }, []);

  useFrame(() => {
    const open = Math.max(gate.open, gate.scroll);
    if (last.current !== open) {
      arm.current.rotation.x = open * 1.46;
      last.current = open;
      scene.shadowsDirty = true;
    }
    if (shown.current !== gate.text) {
      shown.current = gate.text;
      screen.redraw(gate.text);
    }
    const s = gate.scan;
    beam.current.visible = s > 0 && s < 1;
    if (beam.current.visible) {
      beam.current.position.y = 0.2 + 0.75 * Math.abs(Math.sin(s * Math.PI * 1.5));
      beam.current.material.opacity = 0.75 * Math.sin(s * Math.PI);
    }
  });

  const { x, z, half } = GATE;
  return (
    <group>
      {/* Landing and ramp */}
      <mesh position={[x + 3.4, -0.1, z]} receiveShadow raycast={none}><boxGeometry args={[6.4, 0.2, half * 2 + 1.7]} /><meshStandardMaterial color="#6b655b" roughness={0.95} /></mesh>
      <mesh position={[x + 13.7, -2.52, z]} rotation-z={-0.325} receiveShadow raycast={none}><boxGeometry args={[15.4, 0.2, half * 2 + 1.7]} /><meshStandardMaterial color="#5a554d" roughness={0.95} /></mesh>
      <mesh geometry={geo.kerbs} position-y={0.45} receiveShadow raycast={none}><meshStandardMaterial color="#54524c" roughness={0.95} /></mesh>
      <mesh position={[x + 12.4, -7.7, z]} raycast={none}><boxGeometry args={[24, 14.6, half * 2 + 1.6]} /><meshStandardMaterial color="#1c1e22" roughness={1} /></mesh>
      {/* Ramp house that hides the turn below */}
      <mesh position={[x + 18.4, 1.7, z]} castShadow raycast={none}><boxGeometry args={[11, 0.4, half * 2 + 2.4]} /><meshStandardMaterial color="#34363b" roughness={0.9} /></mesh>
      <mesh position={[x + 24, -1, z]} raycast={none}><boxGeometry args={[0.4, 5.4, half * 2 + 2.4]} /><meshStandardMaterial color="#2b2d31" /></mesh>

      <mesh geometry={geo.steel} castShadow receiveShadow raycast={none}><meshStandardMaterial color="#2c3136" metalness={0.45} roughness={0.5} /></mesh>
      <mesh position={[x + 9.55, 6.7, z + 0.1]} rotation-y={Math.PI / 2} raycast={none}><planeGeometry args={[4.6, 0.86]} /><meshBasicMaterial map={sign} toneMapped={false} side={DoubleSide} /></mesh>
      <mesh position={[x + 2.72, 1.32, z + half + 0.2]} rotation-y={Math.PI / 2} raycast={none}><planeGeometry args={[0.36, 0.14]} /><meshBasicMaterial map={screen.map} toneMapped={false} /></mesh>
      <mesh position={[x + 2.9, 2.05, z + half + 0.2]} rotation-y={Math.PI / 2 - 0.45} raycast={none}><planeGeometry args={[1.7, 0.64]} /><meshBasicMaterial map={screen.map} toneMapped={false} side={DoubleSide} /></mesh>
      <mesh position={[x + 2.6, 1.72, z + half + 0.2]} raycast={none}><boxGeometry args={[0.08, 0.5, 0.08]} /><meshStandardMaterial color="#2c3136" /></mesh>

      <group ref={arm} position={[x + 0.1, 1, z + half - 0.25]}>
        <mesh position={[0, 0, -ARM / 2]} castShadow raycast={none}><boxGeometry args={[0.07, 0.12, ARM]} /><meshStandardMaterial color="#eceae4" roughness={0.5} /></mesh>
        <mesh geometry={geo.stripes} raycast={none}><meshStandardMaterial color="#d3262b" roughness={0.5} emissive="#d3262b" emissiveIntensity={0.35} /></mesh>
      </group>

      <mesh ref={beam} position={[x + 1.45, 0.5, z]} rotation-x={-Math.PI / 2} visible={false} raycast={none}>
        <planeGeometry args={[1.5, 2.2]} />
        <meshBasicMaterial color="#38ff9c" transparent blending={AdditiveBlending} side={DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

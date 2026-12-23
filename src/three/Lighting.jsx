import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment } from '@react-three/drei/core/Environment.js';
import { Lightformer } from '@react-three/drei/core/Lightformer.js';
import { AdditiveBlending, Object3D } from 'three';
import { mood } from './mood.js';
import { useStore } from '../state/store.js';
import { glowTexture } from './textures.js';
import { scene as live } from './traffic.js';

const target = (x, y, z) => {
  const o = new Object3D();
  o.position.set(x, y, z);
  return o;
};

export const MASTS = [
  { x: 6, z: 4, power: 1 },
  { x: -14, z: 4, power: 0.42 },
];

export default function Lighting({ shadow, low }) {
  const { gl } = useThree();
  const main = useRef();
  const second = useRef();
  const gateLamp = useRef();
  const ambient = useRef();
  const glares = useRef([]);
  const aim = useMemo(() => [target(3, 0, 0.5), target(-14, 0, -2), target(27, 0, -5)], []);

  const dim = useRef(1);
  const tick = useRef(0);

  useFrame((_, dt) => {
    // Lamps step back while a bay is being booked, so its own light leads.
    const goal = useStore.getState().selected && !useStore.getState().film ? 0.45 : 1;
    dim.current += (goal - dim.current) * (1 - Math.exp(-3 * Math.min(dt, 0.1)));
    const lamp = mood.lamp * dim.current;
    // The rooftop is mostly still, so shadows are redrawn only when a car moves.
    if (live.shadowsDirty && (!low || tick.current++ % 2 === 0)) {
      gl.shadowMap.needsUpdate = true;
      live.shadowsDirty = false;
    }
    main.current.intensity = 235 * lamp;
    second.current.intensity = 150 * lamp;
    gateLamp.current.intensity = 60 * lamp;
    ambient.current.intensity = 0.75 + 0.3 * mood.lamp;
    glares.current.forEach((g, i) => { if (g) g.material.opacity = 0.95 * mood.lamp * MASTS[i].power ** 0.5; });
  });

  return (
    <>
      <hemisphereLight ref={ambient} args={['#6f86ad', '#1b1712', 0.4]} />
      {aim.map((o, i) => <primitive key={i} object={o} />)}
      <spotLight
        ref={main} target={aim[0]} position={[6, 15, 5.5]} color="#ffcb91" angle={1.16} penumbra={1} decay={1.55} distance={70}
        castShadow shadow-mapSize={[shadow, shadow]} shadow-bias={-0.0006} shadow-normalBias={0.04} shadow-camera-near={3} shadow-camera-far={60}
      />
      <spotLight ref={second} target={aim[1]} position={[-14, 13, 4]} color="#ffbd7c" angle={1.05} penumbra={1} decay={1.55} distance={50} />
      <spotLight ref={gateLamp} target={aim[2]} position={[29, 8, -9]} color="#ffe0b8" angle={0.9} penumbra={1} decay={1.6} distance={26} />
      {MASTS.map((m, i) => (
        <sprite key={m.x} ref={(o) => { glares.current[i] = o; }} position={[m.x, 7.7, m.z + 0.1]} scale={5.5 * m.power ** 0.4} raycast={() => null}>
          <spriteMaterial map={glowTexture()} color="#ffe2bd" blending={AdditiveBlending} depthWrite={false} transparent fog={false} />
        </sprite>
      ))}
      <Environment frames={1} resolution={128} environmentIntensity={0.55}>
        <color attach="background" args={['#0a1019']} />
        <Lightformer form="rect" color="#ffcf9c" intensity={5} position={[3, 8, 1]} rotation-x={Math.PI / 2} scale={[4, 3, 1]} />
        <Lightformer form="rect" color="#86a8da" intensity={1.4} position={[0, 4, -10]} scale={[18, 3, 1]} />
        <Lightformer form="rect" color="#ffb978" intensity={1.6} position={[-10, 2, 0]} rotation-y={Math.PI / 2} scale={[12, 1, 1]} />
        <Lightformer form="rect" color="#3ee592" intensity={0.7} position={[10, 1, 2]} rotation-y={-Math.PI / 2} scale={[10, 0.6, 1]} />
      </Environment>
    </>
  );
}

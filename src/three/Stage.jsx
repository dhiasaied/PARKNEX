import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei/core/PerformanceMonitor.js';
import { PCFShadowMap } from 'three';
import { quality } from '../lib/device.js';
import BayLights from './BayLights.jsx';
import BayMarker from './BayMarker.jsx';
import CameraRig from './CameraRig.jsx';
import City from './City.jsx';
import Deck from './Deck.jsx';
import Fleet from './Fleet.jsx';
import Gate from './Gate.jsx';
import Lighting from './Lighting.jsx';
import StoryCar from './StoryCar.jsx';

/**
 * One canvas for the whole site. It lives in its own element, and each page
 * lends it a place with <StageSlot/>, so changing page never reloads the scene.
 */
const host = document.createElement('div');
host.className = 'stage';
const store = document.createElement('div');
store.className = 'stage-store';
document.body.append(store);
store.append(host);

let current = null;
let notify = () => {};
const setSlot = (mode) => {
  current = mode;
  notify(mode);
};

export function StageSlot({ className, mode }) {
  const ref = useRef();
  useLayoutEffect(() => {
    ref.current.append(host);
    setSlot(mode);
    return () => {
      store.append(host);
      setSlot(null);
    };
  }, [mode]);
  return <div ref={ref} className={className} />;
}

export default function Stage({ tip, onReady }) {
  const [settings] = useState(quality);
  const [dpr, setDpr] = useState(settings.dpr);
  const [mode, setMode] = useState(null);

  useEffect(() => {
    notify = setMode;
    setMode(current);
    return () => { notify = () => {}; };
  }, []);

  return createPortal(
    <Canvas
      shadows={{ type: PCFShadowMap }}
      dpr={dpr}
      frameloop={mode ? 'always' : 'never'}
      camera={{ fov: 32, near: 0.5, far: 420, position: [0, 45, 29] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={(state) => {
        const { gl } = state;
        if (import.meta.env.DEV) window.__parknexScene = state.get;
        gl.shadowMap.autoUpdate = false;
        gl.toneMappingExposure = 1.12;
        onReady();
      }}
      style={{ touchAction: 'pan-y' }}
      aria-label="3D view of the rooftop with 50 parking bays"
    >
      <color attach="background" args={['#05080d']} />
      <fog attach="fog" args={['#05080d', 85, 260]} />
      <PerformanceMonitor flipflops={2} onDecline={() => setDpr((d) => Math.max(0.8, d * 0.8))} />
      <CameraRig panel={mode === 'map'} />
      <Lighting shadow={settings.shadow} low={settings.low} />
      <City />
      <Deck size={settings.deck} low={settings.low} map={mode === 'map'} />
      <Gate />
      <Fleet low={settings.low} />
      <BayLights map={mode === 'map'} />
      <BayMarker tip={tip} />
      {mode === 'site' && <StoryCar />}
    </Canvas>,
    host,
  );
}

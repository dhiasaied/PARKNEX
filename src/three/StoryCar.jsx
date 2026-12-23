import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { scroll } from '../lib/scroll.js';
import { useStore } from '../state/store.js';
import { BAY_BY_ID } from './layout.js';
import { rampUp, wayIn } from './routes.js';
import { addCar, busy, gate, removeCar, scene } from './traffic.js';

export const STORY_BAY = 'B09';
const PLATE = '215 TUN 4821';
const clamp = (v) => Math.min(1, Math.max(0, v));
const p = new Vector3(), t = new Vector3();

/** A car driven by the scroll bar through "How it works": ramp, barrier, bay. */
export default function StoryCar() {
  const run = useMemo(() => ({ car: null, up: rampUp(), way: wayIn(BAY_BY_ID[STORY_BAY]), last: -1 }), []);

  useEffect(() => () => {
    if (run.car) removeCar(run.car);
    run.car = null;
    gate.scroll = 0;
  }, [run]);

  useFrame(() => {
    const s = scroll.shot;
    const { bays, film } = useStore.getState();
    const free = bays.find((b) => b.id === STORY_BAY).status === 'free';
    const show = s > 1.25 && s < 3.6 && free && !film && !(busy() && !run.car);
    if (!show) {
      if (run.car) { removeCar(run.car); run.car = null; gate.scroll = 0; gate.scan = 0; gate.text = 'WELCOME'; run.last = -1; }
      return;
    }
    run.car ??= addCar({ type: 'sedan', color: '#e9ebea', plate: PLATE });
    if (run.last === s) return;
    run.last = s;
    const climb = clamp((s - 1.25) / 0.55);
    const drive = clamp((s - 2.22) / 0.72);
    const [curve, k] = drive > 0 ? [run.way, drive] : [run.up, climb];
    curve.getPointAt(k, p);
    curve.getTangentAt(k, t);
    Object.assign(run.car, { x: p.x, y: p.y, z: p.z, heading: Math.atan2(t.x, t.z), pitch: Math.asin(t.y), lights: drive < 1 ? 1 : 0, dirty: true, scale: clamp((3.6 - s) / 0.15) });
    gate.scan = clamp((s - 1.72) / 0.3);
    gate.scroll = clamp((s - 2.02) / 0.2) * (1 - clamp((s - 2.55) / 0.2));
    gate.text = s < 1.8 ? 'WELCOME' : s < 2.05 ? PLATE : `BAY ${STORY_BAY}`;
    scene.shadowsDirty = true;
  });
  return null;
}

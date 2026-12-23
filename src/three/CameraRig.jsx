import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import gsap from 'gsap';
import { useStore } from '../state/store.js';
import { scroll } from '../lib/scroll.js';
import { reducedMotion } from '../lib/device.js';
import { BAY_BY_ID } from './layout.js';
import { scene } from './traffic.js';
import { SHOTS, MAP_SHOT, blend, frame } from './shots.js';

const pose = () => ({ p: new Vector3(), t: new Vector3(), fov: 32, side: 0, rise: 0 });
const damp = (k, dt) => 1 - Math.exp(-k * dt);

/** Decides where the camera is: scroll story, chosen bay, filmed arrival or panel map. */
export default function CameraRig({ panel }) {
  const { camera, size } = useThree();
  const selected = useStore((s) => s.selected);
  const filming = useStore((s) => Boolean(s.film));
  const mode = panel ? 'map' : filming ? 'film' : selected ? `bay:${selected}` : 'story';

  const rig = useMemo(() => ({ now: pose(), from: pose(), want: pose(), a: pose(), b: pose(), k: { v: 1 }, chase: pose(), sway: { x: 0, y: 0 }, ready: false, mode: null }), []);
  const tween = useRef();

  useEffect(() => {
    if (!rig.ready) return undefined;
    blend(rig.now, rig.now, 0, rig.from);
    rig.k.v = 0;
    rig.chaseReady = false;
    const still = reducedMotion() || mode === 'map' || rig.mode === 'map';
    tween.current?.kill();
    tween.current = gsap.to(rig.k, { v: 1, duration: still ? 0.01 : mode === 'story' ? 1.4 : 1.7, ease: 'power3.inOut' });
    rig.mode = mode;
    return undefined;
  }, [mode, rig]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const aspect = size.width / size.height;
    const { want } = rig;

    if (mode === 'map') {
      frame(MAP_SHOT, aspect, want, false);
    } else if (mode === 'film' && scene.star) {
      const car = scene.star;
      const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
      const { chase } = rig;
      const tall = aspect < 0.85;
      const back = tall ? 11 : 8.5;
      const goal = rig.goal ??= new Vector3();
      goal.set(car.x - fx * back - fz * 2.4, car.y + (tall ? 7 : 4.7), car.z - fz * back + fx * 2.4);
      const aim = rig.aim ??= new Vector3();
      aim.set(car.x + fx * 2.5, car.y + 0.6, car.z + fz * 2.5);
      if (!rig.chaseReady) { chase.p.copy(goal); chase.t.copy(aim); rig.chaseReady = true; }
      chase.p.lerp(goal, damp(2.1, dt));
      chase.t.lerp(aim, damp(4.5, dt));
      want.p.copy(chase.p);
      want.t.copy(chase.t);
      Object.assign(want, { fov: 42, side: 0, rise: tall ? 0.05 : 0.06 });
    } else if (mode.startsWith('bay:')) {
      const bay = BAY_BY_ID[mode.slice(4)];
      const tall = size.width < 760;
      const far = tall ? 1.95 : 1;
      want.p.set(bay.x, 14.5 * far, bay.z + 6.2 * far);
      want.t.set(bay.x, 0, bay.z);
      const drawer = Math.min(500, size.width * 0.44);
      Object.assign(want, { fov: 34, side: tall ? 0 : -drawer / 2 / size.width, rise: tall ? 0.31 : 0 });
    } else {
      const i = Math.min(SHOTS.length - 2, Math.floor(scroll.shot));
      frame(SHOTS[i], aspect, rig.a);
      frame(SHOTS[i + 1], aspect, rig.b);
      blend(rig.a, rig.b, scroll.shot - i, want);
    }

    if (!rig.ready) {
      rig.ready = true;
      rig.mode = mode;
    }
    if (rig.k.v < 1) blend(rig.from, want, rig.k.v, rig.now);
    else blend(want, want, 0, rig.now);

    const { now, sway } = rig;
    const calm = mode === 'map' || reducedMotion() ? 0 : 1;
    sway.x += (state.pointer.x * calm - sway.x) * damp(2.5, dt);
    sway.y += (state.pointer.y * calm - sway.y) * damp(2.5, dt);
    const reach = now.p.distanceTo(now.t) * 0.022;
    camera.position.copy(now.p);
    camera.position.x += sway.x * reach;
    camera.position.y += sway.y * reach * 0.5;
    camera.up.set(0, 1, 0);
    camera.lookAt(now.t);
    camera.fov = now.fov;
    camera.setViewOffset(size.width, size.height, -now.side * size.width, now.rise * size.height, size.width, size.height);
    camera.updateMatrixWorld();
  }, -1);

  return null;
}

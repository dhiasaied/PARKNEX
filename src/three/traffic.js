import gsap from 'gsap';
import { Vector3 } from 'three';
import { backOut, rampDown, rampUp, wayIn, wayOut } from './routes.js';

/**
 * The cars and the barrier, kept outside React because they change every frame.
 * Fleet and Gate read these objects; GSAP writes to them.
 */
export const gate = { open: 0, scroll: 0, scan: 0, text: 'WELCOME' };
export const cars = new Map();
export const scene = { shadowsDirty: true, version: 0, star: null };

let nextId = 1;
let running = null;
const point = new Vector3();
const tangent = new Vector3();

export function addCar({ type, color, plate, x = 0, y = 0, z = 0, heading = 0 }) {
  const car = { id: nextId++, type, color, plate, x, y, z, heading, pitch: 0, scale: 1, lights: 0, brake: 0, speed: 0, dirty: true };
  cars.set(car.id, car);
  scene.version++;
  scene.shadowsDirty = true;
  return car;
}

export function removeCar(car) {
  cars.delete(car.id);
  scene.version++;
  scene.shadowsDirty = true;
}

function place(car, curve, t, reverse) {
  curve.getPointAt(t, point);
  curve.getTangentAt(t, tangent);
  if (reverse) tangent.negate();
  car.x = point.x;
  car.y = point.y;
  car.z = point.z;
  car.heading = Math.atan2(tangent.x, tangent.z);
  car.pitch = Math.asin(Math.max(-1, Math.min(1, tangent.y)));
  car.dirty = true;
  scene.shadowsDirty = true;
}

function drive(car, curve, { speed = 7, reverse = false, ease = 'power1.inOut' } = {}) {
  const at = { t: 0 };
  return gsap.to(at, {
    t: 1,
    duration: curve.getLength() / speed,
    ease,
    onUpdate: () => place(car, curve, at.t, reverse),
  });
}

const openGate = (tl, at) => tl.to(gate, { open: 1, duration: 1, ease: 'power2.inOut' }, at);
const closeGate = (tl, at) => tl.to(gate, { open: 0, duration: 1.1, ease: 'power2.inOut' }, at);
const say = (text) => () => { gate.text = text; };

function run(tl) {
  running = tl;
  tl.eventCallback('onComplete', () => { if (running === tl) running = null; });
  return tl;
}

export const busy = () => Boolean(running);

/** Jumps a drive already in progress to its end so a new one can start. */
export function settle() {
  running?.progress(1);
  running = null;
}

/** Up the ramp, plate read, barrier, then into the bay. */
export function arrive(bay, guest, { onRead, onOpen, onPark, onDone, slow = false } = {}) {
  settle();
  const first = rampUp();
  const start = first.getPoint(0);
  const car = addCar({ ...guest, x: start.x, y: start.y, z: start.z, heading: -Math.PI / 2 });
  car.lights = 1;
  const way = wayIn(bay);
  const tl = gsap.timeline();
  tl.add(drive(car, first, { speed: slow ? 6 : 7, ease: 'power2.out' }))
    .addLabel('gate', '-=0.2')
    .call(() => { say(guest.plate)(); onRead?.(); }, null, 'gate')
    .fromTo(gate, { scan: 0 }, { scan: 1, duration: slow ? 1.5 : 0.8, ease: 'none' }, 'gate')
    .set(gate, { scan: 0 })
    .call(() => { say(`BAY ${bay.id}`)(); onOpen?.(); });
  openGate(tl, '>');
  tl.add(drive(car, way, { speed: slow ? 5.6 : 6.6 }), '-=0.35').addLabel('park');
  closeGate(tl, '-=2.4');
  tl.call(() => { car.lights = 0; onPark?.(car); }, null, 'park')
    .call(say('WELCOME'), null, 'park+=0.8')
    .call(() => onDone?.(car), null, 'park+=0.9');
  return { car, timeline: run(tl) };
}

export function depart(bay, car, { onClear, onDone } = {}) {
  settle();
  const tl = gsap.timeline();
  tl.set(car, { lights: 1 })
    .add(drive(car, backOut(bay), { speed: 3, reverse: true }))
    .call(() => onClear?.())
    .add(drive(car, wayOut(bay), { speed: 7 }))
    .call(say('GOODBYE'));
  openGate(tl, '>-0.2');
  tl.add(drive(car, rampDown(wayOut(bay).getPoint(1)), { speed: 7, ease: 'power1.in' }))
    .call(() => { removeCar(car); say('WELCOME')(); onDone?.(); });
  closeGate(tl, '<1.2');
  return run(tl);
}

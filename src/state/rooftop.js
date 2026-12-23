import gsap from 'gsap';
import { BAY_BY_ID } from '../three/layout.js';
import { addCar, arrive, busy, cars, depart, removeCar, scene, settle } from '../three/traffic.js';
import { makeVisitor } from '../data/seed.js';
import { useStore } from './store.js';

/** Joins the store (who is where) to the traffic engine (what moves). */
const parked = new Map();
const store = () => useStore.getState();

export function parkSeededCars() {
  if (cars.size) return;
  store().bays.forEach((bay) => {
    if (!bay.car) return;
    const { x, z, heading } = BAY_BY_ID[bay.id];
    parked.set(bay.id, addCar({ ...bay.car, x, z, heading }));
  });
}

export function sendIn(bayId, guest) {
  settle();
  store().expect(bayId);
  arrive(BAY_BY_ID[bayId], guest, {
    onPark: (car) => {
      parked.set(bayId, car);
      store().checkIn(bayId, guest);
    },
  });
}

export function sendOut(bayId) {
  const car = parked.get(bayId);
  if (!car || store().bay(bayId).status !== 'taken') return;
  settle();
  parked.delete(bayId);
  depart(BAY_BY_ID[bayId], car, { onClear: () => store().checkOut(bayId) });
}

/** Films the arrival of a booked car, then leaves the rooftop as it was. */
let film = null;
export function filmArrival(booking, onEnd) {
  const { setFilm } = store();
  const { car, timeline } = arrive(BAY_BY_ID[booking.bay], booking, {
    slow: true,
    onRead: () => setFilm({ step: 1, booking }),
    onOpen: () => setFilm({ step: 2, booking }),
    onPark: () => setFilm({ step: 3, booking }),
  });
  scene.star = car;
  film = { car, timeline, onEnd };
  setFilm({ step: 0, booking });
  timeline.eventCallback('onComplete', () => gsap.delayedCall(1.6, endFilm));
}

export function endFilm() {
  if (!film) return;
  const { car, timeline, onEnd } = film;
  film = null;
  timeline.eventCallback('onComplete', null);
  if (timeline.progress() < 1) settle();
  scene.star = null;
  store().setFilm(null);
  gsap.to(car, { scale: 0, duration: 0.45, ease: 'power2.in', onUpdate: () => { car.dirty = true; }, onComplete: () => removeCar(car) });
  settle();
  onEnd?.();
}

/** Every few seconds a visitor arrives or leaves, so the counter is really live. */
export function startLife(interval = 15) {
  const tick = () => {
    call = gsap.delayedCall(interval, tick);
    const { bays, selected, hover, film: filming, introDone } = store();
    if (document.hidden || filming || busy() || !introDone) return;
    const open = (b) => b.id !== selected && b.id !== hover;
    const free = bays.filter((b) => b.status === 'free' && !b.next && open(b));
    const taken = bays.filter((b) => b.status === 'taken' && open(b) && b.id !== 'A02');
    const arrival = free.length > 27 || (free.length > 21 && Math.random() < 0.5);
    const list = arrival ? free : taken;
    if (!list.length) return;
    const { id } = list[Math.floor(Math.random() * list.length)];
    if (arrival) sendIn(id, makeVisitor());
    else sendOut(id);
  };
  let call = gsap.delayedCall(6, tick);
  return () => call.kill();
}

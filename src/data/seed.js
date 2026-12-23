import { BAYS } from '../three/layout.js';
import { seeded } from '../lib/random.js';
import { addHours } from '../lib/time.js';
import { priceOf } from '../lib/pricing.js';
import { CAR_COLORS, HOUR_OPTIONS } from './config.js';

const FIRST = ['Lina', 'Youssef', 'Meriem', 'Aziz', 'Salma', 'Omar', 'Ines', 'Hedi', 'Nour', 'Skander', 'Amel', 'Tarek'];
const LAST = ['Trabelsi', 'Gharbi', 'Mansour', 'Jaziri', 'Ayadi', 'Bouazizi', 'Khelifi', 'Sassi', 'Mejri', 'Haddad'];

const rnd = seeded(41);
export const TYPES = ['sedan', 'suv', 'hatch', 'pickup'];
const isLarge = (type) => type === 'suv' || type === 'pickup';

const TAKEN = ['A02', 'A06', 'A07', 'A08', 'A12', 'A13', 'A15', 'A17', 'B03', 'B04', 'B08', 'B10', 'B14', 'B16', 'C06', 'C10', 'C13', 'C15'];
const MEMBERS = { C01: true, C02: true, C03: false, C04: true };
const RESERVED = ['A10', 'B06', 'C08'];
const LATER = { A04: 3, B12: 5, C12: 4, A14: 8 };

export const makePlate = () => `${rnd.int(140, 254)} TUN ${rnd.int(1000, 9999)}`;
const makeName = () => `${rnd.pick(FIRST)} ${rnd.pick(LAST)}`;

export function makeVisitor() {
  const type = rnd.pick(['sedan', 'sedan', 'suv', 'hatch', 'hatch', 'pickup']);
  const vehicle = isLarge(type) ? 'large' : 'car';
  const rate = rnd() < 0.7 ? 'hour' : 'day';
  const hours = rate === 'day' ? 12 : rnd.pick(HOUR_OPTIONS);
  return { type, vehicle, rate, hours, plate: makePlate(), name: makeName(), color: rnd.pick(CAR_COLORS) };
}

const roundHalf = (d) => {
  const r = new Date(d);
  r.setMinutes(r.getMinutes() < 30 ? 30 : 60, 0, 0);
  return r;
};

/** Builds a believable evening around the current time. */
export function seedRooftop(now = new Date()) {
  const movements = [];
  const reservations = [];
  const members = [];

  const bays = BAYS.map(({ id }) => {
    if (TAKEN.includes(id)) {
      const guest = makeVisitor();
      if (id === 'A07') Object.assign(guest, { type: 'suv', color: '#d99a12' });
      const inAt = addHours(now, -rnd.range(0.2, Math.min(guest.hours - 0.3, 5)));
      const until = addHours(inAt, guest.hours);
      movements.push({ id: `m-${id}`, at: inAt, kind: 'in', bay: id, plate: guest.plate, name: guest.name, rate: guest.rate, hours: guest.hours, paid: 0 });
      return { id, status: 'taken', car: { ...guest, since: inAt, until } };
    }
    if (id in MEMBERS) {
      const guest = { ...makeVisitor(), rate: 'month', type: rnd.pick(['sedan', 'hatch']) };
      members.push({ bay: id, name: guest.name, plate: guest.plate, renews: addHours(now, 24 * rnd.int(3, 27)) });
      return { id, status: 'member', car: MEMBERS[id] ? guest : null };
    }
    if (RESERVED.includes(id)) {
      const guest = makeVisitor();
      const start = roundHalf(addHours(now, 0.4 + RESERVED.indexOf(id) * 0.8));
      const booking = { id: `r-${id}`, bay: id, ...guest, start, end: addHours(start, guest.hours), total: priceOf(guest), createdAt: addHours(now, -2), source: 'web' };
      reservations.push(booking);
      return { id, status: 'reserved', booking: booking.id };
    }
    if (id in LATER) {
      const from = roundHalf(addHours(now, LATER[id]));
      return { id, status: 'free', next: { from, to: addHours(from, 12) } };
    }
    return { id, status: 'free' };
  });

  // Cars that came and left earlier, so the takings are not empty.
  for (let i = 0; i < 9; i++) {
    const guest = makeVisitor();
    movements.push({ id: `o-${i}`, at: addHours(now, -rnd.range(0.3, 5)), kind: 'out', bay: rnd.pick(BAYS).id, plate: guest.plate, name: guest.name, rate: guest.rate, hours: guest.hours, paid: priceOf(guest) });
  }
  movements.sort((a, b) => b.at - a.at);
  return { bays, reservations, members, movements };
}

/** Thirteen past days of demo takings; today is added live by the panel. */
export function seedTakings(now = new Date()) {
  const r = seeded(9);
  return Array.from({ length: 13 }, (_, i) => {
    const day = addHours(now, -24 * (13 - i));
    const weekend = [0, 6].includes(day.getDay());
    return { day, total: Math.round(r.range(weekend ? 260 : 420, weekend ? 420 : 690)) };
  });
}

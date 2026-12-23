import { create } from 'zustand';
import { seedRooftop } from '../data/seed.js';
import { addHours, when } from '../lib/time.js';
import { priceOf } from '../lib/pricing.js';

const KEY = 'parknex.bookings';
const DATES = ['start', 'end', 'createdAt'];

const uid = () => Math.random().toString(36).slice(2, 9);

function loadMine() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY)) ?? [];
    return saved
      .map((b) => ({ ...b, ...Object.fromEntries(DATES.map((k) => [k, new Date(b[k])])) }))
      .filter((b) => b.end > new Date());
  } catch {
    return [];
  }
}

const saveMine = (reservations) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(reservations.filter((r) => r.mine)));
  } catch {
    // Private mode without storage: the booking simply lasts until the page closes.
  }
};

function initialState() {
  const seed = seedRooftop();
  for (const booking of loadMine()) {
    const bay = seed.bays.find((b) => b.id === booking.bay);
    if (bay?.status !== 'free') continue;
    Object.assign(bay, { status: 'reserved', booking: booking.id });
    seed.reservations.unshift(booking);
  }
  return seed;
}

const patch = (list, id, next) => list.map((b) => (b.id === id ? { ...b, ...next } : b));

export const useStore = create((set, get) => ({
  ...initialState(),
  hover: null,
  selected: null,
  drawer: 'closed',
  confirmed: null,
  film: null,
  toast: null,
  introDone: false,
  mapBay: 'A07',

  bay: (id) => get().bays.find((b) => b.id === id),
  setHover: (hover) => get().hover !== hover && set({ hover }),
  setMapBay: (mapBay) => set({ mapBay }),
  finishIntro: () => set({ introDone: true }),
  setFilm: (film) => set({ film }),
  notify: (title, text) => set({ toast: { id: uid(), title, text } }),
  dismissToast: () => set({ toast: null }),

  openBay: (id) => {
    if (get().bay(id)?.status !== 'free') return;
    set({ selected: id, hover: null, drawer: 'form', confirmed: null });
  },
  openBestBay: () => {
    const best = get().bays.find((b) => b.status === 'free' && !b.next && b.id > 'B') ?? get().bays.find((b) => b.status === 'free');
    if (best) get().openBay(best.id);
    else get().notify('The rooftop is full', 'Try again in a few minutes.');
  },
  closeDrawer: () => set({ drawer: 'closed', selected: null, confirmed: null }),

  book: (draft, bayId, end) => {
    const booking = {
      id: uid(), bay: bayId, mine: true, source: 'web',
      plate: draft.plate, name: draft.name.trim(), phone: draft.phone.trim(),
      rate: draft.rate, hours: draft.hours, vehicle: draft.vehicle,
      type: draft.vehicle === 'large' ? 'suv' : 'sedan', color: '#e9ebea',
      start: draft.start, end, total: priceOf(draft), createdAt: new Date(),
    };
    const reservations = [booking, ...get().reservations];
    saveMine(reservations);
    set({
      reservations,
      bays: patch(get().bays, bayId, { status: 'reserved', booking: booking.id }),
      drawer: 'done',
      confirmed: booking,
      toast: { id: uid(), title: 'New booking from the site', text: `${booking.plate}, bay ${bayId}, ${when(booking.start)}` },
    });
    return booking;
  },

  cancelBooking: (id) => {
    const booking = get().reservations.find((r) => r.id === id);
    if (!booking) return;
    const reservations = get().reservations.filter((r) => r.id !== id);
    saveMine(reservations);
    set({ reservations, bays: patch(get().bays, booking.bay, { status: 'free', booking: undefined }) });
  },

  /** Marks a bay as spoken for while its car is still on the ramp. */
  expect: (bayId) => set({ bays: patch(get().bays, bayId, { status: 'arriving' }) }),

  checkIn: (bayId, guest) => {
    const now = new Date();
    const reservations = get().reservations.filter((r) => r.bay !== bayId);
    saveMine(reservations);
    set({
      reservations,
      bays: patch(get().bays, bayId, { status: 'taken', booking: undefined, car: { ...guest, since: now, until: guest.end ?? addHours(now, guest.hours) } }),
      movements: [{ id: uid(), at: now, kind: 'in', bay: bayId, plate: guest.plate, name: guest.name, rate: guest.rate, hours: guest.hours, paid: 0 }, ...get().movements],
    });
  },

  checkOut: (bayId) => {
    const { car } = get().bay(bayId);
    const paid = priceOf(car);
    set({
      bays: patch(get().bays, bayId, { status: 'free', car: undefined }),
      movements: [{ id: uid(), at: new Date(), kind: 'out', bay: bayId, plate: car.plate, name: car.name, rate: car.rate, hours: car.hours, paid }, ...get().movements],
    });
  },
}));

export const freeCount = (s) => s.bays.reduce((n, b) => n + (b.status === 'free'), 0);

export function describeBay(bay, reservations = [], now = new Date()) {
  switch (bay.status) {
    case 'free':
      return { tone: 'free', label: 'Free', detail: bay.next ? `Free until ${when(bay.next.from, now)}` : 'Free all day' };
    case 'taken':
      return { tone: 'taken', label: 'Taken', detail: `Taken until ${when(bay.car.until, now)}` };
    case 'reserved': {
      const r = reservations.find((x) => x.id === bay.booking);
      return { tone: 'reserved', label: r?.mine ? 'Yours' : 'Reserved', detail: r ? `Arriving ${when(r.start, now)}` : 'Reserved' };
    }
    case 'arriving':
      return { tone: 'reserved', label: 'Arriving', detail: 'Its car is on the ramp' };
    default:
      return { tone: 'member', label: 'Monthly', detail: 'Held for a monthly member' };
  }
}

import { isPlate, plateKey } from './plate.js';
import { addHours } from './time.js';
import { priceOf, stayHours } from './pricing.js';

const overlaps = (a0, a1, b0, b1) => a0 < b1 && b0 < a1;

/** A bay can be booked if it is free now and nothing else overlaps the stay. */
export function fits(bay, start, end) {
  if (bay.status !== 'free') return false;
  if (!bay.next) return true;
  return !overlaps(+new Date(start), +new Date(end), +new Date(bay.next.from), +new Date(bay.next.to));
}

/** Closest free bay for the same stay, by bay order. */
export function alternative(bays, wanted, start, end) {
  const index = bays.findIndex((b) => b.id === wanted);
  return bays
    .map((bay, i) => ({ bay, gap: Math.abs(i - index) }))
    .filter(({ bay }) => bay.id !== wanted && fits(bay, start, end))
    .sort((a, b) => a.gap - b.gap)[0]?.bay ?? null;
}

/** Checks a draft and says, in one sentence, the next thing to fix. */
export function checkDraft(draft, bay, reservations) {
  if (!draft.start) return { ok: false, field: 'start', message: 'Choose your arrival time' };
  const end = addHours(draft.start, stayHours(draft));
  if (!fits(bay, draft.start, end)) return { ok: false, field: 'bay', message: 'Bay already booked for that time' };
  if (!isPlate(draft.plate)) return { ok: false, field: 'plate', message: 'Enter your plate' };
  if (reservations.some((r) => plateKey(r.plate) === plateKey(draft.plate)))
    return { ok: false, field: 'plate', message: 'This plate already holds a bay' };
  if (draft.name.trim().length < 2) return { ok: false, field: 'name', message: 'Enter your name' };
  return { ok: true, end, total: priceOf(draft) };
}

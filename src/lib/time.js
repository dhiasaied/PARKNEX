const HOUR = 3600e3;
const pad = (n) => String(n).padStart(2, '0');

export const addHours = (date, hours) => new Date(new Date(date).getTime() + hours * HOUR);
export const clock = (date) => {
  const d = new Date(date);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
export const longDay = (date) => new Date(date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
export const shortDay = (date) => new Date(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

/** "21:00" today, "Tue 23 Dec, 21:00" any other day. */
export const when = (date, now = new Date()) => (sameDay(date, now) ? clock(date) : `${shortDay(date)}, ${clock(date)}`);

/** Half-hour arrival times still bookable on a given day. */
export function slotsFor(day, now = new Date()) {
  const slots = [];
  for (let m = 0; m < 24 * 60; m += 30) {
    const slot = new Date(day);
    slot.setHours(0, m, 0, 0);
    if (slot.getTime() > now.getTime() + 5 * 60e3) slots.push(slot);
  }
  return slots;
}

/** The next seven days, skipping today once its last slot has gone. */
export function bookableDays(now = new Date(), count = 7) {
  const days = [];
  for (let i = 0; days.length < count; i++) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i);
    if (slotsFor(d, now).length) days.push(d);
  }
  return days;
}

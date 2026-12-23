import { CURRENCY, RATES, VEHICLES } from '../data/config.js';

export const money = (n) => `${Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 })} ${CURRENCY}`;

export const stayHours = ({ rate, hours }) =>
  rate === 'hour' ? hours : rate === 'day' ? RATES.day.hours : RATES.month.days * 24;

export function priceOf({ rate, hours = 1, vehicle = 'car' }) {
  const base = rate === 'hour' ? RATES.hour.price * hours : RATES[rate].price;
  return Math.round(base * VEHICLES[vehicle].factor * 10) / 10;
}

/** Cheapest way to stay a number of hours, mixing 12-hour passes and single hours. */
export function cheapestStay(hours, vehicle = 'car') {
  let best = null;
  for (let passes = 0; passes <= Math.ceil(hours / RATES.day.hours); passes++) {
    const singles = Math.max(0, hours - passes * RATES.day.hours);
    const total = (passes * RATES.day.price + singles * RATES.hour.price) * VEHICLES[vehicle].factor;
    if (!best || total < best.total) best = { passes, singles, total: Math.round(total * 10) / 10 };
  }
  return { ...best, hourly: priceOf({ rate: 'hour', hours, vehicle }) };
}

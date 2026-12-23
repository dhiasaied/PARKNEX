/** Business settings. Everything here is demo data: change it to fit a real garage. */
export const GARAGE = {
  name: 'PARKNEX',
  level: 'Rooftop',
  city: 'Tunis',
  area: 'City centre, Tunis',
  maxHeight: '2.10 m',
  holdMinutes: 30,
};

export const CURRENCY = 'TND';

export const RATES = {
  hour: { id: 'hour', label: 'Hourly', price: 3, note: 'Pay only for the hours you stay.' },
  day: { id: 'day', label: '12-hour pass', price: 18, hours: 12, note: 'Covers a full working day.' },
  month: { id: 'month', label: 'Monthly', price: 180, days: 30, note: 'The same bay, day and night, for 30 days.' },
};

export const HOUR_OPTIONS = [1, 2, 3, 4, 6];

export const VEHICLES = {
  car: { id: 'car', label: 'Car', factor: 1 },
  large: { id: 'large', label: 'SUV or pickup', factor: 1.2 },
};

export const CAR_COLORS = ['#0f1216', '#1b2027', '#cfd3d6', '#e9ebea', '#7d858c', '#430d11', '#22405f', '#2c3a33', '#4b4038'];

import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPlate, isPlate } from '../src/lib/plate.js';
import { cheapestStay, priceOf } from '../src/lib/pricing.js';
import { alternative, checkDraft, fits } from '../src/lib/booking.js';
import { bookableDays, slotsFor } from '../src/lib/time.js';
import { bookingToIcs } from '../src/lib/ics.js';
import { buildBays } from '../src/three/layout.js';

const at = (h, m = 0) => new Date(2026, 11, 22, h, m);
const free = { id: 'A03', status: 'free' };
const draft = { rate: 'hour', hours: 2, vehicle: 'car', start: at(20), plate: '215 TUN 4821', name: 'Lina' };

test('plates are formatted while typing', () => {
  assert.equal(formatPlate('215tun4821'), '215 TUN 4821');
  assert.equal(formatPlate('215t'), '215 T');
  assert.equal(formatPlate('215 TUN'), '215 TUN');
  assert.equal(formatPlate('2154821'), '215 TUN 4821');
  assert.equal(formatPlate('ab-123-cd'), 'AB123CD');
});

test('only complete plates are accepted', () => {
  assert.ok(isPlate('215 TUN 4821'));
  assert.ok(isPlate('AB123CD'));
  assert.ok(!isPlate('215 TUN'));
  assert.ok(!isPlate('ABCD'));
  assert.ok(!isPlate(''));
});

test('prices follow the rate, the hours and the vehicle', () => {
  assert.equal(priceOf({ rate: 'hour', hours: 4 }), 12);
  assert.equal(priceOf({ rate: 'day', vehicle: 'large' }), 21.6);
  assert.equal(priceOf({ rate: 'month' }), 180);
});

test('the estimator switches to a pass when it is cheaper', () => {
  assert.equal(cheapestStay(5).passes, 0);
  assert.equal(cheapestStay(7).total, 18);
  assert.deepEqual([cheapestStay(14).passes, cheapestStay(14).singles], [1, 2]);
});

test('a later booking blocks only the stays that overlap it', () => {
  const bay = { ...free, next: { from: at(21), to: at(23) } };
  assert.ok(fits(bay, at(18), at(21)));
  assert.ok(!fits(bay, at(20), at(22)));
  assert.ok(!fits({ ...free, status: 'taken' }, at(18), at(19)));
  assert.equal(alternative([bay, { ...free, id: 'A04' }], 'A03', at(20), at(22)).id, 'A04');
});

test('a draft reports the first thing to fix', () => {
  assert.equal(checkDraft({ ...draft, start: null }, free, []).field, 'start');
  assert.equal(checkDraft({ ...draft, plate: '21' }, free, []).field, 'plate');
  assert.equal(checkDraft(draft, free, [{ plate: '215TUN4821' }]).field, 'plate');
  const ok = checkDraft(draft, free, []);
  assert.ok(ok.ok);
  assert.equal(ok.total, 6);
  assert.equal(ok.end.getHours(), 22);
});

test('past slots are never offered', () => {
  assert.equal(slotsFor(at(0), at(23, 40)).length, 0);
  assert.equal(slotsFor(at(0), at(21, 10))[0].getHours(), 21);
  assert.equal(bookableDays(at(23, 40))[0].getDate(), 23);
});

test('calendar files escape text and use UTC', () => {
  const ics = bookingToIcs({ id: 'x', createdAt: at(1), start: at(2), end: at(3), bay: 'A01', plate: 'A,1' }, { name: 'P', level: 'L', area: 'City, Tunis' });
  assert.match(ics, /DTSTART:\d{8}T\d{6}Z/);
  assert.match(ics, /City\\, Tunis/);
});

test('the rooftop has 50 uniquely named bays', () => {
  const bays = buildBays();
  assert.equal(bays.length, 50);
  assert.equal(new Set(bays.map((b) => b.id)).size, 50);
});

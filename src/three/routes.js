import { CubicBezierCurve3, CurvePath, LineCurve3, Vector3 } from 'three';
import { AISLE_NORTH as N, AISLE_SOUTH as S, DECK, LANE_X as L } from './layout.js';

const v = (x, z, y = 0) => new Vector3(x, y, z);

/** Chains straight and curved pieces: ['line', p] or ['curve', c1, c2, p]. */
function path(start, ...steps) {
  const chain = new CurvePath();
  let from = start;
  for (const [kind, ...pts] of steps) {
    chain.add(kind === 'line' ? new LineCurve3(from, pts[0]) : new CubicBezierCurve3(from, ...pts));
    from = pts.at(-1);
  }
  return chain;
}

export const WAIT = v(29.6, N);
const RAMP_TOP = v(32, N);
const RAMP_END = v(47, N, -4.6);

export const rampUp = () => path(RAMP_END, ['curve', v(38, N, -1.9), v(35, N, 0), RAMP_TOP], ['line', WAIT]);
export const rampDown = (from) => path(from, ['line', RAMP_TOP], ['curve', v(35, N, 0), v(38, N, -1.9), RAMP_END]);

/** From the barrier to the bay, nose first. */
export function wayIn(bay) {
  const mouth = v(bay.x, bay.mouth);
  const park = v(bay.x, bay.z);
  if (bay.row !== 'C') {
    const turn = v(bay.x + 5, N);
    return path(WAIT, ['line', turn], ['curve', v(bay.x + 1, N), v(bay.x, N + bay.dir * 0.8), mouth], ['line', park]);
  }
  const lane = [['curve', v(L + 1.2, N), v(L, N + 1), v(L, -0.5)], ['line', v(L, 7.5)]];
  if (bay.x > 13) {
    // The last bays sit beside the lane, so the car swings straight round into them.
    return path(WAIT, ['line', v(28, N)], ...lane, ['curve', v(L, 14.2), v(bay.x, 14.4), mouth], ['line', park]);
  }
  return path(
    WAIT, ['line', v(28, N)], ...lane,
    ['curve', v(L, 11.4), v(L - 1, S), v(L - 5, S)],
    ['line', v(bay.x + 5, S)],
    ['curve', v(bay.x + 1, S), v(bay.x, S - 0.8), mouth],
    ['line', park],
  );
}

/** Out of the bay in reverse, ending with the nose towards the exit. */
export function backOut(bay) {
  const aisle = bay.row === 'C' ? S : N;
  const end = v(Math.max(bay.x - 4, DECK.x0 + 2.8), aisle);
  return path(v(bay.x, bay.z), ['line', v(bay.x, bay.mouth)], ['curve', v(bay.x, aisle + bay.dir * 0.8), v(bay.x - 0.6, aisle), end]);
}

export function wayOut(bay) {
  const start = backOut(bay).getPoint(1);
  if (bay.row !== 'C') return path(start, ['line', WAIT]);
  return path(
    start, ['line', v(L - 5, S)],
    ['curve', v(L - 1, S), v(L, S - 0.8), v(L, 7.5)],
    ['line', v(L, -0.5)],
    ['curve', v(L, N + 1), v(L + 1.2, N), v(28, N)],
    ['line', WAIT],
  );
}

/**
 * One camera shot per block of the page. p = position, t = target, fit = metres
 * that must stay visible across the frame, side/rise = where the subject sits
 * (fractions of the frame, positive = right/up). `tall` overrides for portrait.
 */
export const SHOTS = [
  { p: [0, 45, 29], t: [-0.6, 0, -0.6], fov: 32, fit: 57, rise: 0.03, tall: { p: [30, 52, 0], t: [2, 0, 0], fov: 38, fit: 34, rise: 0.09 } },
  { p: [-16, 10.5, 2], t: [-9.5, 0, -12], fov: 36, fit: 17, side: 0.2, tall: { p: [-16, 13, 3], t: [-13, 0, -11.5], fit: 11, rise: 0.17 } },
  { p: [36.6, 3.5, 2.6], t: [28.6, 1, -5], fov: 42, fit: 11, side: 0.17, tall: { p: [36.5, 4.2, 2.6], t: [28, 1.1, -5], fit: 7, rise: 0.17 } },
  { p: [11, 7.4, -9.5], t: [2.4, 0.4, 1.2], fov: 38, fit: 14, side: 0.2, tall: { p: [9, 10, -10], t: [2.25, 0.2, 0.6], fit: 9, rise: 0.17 } },
  { p: [21, 13, 25], t: [4, 0, 1], fov: 36, fit: 26, side: -0.16, tall: { p: [20, 22, 24], t: [4, 0, 1], fit: 20, rise: 0.2 } },
  { p: [-19.5, 9.5, 19.5], t: [-14.4, 0, 6], fov: 36, fit: 16, side: 0.18, tall: { p: [-22, 13, 18], t: [-14.5, 0, 6], fit: 10, rise: 0.2 } },
  { p: [62, 44, 66], t: [-2, -7, 0], fov: 36, fit: 74, side: 0.14, tall: { p: [62, 62, 66], t: [0, -8, 0], fit: 56, rise: 0.16 } },
];

export const MAP_SHOT = { p: [-0.8, 60, 17], t: [-0.8, 0, 0.3], fov: 26, fit: 60 };

const mix = (a, b, k) => a + (b - a) * k;
const resolve = (shot, tall) => ({ side: 0, rise: 0, ...shot, ...(tall ? shot.tall : null) });

/** Copies a shot into `out`, backing the camera off until `fit` metres are visible. */
export function frame(shot, aspect, out, tall = aspect < 0.85) {
  const s = resolve(shot, tall);
  const [dx, dy, dz] = s.p.map((v, i) => v - s.t[i]);
  const need = s.fit / 2 / (Math.tan((s.fov * Math.PI) / 360) * aspect);
  const k = Math.max(1, need / Math.hypot(dx, dy, dz));
  out.p.set(s.t[0] + dx * k, s.t[1] + dy * k, s.t[2] + dz * k);
  out.t.set(...s.t);
  out.fov = s.fov;
  out.side = s.side;
  out.rise = s.rise;
  return out;
}

export function blend(a, b, k, out) {
  out.p.lerpVectors(a.p, b.p, k);
  out.t.lerpVectors(a.t, b.t, k);
  out.fov = mix(a.fov, b.fov, k);
  out.side = mix(a.side, b.side, k);
  out.rise = mix(a.rise, b.rise, k);
  return out;
}

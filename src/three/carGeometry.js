import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Cars are lofted from a few numbers: rounded cross-sections are swept from the
 * rear (-z) to the nose (+z). Each face of the sweep is then sorted into paint,
 * glass, trim or lamp by where it sits, so windows and pillars follow the body.
 */
const SPECS = {
  sedan: {
    length: 4.5, width: 1.82, wheel: 0.33, axles: [-1.36, 1.38],
    body: [[-2.25, 0.86, 0.7], [-2.15, 0.93, 0.9], [-1.75, 0.97, 0.965], [-0.6, 0.955, 1], [0.7, 0.93, 1], [1.35, 0.86, 0.985], [1.95, 0.76, 0.93], [2.17, 0.68, 0.84], [2.25, 0.58, 0.66]],
    cabin: { rear: -1.72, roofRear: -0.78, roofFront: 0.12, front: 1.06, height: 1.43, width: 0.8, belt: 0.88 },
    pillars: [-0.36], seams: [-0.36, 0.72, -1.12],
  },
  suv: {
    length: 4.65, width: 1.9, wheel: 0.38, axles: [-1.4, 1.42],
    body: [[-2.32, 0.98, 0.76], [-2.24, 1.06, 0.93], [-1.8, 1.08, 0.98], [-0.6, 1.08, 1], [0.7, 1.05, 1], [1.4, 1, 0.985], [2.05, 0.9, 0.94], [2.25, 0.8, 0.86], [2.32, 0.66, 0.7]],
    cabin: { rear: -2.2, roofRear: -1.86, roofFront: 0.18, front: 0.98, height: 1.68, width: 0.84, belt: 0.98 },
    pillars: [-0.42, -1.36], seams: [-0.42, 0.7, -1.32], rails: true,
  },
  hatch: {
    length: 4.0, width: 1.76, wheel: 0.32, axles: [-1.24, 1.24],
    body: [[-2, 0.84, 0.74], [-1.93, 0.95, 0.92], [-1.5, 0.98, 0.98], [-0.5, 0.96, 1], [0.6, 0.93, 1], [1.2, 0.87, 0.98], [1.75, 0.77, 0.92], [1.93, 0.68, 0.84], [2, 0.57, 0.68]],
    cabin: { rear: -1.9, roofRear: -1.36, roofFront: 0.04, front: 0.98, height: 1.48, width: 0.78, belt: 0.88 },
    pillars: [-0.42, -1.16], seams: [-0.42, 0.62, -1.12],
  },
  pickup: {
    length: 4.9, width: 1.9, wheel: 0.39, axles: [-1.5, 1.52],
    body: [[-2.45, 1.02, 0.88], [-2.38, 1.06, 0.95], [-1.8, 1.06, 0.98], [-0.6, 1.06, 1], [0.7, 1.05, 1], [1.5, 1.02, 0.985], [2.15, 0.95, 0.95], [2.36, 0.86, 0.88], [2.45, 0.7, 0.74]],
    cabin: { rear: -0.88, roofRear: -0.66, roofFront: 0.42, front: 1.2, height: 1.76, width: 0.83, belt: 0.98 },
    pillars: [-0.1], seams: [-0.1, 0.92, -0.9], bed: [-2.3, -0.98],
  },
};

const RING = 22;
const smooth = (t) => t * t * (3 - 2 * t);

function profile(keys, z) {
  if (z <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) {
    if (z <= keys[i][0]) {
      const t = (z - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
      return keys[i].slice(1).map((v, k) => keys[i - 1][k + 1] + (v - keys[i - 1][k + 1]) * t);
    }
  }
  return keys.at(-1).slice(1);
}

const span = (a, b, step) => {
  const n = Math.max(1, Math.round((b - a) / step));
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
};

const stations = (...lists) => {
  const sorted = lists.flat().sort((a, b) => a - b);
  return sorted.filter((z, i) => i === 0 || z - sorted[i - 1] > 0.004);
};

/** Sweeps rings along z and sorts each face with `kind(z, ring01)`. */
function loft(zs, ringAt, kind) {
  const position = [];
  zs.forEach((z) => {
    for (let j = 0; j <= RING; j++) {
      const a = Math.PI * (1 - j / RING);
      position.push(...ringAt(z, Math.cos(a), Math.sin(a)));
    }
  });
  const groups = {};
  for (let i = 0; i < zs.length - 1; i++) {
    for (let j = 0; j < RING; j++) {
      const name = kind((zs[i] + zs[i + 1]) / 2, Math.abs((j + 0.5) / RING - 0.5) * 2);
      if (!name) continue;
      const a = i * (RING + 1) + j, b = a + 1, c = a + RING + 1, d = c + 1;
      (groups[name] ??= []).push(a, c, b, b, c, d);
    }
  }
  // Normals come from the whole sweep, so paint and glass meet without a seam.
  const whole = new BufferGeometry();
  whole.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  whole.setIndex(Object.values(groups).flat());
  whole.computeVertexNormals();
  return Object.fromEntries(
    Object.entries(groups).map(([name, index]) => {
      const g = new BufferGeometry();
      g.setAttribute('position', whole.attributes.position.clone());
      g.setAttribute('normal', whole.attributes.normal.clone());
      g.setIndex(index);
      return [name, g.toNonIndexed()];
    }),
  );
}

const power = (v, e) => Math.sign(v) * Math.abs(v) ** e;

function tinted(geometry, color) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.deleteAttribute('uv');
  const c = new Color(color);
  const n = g.attributes.position.count;
  const data = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(data, i * 3);
  g.setAttribute('color', new BufferAttribute(data, 3));
  return g;
}

const box = (w, h, d, x, y, z, color, turn = 0) =>
  tinted(new BoxGeometry(w, h, d).rotateY(turn).translate(x, y, z), color);

function cap(ringAt, z, front) {
  // Closes the nose or the tail with a fan.
  const position = [];
  const [, midY] = ringAt(z, 0, 0.6);
  for (let j = 0; j < RING; j++) {
    const at = (k) => { const a = Math.PI * (1 - k / RING); return ringAt(z, Math.cos(a), Math.sin(a)); };
    const p = at(j), q = at(j + 1), m = [0, midY * 0.8, z];
    position.push(...(front ? [...m, ...q, ...p] : [...m, ...p, ...q]));
  }
  const pl = ringAt(z, -1, 0), pr = ringAt(z, 1, 0), m = [0, midY * 0.8, z];
  position.push(...(front ? [...m, ...pl, ...pr] : [...m, ...pr, ...pl]));
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.computeVertexNormals();
  return g;
}

function wheel(x, z, r) {
  const side = Math.sign(x);
  const parts = [
    tinted(new CylinderGeometry(r, r, 0.22, 24).rotateZ(Math.PI / 2).translate(x, r, z), '#0b0c0d'),
    tinted(new CylinderGeometry(r * 0.7, r * 0.7, 0.02, 24).rotateZ(Math.PI / 2).translate(x + side * 0.112, r, z), '#17191c'),
  ];
  for (let i = 0; i < 5; i++) {
    parts.push(tinted(new BoxGeometry(0.025, r * 0.68, 0.085).translate(0, r * 0.33, 0).rotateX((i * Math.PI * 2) / 5).translate(x + side * 0.122, r, z), '#a9aeb2'));
  }
  return parts;
}

function build(type) {
  const s = SPECS[type];
  const half = s.length / 2;
  const arch = s.wheel + 0.07;
  const { cabin } = s;

  const bodyRing = (z, c, n) => {
    const [top, narrow] = profile(s.body, z);
    let bottom = 0.24;
    for (const axle of s.axles) {
      const d = Math.abs(z - axle);
      if (d < arch) bottom = Math.max(bottom, s.wheel + Math.sqrt(arch * arch - d * d));
    }
    bottom = Math.min(bottom, top - 0.12);
    const up = power(n, 0.36);
    const y = bottom + (top - bottom) * up;
    // Sides lean in slightly at the sill and above the shoulder line.
    const lean = 1 - 0.05 * Math.max(0, (0.5 - y) / 0.3) - 0.035 * Math.max(0, (y - 0.7) / 0.3);
    return [(s.width / 2) * narrow * lean * power(c, 0.24), y, z];
  };

  const lampAt = (z) => (z > half - 0.42 && z < half - 0.05 ? 'head' : z < -half + 0.26 && z > -half + 0.02 ? 'tail' : null);
  const seam = 0.009;
  const zs = stations(
    span(-half, half, 0.12),
    ...s.seams.map((z) => [z - seam, z + seam]),
    ...s.axles.map((z) => span(z - arch, z + arch, 0.07)),
    [half - 0.42, half - 0.05, -half + 0.26, -half + 0.02],
    s.bed ?? [],
  );
  const body = loft(zs, bodyRing, (z, r) => {
    if (r > 0.2 && s.seams.some((q) => Math.abs(z - q) < seam * 1.2)) return 'trim';
    const lamp = lampAt(z);
    if (lamp && r > 0.42 && r < 0.76) return lamp;
    if (s.bed && z > s.bed[0] && z < s.bed[1] && r < 0.36) return 'trim';
    return 'paint';
  });

  // Cabin: the same sweep, with the roof line as its height profile.
  const cabinTop = (z) => {
    const { rear, roofRear, roofFront, front, height, belt } = cabin;
    if (z < roofRear) return belt + (height - 0.035 - belt) * Math.sin((Math.max(0, z - rear) / (roofRear - rear)) * Math.PI * 0.5) ** 0.92;
    if (z > roofFront) return belt + (height - 0.025 - belt) * Math.sin((Math.max(0, front - z) / (front - roofFront)) * Math.PI * 0.5) ** 0.92;
    const t = (z - roofRear) / (roofFront - roofRear);
    return height - 0.03 * (1 - Math.sin(t * Math.PI));
  };
  const cabinRing = (z, c, n) => {
    const top = cabinTop(z);
    const up = power(n, 0.34);
    const y = cabin.belt - 0.06 + (top - cabin.belt + 0.06) * up;
    const lean = 1 - 0.2 * ((y - cabin.belt) / (cabin.height - cabin.belt));
    const ends = 1 - 0.1 * smooth(Math.min(1, Math.max(0, (z - 0.2) / (cabin.front - 0.2))));
    return [cabin.width * lean * ends * power(c, 0.22), y, z];
  };
  const pillar = 0.045;
  const cz = stations(
    span(cabin.rear, cabin.roofRear, 0.09), span(cabin.roofRear, cabin.roofFront, 0.12), span(cabin.roofFront, cabin.front, 0.09),
    ...s.pillars.map((z) => [z - pillar, z + pillar]),
  );
  const CORNER_IN = 0.4, CORNER_OUT = 0.6;
  const cabinParts = loft(cz, cabinRing, (z, r) => {
    const onRoof = z > cabin.roofRear && z < cabin.roofFront;
    if (onRoof) {
      if (r < CORNER_OUT) return 'paint';
      return s.pillars.some((p) => Math.abs(z - p) < pillar) ? 'trim' : 'glass';
    }
    if (r > CORNER_IN && r < CORNER_OUT) return 'paint';
    return 'glass';
  });

  const plate = (z, front) => box(0.46, 0.11, 0.015, 0, front ? 0.42 : 0.6, z, '#e8e8e2');
  const trim = [
    body.trim && tinted(body.trim, '#060708'),
    cabinParts.trim && tinted(cabinParts.trim, '#08090b'),
    // Floor pan and dark inner arches.
    box(s.width * 0.8, 0.34, s.length * 0.86, 0, 0.4, 0, '#050506'),
    box(s.width * 0.56, 0.16, 0.05, 0, 0.55, half + 0.004, '#0a0b0d'),
    box(s.width * 0.7, 0.07, 0.06, 0, 0.32, half - 0.02, '#0a0b0d'),
    box(s.width * 0.72, 0.1, 0.06, 0, 0.34, -half + 0.01, '#0a0b0d'),
    plate(half + 0.034, true), plate(-half - 0.004, false),
    ...[-1, 1].flatMap((side) => [
      box(0.2, 0.13, 0.11, side * (s.width / 2 + 0.05), cabin.belt + 0.1, cabin.front - 0.36, '#101215', side * 0.2),
      ...s.axles.flatMap((z) => wheel(side * (s.width / 2 - 0.12), z, s.wheel)),
      ...(s.rails ? [box(0.035, 0.035, 1.8, side * 0.6, cabin.height + 0.015, -0.8, '#9aa0a5')] : []),
    ]),
    ...(s.bed ? [box(1.36, 0.02, 1.26, 0, 1.075, -1.64, '#0c0d0f')] : []),
  ].filter(Boolean);

  const lamps = [
    tinted(body.head, '#dfe9f2'), tinted(body.tail, '#8a0509'),
    box(s.width * 0.62, 0.028, 0.03, 0, 0.78 + (s.cabin.belt - 0.88), -half + 0.0, '#8d0f14'),
  ];

  const bare = (g) => { g.deleteAttribute('uv'); return g; };
  return {
    paint: mergeGeometries([body.paint, cabinParts.paint, cap(bodyRing, half, true), cap(bodyRing, -half, false)].map(bare)),
    glass: cabinParts.glass,
    trim: mergeGeometries(trim),
    lamps: mergeGeometries(lamps),
  };
}

const built = {};
export const carGeometry = (type) => (built[type] ??= build(type));

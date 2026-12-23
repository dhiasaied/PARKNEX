/** Single source of truth for the rooftop, in metres. +x is east, +z is south. */
export const BAY_W = 2.5;
export const BAY_L = 5;

export const DECK = { x0: -28, x1: 26.4, z0: -15.4, z1: 16 };
export const STREET_Y = -15;
export const CENTRE_Z = 4;
export const AISLE_NORTH = -5;
export const AISLE_SOUTH = 12.2;
export const LANE_X = 23.6;
export const GATE = { x: 26, z: AISLE_NORTH, half: 3.4 };

/** head = where the nose of a parked car points, mouth = the open side of the bay. */
export const ROWS = [
  { id: 'A', count: 18, x0: -24, head: -14, mouth: -9 },
  { id: 'B', count: 16, x0: -19, head: CENTRE_Z, mouth: -1 },
  { id: 'C', count: 16, x0: -19, head: CENTRE_Z, mouth: 9 },
];

export function buildBays() {
  return ROWS.flatMap((row) =>
    Array.from({ length: row.count }, (_, i) => {
      const dir = Math.sign(row.head - row.mouth);
      return {
        id: `${row.id}${String(i + 1).padStart(2, '0')}`,
        row: row.id,
        x: row.x0 + (i + 0.5) * BAY_W,
        z: (row.head + row.mouth) / 2,
        head: row.head,
        mouth: row.mouth,
        dir,
        heading: dir > 0 ? 0 : Math.PI,
      };
    }),
  );
}

export const BAYS = buildBays();
export const BAY_BY_ID = Object.fromEntries(BAYS.map((b) => [b.id, b]));

/** The bay under a point of the deck, found without raycasting 50 meshes. */
export function bayAt(x, z) {
  return BAYS.find((b) => Math.abs(x - b.x) < BAY_W / 2 && Math.abs(z - b.z) < BAY_L / 2) ?? null;
}

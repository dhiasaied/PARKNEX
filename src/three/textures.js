import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { seeded } from '../lib/random.js';
import { DECK } from './layout.js';

function canvas(w, h, draw) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d'), w, h);
  return el;
}

function texture(el, { color = true, repeat } = {}) {
  const t = new CanvasTexture(el);
  if (color) t.colorSpace = SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(...repeat);
  }
  t.anisotropy = 8;
  return t;
}

const cache = new Map();
const once = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};

/** Worn concrete for the whole deck: slabs, patches, oil and tyre marks. */
export const deckTexture = (size = 2048) =>
  once(`deck${size}`, () => {
    const W = DECK.x1 - DECK.x0;
    const H = DECK.z1 - DECK.z0;
    return texture(
      canvas(size, Math.round((size * H) / W), (g, w, h) => {
        const r = seeded(7);
        const m = w / W;
        const X = (x) => (x - DECK.x0) * m;
        const Z = (z) => (z - DECK.z0) * m;
        g.fillStyle = '#8f8778';
        g.fillRect(0, 0, w, h);
        // Slabs, each poured on a slightly different day.
        for (let x = 0; x < W; x += 6.8) {
          for (let z = 0; z < H; z += 7.85) {
            g.fillStyle = r() < 0.5 ? `rgba(255,244,222,${r() * 0.12})` : `rgba(30,26,20,${r() * 0.16})`;
            g.fillRect(x * m, z * m, 6.8 * m, 7.85 * m);
          }
        }
        // Long brushed streaks.
        for (let i = 0; i < 2600; i++) {
          g.fillStyle = r() < 0.5 ? `rgba(255,246,228,${r() * 0.06})` : `rgba(24,20,16,${r() * 0.08})`;
          g.fillRect(r() * w, r() * h, r.range(20, 260), r.range(1, 3));
        }
        // Soft stains.
        for (let i = 0; i < 210; i++) {
          const x = r() * w, y = r() * h, s = r.range(14, 130);
          const c = g.createRadialGradient(x, y, 0, x, y, s);
          c.addColorStop(0, r() < 0.65 ? `rgba(28,23,17,${r.range(0.05, 0.2)})` : `rgba(255,247,230,${r.range(0.03, 0.1)})`);
          c.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = c;
          g.fillRect(x - s, y - s, s * 2, s * 2);
        }
        // Tyre paths along both aisles and the lane.
        g.lineCap = 'round';
        const lane = (x0, z0, x1, z1) => {
          for (let i = 0; i < 16; i++) {
            const o = r.range(-1.6, 1.6);
            g.strokeStyle = `rgba(22,18,14,${r.range(0.03, 0.09)})`;
            g.lineWidth = r.range(0.14, 0.3) * m;
            const flat = z0 === z1;
            g.beginPath();
            g.moveTo(X(x0) + (flat ? 0 : o * m), Z(z0) + (flat ? o * m : 0));
            g.lineTo(X(x1) + (flat ? 0 : o * m), Z(z1) + (flat ? o * m : 0));
            g.stroke();
          }
        };
        lane(-26, -5, 26, -5);
        lane(-20, 12.2, 24, 12.2);
        lane(23.6, -6, 23.6, 13);
        // Expansion joints.
        g.strokeStyle = 'rgba(18,15,12,.5)';
        g.lineWidth = 0.05 * m;
        g.beginPath();
        for (let x = 6.8; x < W; x += 6.8) { g.moveTo(x * m, 0); g.lineTo(x * m, h); }
        for (let z = 7.85; z < H; z += 7.85) { g.moveTo(0, z * m); g.lineTo(w, z * m); }
        g.stroke();
        // Hairline cracks.
        g.lineWidth = 1;
        for (let i = 0; i < 22; i++) {
          let x = r() * w, y = r() * h;
          g.strokeStyle = 'rgba(15,12,9,.24)';
          g.beginPath();
          g.moveTo(x, y);
          for (let k = 0; k < 14; k++) g.lineTo((x += r.range(6, 22)), (y += r.range(-9, 10)));
          g.stroke();
        }
      }),
    );
  });

/** Tiling grain used as bump and roughness, so close shots stay sharp. */
export const grainTexture = () =>
  once('grain', () =>
    texture(
      canvas(256, 256, (g, w, h) => {
        const r = seeded(3);
        const img = g.createImageData(w, h);
        for (let i = 0; i < img.data.length; i += 4) {
          const n = 150 + r() * 80 - (r() < 0.02 ? 90 : 0);
          img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
          img.data[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
      }),
      { color: false, repeat: [30, 18] },
    ),
  );

/** Scuffed paint: white with worn-through specks, used for lines and numbers. */
function wear(g, w, h, amount, seed) {
  const r = seeded(seed);
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < amount; i++) {
    g.fillStyle = `rgba(0,0,0,${r.range(0.15, 0.75)})`;
    g.fillRect(r() * w, r() * h, r.range(1, 7), r.range(1, 4));
  }
  g.globalCompositeOperation = 'source-over';
}

export const paintTexture = () =>
  once('paint', () => texture(canvas(64, 512, (g, w, h) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    wear(g, w, h, 900, 5);
  })));

export const LABEL_COLS = 10;
export const LABEL_ROWS = 5;
/** All 50 bay numbers in one atlas, painted once per page. */
export const labelAtlas = (ids) =>
  once('labels', () => texture(canvas(1920, 480, (g, w, h) => {
    const cw = w / LABEL_COLS, ch = h / LABEL_ROWS;
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 ${ch * 0.92}px "Barlow Condensed", sans-serif`;
    ids.forEach((id, i) => g.fillText(id, ((i % LABEL_COLS) + 0.5) * cw, (Math.floor(i / LABEL_COLS) + 0.54) * ch));
    wear(g, w, h, 5200, 11);
  })));

export const glowTexture = () =>
  once('glow', () => texture(canvas(128, 128, (g) => {
    const c = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    c.addColorStop(0, 'rgba(255,255,255,1)');
    c.addColorStop(0.12, 'rgba(255,255,255,.62)');
    c.addColorStop(0.35, 'rgba(255,255,255,.17)');
    c.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = c;
    g.fillRect(0, 0, 128, 128);
  })));

/** Rounded soft rectangle: contact shadow under a car. */
export const shadowTexture = () =>
  once('shadow', () => texture(canvas(64, 128, (g) => {
    g.filter = 'blur(9px)';
    g.fillStyle = '#fff';
    g.beginPath();
    g.roundRect(14, 14, 36, 100, 10);
    g.fill();
  })));

export const beamTexture = () =>
  once('beam', () => texture(canvas(128, 256, (g, w, h) => {
    g.filter = 'blur(8px)';
    for (const x of [44, 84]) {
      const c = g.createRadialGradient(x, h - 20, 4, x, h - 90, 130);
      c.addColorStop(0, 'rgba(255,255,255,.9)');
      c.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x - 7, h - 12);
      g.lineTo(x - 34, 26);
      g.lineTo(x + 34, 26);
      g.lineTo(x + 7, h - 12);
      g.fill();
    }
  })));

/** Lit and dark windows; the first row is left dark for roofs. */
export const windowTexture = () =>
  once('windows', () => texture(canvas(512, 512, (g, w, h) => {
    const r = seeded(21);
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    for (let y = 1; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (r() > 0.3) continue;
        const warm = r() < 0.8;
        g.fillStyle = warm ? `rgba(255,${r.int(170, 214)},${r.int(96, 150)},${r.range(0.25, 1)})` : `rgba(150,190,230,${r.range(0.2, 0.6)})`;
        g.fillRect(x * 32 + 8, h - (y + 1) * 32 + 7, 15, 18);
      }
    }
  }), { repeat: [1, 1] }));

/** A sign painted from text. Returns the texture and a function to repaint it. */
export function signTexture(w, h, paint) {
  const el = canvas(w, h, () => {});
  const map = texture(el);
  const redraw = (...args) => {
    const g = el.getContext('2d');
    g.clearRect(0, 0, w, h);
    paint(g, w, h, ...args);
    map.needsUpdate = true;
  };
  return { map, redraw };
}

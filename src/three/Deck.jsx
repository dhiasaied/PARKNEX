import { useMemo } from 'react';
import { BoxGeometry, PlaneGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useStore } from '../state/store.js';
import { isTouch } from '../lib/device.js';
import { AISLE_NORTH, AISLE_SOUTH, BAYS, BAY_W, CENTRE_Z, DECK, GATE, LANE_X, ROWS, STREET_Y, bayAt } from './layout.js';
import { LABEL_COLS, LABEL_ROWS, deckTexture, grainTexture, labelAtlas, paintTexture, signTexture, windowTexture } from './textures.js';
import { MASTS } from './Lighting.jsx';

const W = DECK.x1 - DECK.x0;
const H = DECK.z1 - DECK.z0;
const CX = (DECK.x0 + DECK.x1) / 2;
const CZ = (DECK.z0 + DECK.z1) / 2;
const LINE = 0.11;

const quad = (w, d, x, z, turn = 0) => new PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(turn).translate(x, 0.012, z);
const block = (w, h, d, x, y, z) => new BoxGeometry(w, h, d).translate(x, y, z);

function arrow(x, z, turn) {
  // Shaft and two barbs; points towards +z before turning.
  return [
    new PlaneGeometry(0.22, 1.9).translate(0, 0.5, 0),
    new PlaneGeometry(0.2, 1).rotateZ(-0.7).translate(0.29, -0.75, 0),
    new PlaneGeometry(0.2, 1).rotateZ(0.7).translate(-0.29, -0.75, 0),
  ].map((g) => g.rotateX(-Math.PI / 2).rotateY(turn).translate(x, 0.013, z));
}

function paintLines() {
  const parts = [];
  for (const row of ROWS) {
    const length = Math.abs(row.head - row.mouth);
    for (let i = 0; i <= row.count; i++) parts.push(quad(LINE, length, row.x0 + i * BAY_W, (row.head + row.mouth) / 2));
  }
  parts.push(quad(40, LINE, 1, CENTRE_Z));
  // Hatched ends of the centre island.
  for (let i = 0; i < 11; i++) parts.push(quad(0.14, 1.5, -19.75, -0.5 + i * 0.9, 0.9));
  parts.push(quad(LINE, 10, -20.45, CENTRE_Z));
  // Stop line and give-way marks at the barrier.
  parts.push(quad(0.35, 5.8, 24.9, AISLE_NORTH));
  for (const x of [-16, -2, 12]) parts.push(...arrow(x, AISLE_NORTH, -Math.PI / 2));
  for (const x of [-8, 8]) parts.push(...arrow(x, AISLE_SOUTH, -Math.PI / 2));
  parts.push(...arrow(LANE_X, 3, 0));
  return mergeGeometries(parts);
}

function paintNumbers() {
  return mergeGeometries(
    BAYS.map((bay, i) => {
      const g = new PlaneGeometry(1.36, 0.68);
      const u = (i % LABEL_COLS) / LABEL_COLS;
      const v = 1 - (Math.floor(i / LABEL_COLS) + 1) / LABEL_ROWS;
      const uv = g.attributes.uv;
      for (let k = 0; k < 4; k++) uv.setXY(k, u + uv.getX(k) / LABEL_COLS, v + uv.getY(k) / LABEL_ROWS);
      return g.rotateX(-Math.PI / 2).translate(bay.x, 0.014, bay.mouth + bay.dir * 0.52);
    }),
  );
}

function parapet() {
  const t = 0.34, h = 1.05;
  const { x0, x1, z0, z1 } = DECK;
  const a = GATE.z - GATE.half, b = GATE.z + GATE.half;
  const walls = [
    [W + t, t, CX, z0], [W + t, t, CX, z1], [t, H, x0, CZ],
    [t, a - z0, x1, (a + z0) / 2], [t, z1 - b, x1, (z1 + b) / 2],
  ];
  return {
    wall: mergeGeometries(walls.map(([w, d, x, z]) => block(w, h, d, x, h / 2, z))),
    coping: mergeGeometries(walls.map(([w, d, x, z]) => block(w + 0.16, 0.09, d + 0.16, x, h + 0.04, z))),
  };
}

function fittings() {
  const steel = [];
  for (const m of MASTS) {
    steel.push(block(0.16, 8, 0.16, m.x, 4, m.z), block(0.1, 0.1, 1.9, m.x, 7.95, m.z), block(0.42, 0.12, 0.7, m.x, 7.86, m.z - 0.9), block(0.42, 0.12, 0.7, m.x, 7.86, m.z + 0.9), block(0.5, 0.5, 0.3, m.x, 0.25, m.z));
  }
  // Air handling units beside the stairs.
  for (const z of [-1.2, 1.4]) steel.push(block(2.6, 1.3, 1.9, -25.4, 0.65, z), block(1.4, 0.18, 1.4, -25.4, 1.38, z));
  steel.push(block(0.5, 0.36, 9, -23.4, 0.3, 1));
  return mergeGeometries(steel);
}

function Stairs() {
  const sign = useMemo(() => {
    const s = signTexture(1024, 256, (g, w, h) => {
      g.fillStyle = '#04110b';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#4dffa6';
      g.font = '800 200px "Barlow Condensed", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.letterSpacing = '14px';
      g.fillText('PARKNEX', w / 2 + 6, h / 2 + 12);
    });
    s.redraw();
    return s.map;
  }, []);
  return (
    <group position={[-24.2, 0, 10.4]}>
      <mesh position-y={1.6} castShadow receiveShadow><boxGeometry args={[6, 3.2, 7]} /><meshStandardMaterial color="#6d6a64" roughness={0.9} /></mesh>
      <mesh position-y={3.27} receiveShadow><boxGeometry args={[6.4, 0.16, 7.4]} /><meshStandardMaterial color="#55565a" roughness={0.95} /></mesh>
      <mesh position={[0, 3.37, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[5.6, 1.4]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>
      <mesh position={[3.02, 1.12, 0.6]} rotation-y={Math.PI / 2}><planeGeometry args={[1.7, 2.2]} /><meshBasicMaterial color="#ffdca6" /></mesh>
    </group>
  );
}

const wheelStops = () => mergeGeometries(BAYS.map((bay) => block(1.6, 0.1, 0.15, bay.x, 0.05, bay.head - bay.dir * 0.62)));

export default function Deck({ size, low, map }) {
  const lines = useMemo(paintLines, []);
  const numbers = useMemo(paintNumbers, []);
  const walls = useMemo(parapet, []);
  const steel = useMemo(fittings, []);
  const stops = useMemo(wheelStops, []);
  const labels = useMemo(() => labelAtlas(BAYS.map((b) => b.id)), []);
  const facade = useMemo(() => {
    const g = new BoxGeometry(W + 0.4, -STREET_Y - 0.5, H + 0.4);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.15, i >= 8 && i < 16 ? 0.02 : uv.getY(i) * 0.31);
    return g;
  }, []);

  const over = (e) => {
    if (isTouch() || useStore.getState().film) return;
    const bay = bayAt(e.point.x, e.point.z);
    useStore.getState().setHover(bay?.id ?? null);
    const free = bay && (map || useStore.getState().bay(bay.id).status === 'free');
    document.body.style.cursor = free ? 'pointer' : '';
  };
  const out = () => {
    useStore.getState().setHover(null);
    document.body.style.cursor = '';
  };
  const click = (e) => {
    // A drag that scrolls the page is not a choice.
    if (e.delta > 8 || useStore.getState().film) return;
    const bay = bayAt(e.point.x, e.point.z);
    const { bay: read, openBay, setHover, setMapBay } = useStore.getState();
    if (map) return bay && setMapBay(bay.id);
    if (!bay) return setHover(null);
    if (read(bay.id).status === 'free') { openBay(bay.id); document.body.style.cursor = ''; }
    else setHover(bay.id);
  };

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[CX, 0, CZ]} receiveShadow onPointerMove={over} onPointerOut={out} onClick={click}>
        <planeGeometry args={[W, H]} />
        {low
          ? <meshLambertMaterial map={deckTexture(size)} />
          : <meshStandardMaterial map={deckTexture(size)} roughnessMap={grainTexture()} bumpMap={grainTexture()} bumpScale={0.6} roughness={1} />}
      </mesh>
      <mesh geometry={lines} receiveShadow raycast={() => null}>
        <meshLambertMaterial map={paintTexture()} color="#d9d3c4" transparent opacity={0.72} polygonOffset polygonOffsetFactor={-2} depthWrite={false} />
      </mesh>
      <mesh geometry={numbers} receiveShadow raycast={() => null}>
        <meshLambertMaterial map={labels} color="#e4decf" transparent opacity={0.8} polygonOffset polygonOffsetFactor={-3} depthWrite={false} />
      </mesh>
      <mesh geometry={walls.wall} castShadow receiveShadow raycast={() => null}><meshLambertMaterial color="#6b675e" /></mesh>
      <mesh geometry={walls.coping} receiveShadow raycast={() => null}><meshLambertMaterial color="#8b867a" /></mesh>
      <mesh geometry={stops} receiveShadow raycast={() => null}><meshLambertMaterial color="#8d877a" /></mesh>
      <mesh geometry={steel} castShadow receiveShadow raycast={() => null}><meshStandardMaterial color="#5b6066" roughness={0.55} metalness={0.5} /></mesh>
      <mesh geometry={facade} position={[CX, STREET_Y / 2 - 0.35, CZ]} raycast={() => null}>
        <meshLambertMaterial color="#3a3f47" emissive="#ffffff" emissiveMap={windowTexture()} emissiveIntensity={0.7} />
      </mesh>
      <Stairs />
    </group>
  );
}

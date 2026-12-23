import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, BoxGeometry, BufferAttribute, Color, DoubleSide, PlaneGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import gsap from 'gsap';
import { useStore } from '../state/store.js';
import { TONES } from './BayLights.jsx';
import { BAY_BY_ID, BAY_L, BAY_W } from './layout.js';

const w = BAY_W - 0.12, l = BAY_L - 0.12, t = 0.11;
const none = () => null;

/** The glowing frame around the bay being looked at, and the anchor for its card. */
export default function BayMarker({ tip }) {
  const hover = useStore((s) => s.hover);
  const selected = useStore((s) => s.selected);
  const id = selected ?? hover;
  const status = useStore((s) => (id ? s.bay(id).status : null));
  const group = useRef();
  const frame = useRef();
  const curtain = useRef();
  const fill = useRef();
  const point = useMemo(() => new Vector3(), []);
  const level = useMemo(() => ({ v: 0 }), []);

  const geo = useMemo(() => {
    const bar = (a, b, x, z) => new BoxGeometry(a, 0.05, b).translate(x, 0.05, z);
    const wall = (width, x, z, turn) => {
      const g = new PlaneGeometry(width, 0.55).translate(0, 0.275, 0).rotateY(turn).translate(x, 0.05, z);
      const y = g.attributes.position;
      const c = new Float32Array(12);
      for (let i = 0; i < 4; i++) c.fill(y.getY(i) > 0.3 ? 0 : 1, i * 3, i * 3 + 3);
      g.setAttribute('color', new BufferAttribute(c, 3));
      return g;
    };
    return {
      frame: mergeGeometries([bar(w, t, 0, -l / 2), bar(w, t, 0, l / 2), bar(t, l, -w / 2, 0), bar(t, l, w / 2, 0)]),
      curtain: mergeGeometries([wall(w, 0, -l / 2, 0), wall(w, 0, l / 2, 0), wall(l, -w / 2, 0, Math.PI / 2), wall(l, w / 2, 0, Math.PI / 2)]),
      fill: new PlaneGeometry(w, l).rotateX(-Math.PI / 2),
    };
  }, []);

  useEffect(() => {
    if (!id) {
      const off = gsap.to(level, { v: 0, duration: 0.2 });
      return () => off.kill();
    }
    const bay = BAY_BY_ID[id];
    group.current.position.set(bay.x, 0, bay.z);
    const on = gsap.timeline()
      .fromTo(group.current.scale, { x: 1.16, z: 1.08 }, { x: 1, z: 1, duration: 0.45, ease: 'back.out(2)' })
      .to(level, { v: 1, duration: 0.25 }, 0);
    return () => on.kill();
  }, [id, level]);

  useEffect(() => {
    if (!status) return;
    const c = new Color(TONES[status]);
    for (const r of [frame, curtain, fill]) r.current.color.copy(c);
  }, [status]);

  useFrame(({ camera, size, clock }) => {
    const v = level.v;
    group.current.visible = v > 0.01;
    frame.current.opacity = v;
    curtain.current.opacity = v * (0.4 + 0.12 * Math.sin(clock.elapsedTime * 2.6));
    fill.current.opacity = v * 0.1;
    const el = tip.current;
    if (!el || !hover || selected) return;
    const bay = BAY_BY_ID[hover];
    point.set(bay.x + BAY_W / 2, 0.4, bay.z).project(camera);
    const x = ((point.x + 1) / 2) * size.width;
    const y = ((1 - point.y) / 2) * size.height;
    const flip = x + el.offsetWidth + 30 > size.width;
    const left = Math.max(12, Math.min(size.width - el.offsetWidth - 12, flip ? x - el.offsetWidth - 56 : x + 16));
    const top = Math.max(12, Math.min(size.height - el.offsetHeight - 12, y - el.offsetHeight / 2));
    el.style.transform = `translate3d(${left}px, ${top}px, 0)`;
  });

  return (
    <group ref={group} visible={false}>
      <mesh geometry={geo.frame} raycast={none}><meshBasicMaterial ref={frame} transparent toneMapped={false} /></mesh>
      <mesh geometry={geo.curtain} raycast={none}>
        <meshBasicMaterial ref={curtain} vertexColors transparent blending={AdditiveBlending} side={DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh geometry={geo.fill} position-y={0.03} raycast={none}>
        <meshBasicMaterial ref={fill} transparent blending={AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

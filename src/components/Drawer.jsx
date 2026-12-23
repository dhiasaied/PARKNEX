import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useStore } from '../state/store.js';
import { reducedMotion } from '../lib/device.js';
import BookingForm from './BookingForm.jsx';
import BookingDone from './BookingDone.jsx';

/** Side panel on wide screens, bottom sheet on phones. */
export default function Drawer() {
  const drawer = useStore((s) => s.drawer);
  const selected = useStore((s) => s.selected);
  const filming = useStore((s) => Boolean(s.film));
  const close = useStore((s) => s.closeDrawer);
  const ref = useRef();
  const open = drawer !== 'closed';

  useEffect(() => {
    if (!open) return undefined;
    const before = document.activeElement;
    const sheet = window.matchMedia('(max-width: 759px)').matches;
    const tween = gsap.from(ref.current, { [sheet ? 'yPercent' : 'xPercent']: 100, duration: reducedMotion() ? 0 : 0.75, ease: 'power3.out', delay: reducedMotion() ? 0 : 0.25 });
    ref.current.focus({ preventScroll: true });
    const key = (e) => e.key === 'Escape' && !useStore.getState().film && close();
    window.addEventListener('keydown', key);
    return () => {
      tween.kill();
      window.removeEventListener('keydown', key);
      if (before?.isConnected) before.focus?.({ preventScroll: true });
    };
  }, [open, close]);

  if (!open) return null;
  const done = drawer === 'done';
  return (
    <aside ref={ref} className={`drawer ${filming ? 'is-away' : ''}`} role="dialog" aria-label={done ? 'Bay reserved' : `Reserve bay ${selected}`} tabIndex={-1} inert={filming} data-lenis-prevent>
      <header className="drawer-head">
        <b className={`badge ${done ? 'is-mine' : ''}`}>{selected}</b>
        <h2>{done ? 'Bay reserved' : 'Reserve this bay'}</h2>
        <button type="button" className="btn ghost small" onClick={close}>Close</button>
      </header>
      {done ? <BookingDone /> : <BookingForm />}
    </aside>
  );
}

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { GARAGE, RATES } from '../data/config.js';
import { money } from '../lib/pricing.js';
import { isTouch, reducedMotion } from '../lib/device.js';
import { freeCount, useStore } from '../state/store.js';
import DotMatrix from '../components/DotMatrix.jsx';

export default function Hero({ ready, go }) {
  const free = useStore(freeCount);
  const total = useStore((s) => s.bays.length);
  const ref = useRef();

  useEffect(() => {
    if (!ready || reducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      // The text waits until the lamps are on and the bay lights start to spread.
      gsap.timeline({ delay: 1.7 })
        .from('.hero-title > span', { yPercent: 110, duration: 0.9, stagger: 0.09, ease: 'power4.out' })
        .from('.hero-copy > p, .hero-side > *', { y: 26, opacity: 0, duration: 0.7, stagger: 0.09, ease: 'power3.out' }, '-=0.55');
    }, ref);
    return () => ctx.revert();
  }, [ready]);

  return (
    <section className="hero" ref={ref} data-shot="0" id="top">
      <div className="counter hero-side"><div className="glass-card"><span>Free now</span><DotMatrix value={free} label={`${free} of ${total} bays free`} /></div></div>
      <div className="hero-foot">
        <div className="hero-copy">
          <p className="place">{GARAGE.area}. Open 24 hours.</p>
          <h1 className="hero-title" aria-label="Pick your bay"><span>Pick</span> <span>your</span> <span>bay</span></h1>
          <p>Green is free, red is taken. {isTouch() ? 'Tap a green bay' : 'Hover over a bay to see until when, click it'} and reserve with your plate before you leave home.</p>
        </div>
        <button type="button" className="hero-side prices" onClick={() => go('rates')} aria-label="See all rates">
          {Object.values(RATES).map((r) => <span key={r.id} className="glass-card"><small>{r.label}</small><b>{money(r.price)}</b></span>)}
        </button>
      </div>
    </section>
  );
}

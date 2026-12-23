import { useStore, describeBay } from '../state/store.js';
import { RATES } from '../data/config.js';
import { money } from '../lib/pricing.js';

/** Card beside the hovered bay. The 3D scene moves it; React only fills it in. */
export default function BayTip({ ref, map }) {
  const id = useStore((s) => s.hover);
  const bay = useStore((s) => (s.hover ? s.bay(s.hover) : null));
  const reservations = useStore((s) => s.reservations);
  const hidden = useStore((s) => Boolean(s.selected || s.film));
  const info = bay && describeBay(bay, reservations);
  return (
    <div ref={ref} className={`tip ${info && !hidden ? 'is-on' : ''}`} data-tone={info?.tone} aria-hidden="true">
      {info && (
        <>
          <div className="tip-top"><b>{id}</b><span className="tag">{info.label}</span></div>
          <p>{info.detail}</p>
          {!map && info.tone === 'free' && <><small>From {money(RATES.hour.price)} an hour</small><em>Click to reserve</em></>}
        </>
      )}
    </div>
  );
}

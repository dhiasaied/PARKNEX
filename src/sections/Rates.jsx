import { useState } from 'react';
import { RATES, VEHICLES } from '../data/config.js';
import { cheapestStay, money } from '../lib/pricing.js';
import { useStore } from '../state/store.js';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function Rates() {
  const [hours, setHours] = useState(5);
  const [vehicle, setVehicle] = useState('car');
  const openBest = useStore((s) => s.openBestBay);
  const best = cheapestStay(hours, vehicle);
  const passes = plural(best.passes, '12-hour pass').replace('passs', 'passes');
  const advice = best.passes ? (best.singles ? `${passes} and ${plural(best.singles, 'single hour')}` : passes) : `${plural(hours, 'hour')} at the hourly rate`;
  const saved = Math.round((best.hourly - best.total) * 10) / 10;

  return (
    <section id="rates" className="chapter is-right" data-shot="4">
      <div className="copy" data-reveal>
        <h2>Pay for the time you stay</h2>
        <div className="estimator">
          <div className="estimator-top">
            <label htmlFor="hours">I need a bay for</label>
            <output htmlFor="hours">{plural(hours, 'hour')}</output>
          </div>
          <input id="hours" type="range" min="1" max="24" value={hours} style={{ '--at': `${((hours - 1) / 23) * 100}%` }} onChange={(e) => setHours(Number(e.target.value))} />
          <div className="choices" role="group" aria-label="Vehicle">
            {Object.values(VEHICLES).map((v) => <button key={v.id} type="button" aria-pressed={v.id === vehicle} onClick={() => setVehicle(v.id)}><span>{v.label}</span></button>)}
          </div>
          <div className="estimate" aria-live="polite">
            <b>{money(best.total)}</b>
            <p>{advice}{saved > 0 && <>, {money(saved)} less than paying by the hour</>}.</p>
          </div>
        </div>
        <dl className="rate-list">
          {Object.values(RATES).map((r) => <div key={r.id}><dt>{r.label}<small>{r.note}</small></dt><dd>{money(r.price)}</dd></div>)}
        </dl>
        <div><button type="button" className="btn" onClick={openBest}>Find me a free bay</button></div>
      </div>
    </section>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { seedTakings } from '../data/seed.js';
import { RATES } from '../data/config.js';
import { useStore } from '../state/store.js';
import { money } from '../lib/pricing.js';
import { shortDay } from '../lib/time.js';
import { reducedMotion } from '../lib/device.js';
import { takenToday } from './RooftopView.jsx';

/** One bar per day. Only today is coloured, because it is still growing. */
function DailyChart({ days }) {
  const [active, setActive] = useState(null);
  const ref = useRef();
  const top = Math.ceil(Math.max(...days.map((d) => d.total)) / 200) * 200;
  useEffect(() => {
    if (reducedMotion()) return undefined;
    const tween = gsap.from(ref.current.querySelectorAll('.bar i'), { scaleY: 0, duration: 0.7, stagger: 0.03, ease: 'power3.out' });
    return () => tween.revert();
  }, []);
  const shown = active === null ? null : days[active];
  return (
    <div className="chart" ref={ref} onMouseLeave={() => setActive(null)}>
      <div className="grid" aria-hidden="true">{[top, top / 2, 0].map((v) => <span key={v}>{v}</span>)}</div>
      <div className="bars">
        {days.map((d, i) => (
          <button key={i} type="button" className={`bar ${d.today ? 'is-today' : ''}`} aria-label={`${shortDay(d.day)}: ${money(d.total)}`}
            onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}>
            <i style={{ height: `${(d.total / top) * 100}%` }} />
            <small>{d.today ? 'Today' : d.day.getDate()}</small>
          </button>
        ))}
      </div>
      {shown && <div className="chart-tip" style={{ left: `${((active + 0.5) / days.length) * 100}%`, bottom: `calc(${(shown.total / top) * 100}% * .82 + 46px)` }}><b>{money(shown.total)}</b><span>{shortDay(shown.day)}</span></div>}
    </div>
  );
}

export default function TakingsView() {
  const { movements, reservations, members } = useStore();
  const past = useMemo(() => seedTakings(), []);
  const today = takenToday(movements);
  const days = [...past, { day: new Date(), total: today, today: true }];
  const total = days.reduce((s, d) => s + d.total, 0);
  const tiles = [
    ['Today', money(today), 'still open'],
    ['Two weeks', money(total), `${money(Math.round(total / days.length))} a day on average`],
    ['Monthly passes', money(members.length * RATES.month.price), `${members.length} members`],
    ['Booked ahead', money(reservations.reduce((s, r) => s + r.total, 0)), `${reservations.length} reservations`],
  ];
  return (
    <>
      <div className="tiles">{tiles.map(([k, v, n]) => <div key={k} className="card tile"><span>{k}</span><b>{v}</b><small>{n}</small></div>)}</div>
      <section className="card chart-card">
        <h2>Takings per day, in TND</h2>
        <DailyChart days={days} />
        <details><summary>Show as a table</summary><table><tbody>{days.map((d, i) => <tr key={i}><th scope="row">{shortDay(d.day)}</th><td>{money(d.total)}</td></tr>)}</tbody></table></details>
      </section>
    </>
  );
}

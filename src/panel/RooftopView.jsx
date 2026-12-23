import { StageSlot } from '../three/Stage.jsx';
import BayTip from '../components/BayTip.jsx';
import { describeBay, freeCount, useStore } from '../state/store.js';
import { sendIn, sendOut } from '../state/rooftop.js';
import { makeVisitor } from '../data/seed.js';
import { money } from '../lib/pricing.js';
import { when } from '../lib/time.js';

export const takenToday = (movements) => movements.reduce((sum, m) => sum + m.paid, 0);
const LEGEND = [['free', 'Free'], ['reserved', 'Reserved'], ['taken', 'Taken'], ['member', 'Monthly']];

function BayCard() {
  const { mapBay, bays, reservations, members, cancelBooking } = useStore();
  const bay = bays.find((b) => b.id === mapBay);
  const info = describeBay(bay, reservations);
  const booking = reservations.find((r) => r.id === bay.booking);
  const member = members.find((m) => m.bay === bay.id);
  const who = booking ?? member ?? bay.car;
  return (
    <section className="card bay-card" data-tone={info.tone} aria-label={`Bay ${bay.id}`}>
      <div className="tip-top"><b>{bay.id}</b><span className="tag">{info.label}</span></div>
      <p>{info.detail}</p>
      {who && <div className="who"><span className="plate small">{who.plate}</span><span>{who.name}</span>{who.since && !member && <small>In since {when(who.since)}</small>}{member && <small>Renews {when(member.renews)}</small>}</div>}
      <div className="row">
        {bay.status === 'free' && <button type="button" className="btn small" onClick={() => sendIn(bay.id, makeVisitor())}>Let a visitor in</button>}
        {bay.status === 'taken' && <button type="button" className="btn small" onClick={() => sendOut(bay.id)}>Check out</button>}
        {bay.status === 'reserved' && <><button type="button" className="btn small" onClick={() => sendIn(bay.id, booking)}>Check in</button><button type="button" className="btn ghost small" onClick={() => cancelBooking(booking.id)}>Cancel booking</button></>}
      </div>
    </section>
  );
}

export default function RooftopView({ tip }) {
  const { bays, reservations, movements } = useStore();
  const free = useStore(freeCount);
  const inUse = bays.filter((b) => b.car).length;
  const soon = reservations.filter((r) => r.start - Date.now() < 3 * 3600e3).length;
  const exits = movements.filter((m) => m.paid).length;
  const tiles = [
    ['Free', free, `of ${bays.length} bays`],
    ['Occupied', inUse, `${Math.round((inUse / bays.length) * 100)}% of the rooftop`],
    ['Arriving in 3 hours', soon, 'with a reservation'],
    ['Taken today', money(takenToday(movements)), `from ${exits} exits`],
  ];
  return (
    <>
      <div className="tiles">{tiles.map(([k, v, n]) => <div key={k} className="card tile"><span>{k}</span><b>{v}</b><small>{n}</small></div>)}</div>
      <div className="map-row">
        <div className="card map">
          <StageSlot className="slot" mode="map" />
          <BayTip ref={tip} map />
          <ul className="legend">{LEGEND.map(([tone, text]) => <li key={tone} data-tone={tone}>{text}</li>)}</ul>
        </div>
        <BayCard />
      </div>
    </>
  );
}

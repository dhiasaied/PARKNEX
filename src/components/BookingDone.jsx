import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { GARAGE } from '../data/config.js';
import { useStore } from '../state/store.js';
import { filmArrival } from '../state/rooftop.js';
import { bookingToIcs, download } from '../lib/ics.js';
import { money } from '../lib/pricing.js';
import { clock, longDay, sameDay, when } from '../lib/time.js';

export default function BookingDone() {
  const booking = useStore((s) => s.confirmed);
  const ref = useRef();
  useEffect(() => {
    const tween = gsap.from(ref.current.children, { y: 18, opacity: 0, duration: 0.5, stagger: 0.07, ease: 'power3.out', clearProps: 'all' });
    return () => tween.revert();
  }, []);
  if (!booking) return null;
  const until = sameDay(booking.start, booking.end) ? clock(booking.end) : when(booking.end, booking.start);
  return (
    <div className="drawer-body is-done" ref={ref}>
      <svg className="tick" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" /><path d="m14 25 7 7 14-15" /></svg>
      <h3>See you there, {booking.name.split(' ')[0]}</h3>
      <p>Bay {booking.bay}, {longDay(booking.start)}, from {clock(booking.start)} to {until}.</p>
      <div className="pass">
        <span>Your plate</span>
        <b className="plate">{booking.plate}</b>
        <p>The barrier reads it and opens by itself. Drive up to the rooftop and look for the blue light.</p>
      </div>
      <p className="hint">Total {money(booking.total)}, paid when you leave. We hold the bay for {GARAGE.holdMinutes} minutes after your arrival time.</p>
      <div className="row">
        <button type="button" className="btn" onClick={() => filmArrival(booking)}>Watch your arrival</button>
        <button type="button" className="btn ghost" onClick={() => download(`parknex-${booking.bay}.ics`, bookingToIcs(booking, GARAGE))}>Add to calendar</button>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { HOUR_OPTIONS, RATES, VEHICLES } from '../data/config.js';
import { useStore } from '../state/store.js';
import { alternative, checkDraft } from '../lib/booking.js';
import { formatPlate, isPlate } from '../lib/plate.js';
import { money, priceOf, stayHours } from '../lib/pricing.js';
import { addHours, bookableDays, clock, sameDay, slotsFor, when } from '../lib/time.js';

function Choices({ label, value, options, onChange, className = '' }) {
  return (
    <fieldset className="field">
      <legend>{label}</legend>
      <div className={`choices ${className}`}>
        {options.map((o) => (
          <button key={o.key} type="button" aria-pressed={o.key === value} onClick={() => onChange(o)}>
            {o.over && <small>{o.over}</small>}<span>{o.label}</span>{o.under && <small>{o.under}</small>}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

const dayName = (d, now) => {
  if (sameDay(d, now)) return 'Today';
  return d.toLocaleDateString('en-GB', { weekday: 'short' });
};

export default function BookingForm() {
  const { selected, bays, reservations, openBay, book } = useStore();
  const bay = bays.find((b) => b.id === selected);
  const [now] = useState(() => new Date());
  const days = useMemo(() => bookableDays(now), [now]);
  const [day, setDay] = useState(days[0]);
  const [touched, setTouched] = useState(false);
  const [draft, setDraft] = useState({ rate: 'hour', hours: 2, vehicle: 'car', start: null, plate: '', name: '', phone: '' });
  const change = (next) => setDraft((d) => ({ ...d, ...next }));

  const slots = useMemo(() => slotsFor(day, now), [day, now]);
  const check = checkDraft(draft, bay, reservations);
  const end = draft.start && addHours(draft.start, stayHours(draft));
  const other = check.field === 'bay' ? alternative(bays, bay.id, draft.start, end) : null;
  const plateError = draft.plate && check.field === 'plate' && isPlate(draft.plate) ? check.message : touched && draft.plate && !isPlate(draft.plate) ? 'A plate looks like 215 TUN 4821 or AB123CD.' : null;

  const submit = (e) => {
    e.preventDefault();
    if (check.ok) book(draft, bay.id, check.end);
    else setTouched(true);
  };

  return (
    <form className="drawer-form" onSubmit={submit} noValidate>
      <div className="drawer-body">
        {bay.next && <p className="hint">Free until {when(bay.next.from, now)}, then booked by someone else.</p>}

        <Choices label="How long" value={draft.rate} className="is-row" onChange={(o) => change({ rate: o.key })}
          options={Object.values(RATES).map((r) => ({ key: r.id, label: r.label }))} />
        {draft.rate === 'hour' && (
          <Choices label="Hours" value={draft.hours} className="is-grid5" onChange={(o) => change({ hours: o.key })}
            options={HOUR_OPTIONS.map((h) => ({ key: h, label: `${h} h`, under: money(priceOf({ rate: 'hour', hours: h, vehicle: draft.vehicle })) }))} />
        )}
        <p className="hint">{RATES[draft.rate].note}</p>

        <Choices label="Vehicle" value={draft.vehicle} onChange={(o) => change({ vehicle: o.key })}
          options={Object.values(VEHICLES).map((v) => ({ key: v.id, label: v.label }))} />

        <Choices label="Day" value={+day} className="is-grid7" onChange={(o) => { setDay(new Date(o.key)); change({ start: null }); }}
          options={days.map((d) => ({ key: +d, over: dayName(d, now), label: d.getDate() }))} />
        <Choices label="Arrival" value={draft.start ? +draft.start : null} className="is-times" onChange={(o) => change({ start: new Date(o.key) })}
          options={slots.map((s) => ({ key: +s, label: clock(s) }))} />

        {check.field === 'bay' && (
          <div className="clash" role="alert">
            <p>{bay.id} is booked from {when(bay.next.from, now)}, which overlaps your stay.</p>
            {other && <button type="button" className="btn small" onClick={() => openBay(other.id)}>Switch to {other.id}</button>}
          </div>
        )}

        <fieldset className="field">
          <legend>Your details</legend>
          <label className="input is-plate">
            <span>Plate</span>
            <input value={draft.plate} placeholder="215 TUN 4821" autoComplete="off" autoCapitalize="characters" spellCheck="false" maxLength={13}
              aria-invalid={Boolean(plateError)} aria-describedby="plate-help" onBlur={() => setTouched(true)}
              onChange={(e) => change({ plate: e.target.value.length < draft.plate.length ? e.target.value.toUpperCase() : formatPlate(e.target.value) })} />
          </label>
          <p id="plate-help" className={`hint ${plateError ? 'is-error' : ''}`}>{plateError ?? 'The barrier reads it and opens by itself.'}</p>
          <label className="input"><span>Full name</span><input value={draft.name} autoComplete="name" maxLength={60} onChange={(e) => change({ name: e.target.value })} /></label>
          <label className="input"><span>Phone, optional</span><input value={draft.phone} type="tel" autoComplete="tel" maxLength={20} onChange={(e) => change({ phone: e.target.value.replace(/[^\d+ ]/g, '') })} /></label>
        </fieldset>
      </div>
      <footer className="drawer-foot">
        <p><span>Bay {bay.id}{draft.start && `, ${when(draft.start, now)} to ${when(end, draft.start)}`}</span><b>{money(priceOf(draft))}</b></p>
        <button type="submit" className="btn wide" aria-disabled={!check.ok}>{check.ok ? 'Reserve the bay' : check.message}</button>
      </footer>
    </form>
  );
}

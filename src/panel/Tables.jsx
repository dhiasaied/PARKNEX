import { RATES } from '../data/config.js';
import { useStore } from '../state/store.js';
import { money } from '../lib/pricing.js';
import { clock, shortDay, when } from '../lib/time.js';

function Table({ head, rows, empty }) {
  if (!rows.length) return <p className="card empty">{empty}</p>;
  return (
    <div className="card table-wrap" tabIndex={0} role="region" aria-label="Table">
      <table>
        <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map(({ key, cells }) => <tr key={key}>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

const Plate = ({ children }) => <span className="plate small">{children}</span>;
const stay = (m) => (m.rate === 'hour' ? `${m.hours} h` : RATES[m.rate].label);

export function MovementsView() {
  const movements = useStore((s) => s.movements);
  return (
    <Table head={['Time', 'Movement', 'Plate', 'Driver', 'Bay', 'Rate', 'Paid']} empty="No car has passed the barrier yet."
      rows={movements.map((m) => ({ key: m.id, cells: [clock(m.at), <span className={`move is-${m.kind}`}>{m.kind === 'in' ? '↓ In' : '↑ Out'}</span>, <Plate>{m.plate}</Plate>, m.name, m.bay, stay(m), m.paid ? money(m.paid) : ''] }))} />
  );
}

export function ReservationsView() {
  const { reservations, cancelBooking } = useStore();
  const rows = [...reservations].sort((a, b) => a.start - b.start);
  return (
    <Table head={['Arrives', 'Until', 'Bay', 'Plate', 'Driver', 'Rate', 'Total', '']} empty="No reservations. New ones from the site appear here."
      rows={rows.map((r) => ({ key: r.id, cells: [when(r.start), when(r.end), r.bay, <Plate>{r.plate}</Plate>, r.name, stay(r), money(r.total), <button type="button" className="link" aria-label={`Cancel the booking for ${r.plate}`} onClick={() => cancelBooking(r.id)}>Cancel</button>] }))} />
  );
}

export function MembersView() {
  const members = useStore((s) => s.members);
  return (
    <Table head={['Bay', 'Member', 'Plate', 'Renews', 'Monthly']} empty="No monthly members yet."
      rows={members.map((m) => ({ key: m.bay, cells: [m.bay, m.name, <Plate>{m.plate}</Plate>, shortDay(m.renews), money(RATES.month.price)] }))} />
  );
}

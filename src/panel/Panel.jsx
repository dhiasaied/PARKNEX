import { useEffect } from 'react';
import Logo from '../components/Logo.jsx';
import { longDay, clock } from '../lib/time.js';
import RooftopView from './RooftopView.jsx';
import { MembersView, MovementsView, ReservationsView } from './Tables.jsx';
import TakingsView from './TakingsView.jsx';

const VIEWS = {
  rooftop: { label: 'Rooftop now', Component: RooftopView },
  movements: { label: 'Entries and exits', Component: MovementsView, note: 'Today, as read by the barrier camera' },
  reservations: { label: 'Reservations', Component: ReservationsView, note: 'Bays held for cars that have not arrived yet' },
  members: { label: 'Members', Component: MembersView, note: 'Monthly passes and their bays' },
  takings: { label: 'Takings', Component: TakingsView, note: 'Last two weeks, without monthly passes' },
};

export default function Panel({ view, tip }) {
  const id = VIEWS[view] ? view : 'rooftop';
  const { label, Component, note } = VIEWS[id];
  useEffect(() => { window.scrollTo(0, 0); }, [id]);
  const now = new Date();
  return (
    <div className="panel">
      <aside className="side">
        <Logo note="Operator panel" />
        <nav aria-label="Panel">
          {Object.entries(VIEWS).map(([key, v]) => <a key={key} href={`#/panel/${key}`} aria-current={key === id ? 'page' : undefined}>{v.label}</a>)}
        </nav>
        <a className="side-back" href="#/">View the site</a>
      </aside>
      <main className="work">
        <h1>{label}</h1>
        <p className="work-note">{note ?? `${longDay(now)}, ${clock(now)}`}</p>
        <Component tip={tip} />
      </main>
    </div>
  );
}

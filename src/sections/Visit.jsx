import { GARAGE } from '../data/config.js';
import { useStore } from '../state/store.js';

export default function Visit({ go }) {
  const openBest = useStore((s) => s.openBestBay);
  const facts = [['Where', GARAGE.area], ['Open', 'Every day, 24 hours'], ['Height limit', GARAGE.maxHeight], ['Way in', 'East ramp, straight to the rooftop']];
  return (
    <section id="visit" className="chapter is-last" data-shot="6">
      <div className="copy" data-reveal>
        <h2>Look for the lit rooftop</h2>
        <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div><button type="button" className="btn" onClick={openBest}>Reserve a bay</button></div>
      </div>
      <footer className="foot">
        <span>PARKNEX is a concept project. Bays, plates and prices are demo data.</span>
        <button type="button" onClick={() => go('top')}>Back to the rooftop</button>
      </footer>
    </section>
  );
}

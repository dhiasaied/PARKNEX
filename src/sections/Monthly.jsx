import { RATES } from '../data/config.js';
import { money } from '../lib/pricing.js';
import { useStore } from '../state/store.js';

export default function Monthly() {
  const openBest = useStore((s) => s.openBestBay);
  return (
    <section id="monthly" className="chapter" data-shot="5">
      <div className="copy" data-reveal>
        <h2>A bay with your name on it</h2>
        <p>Monthly members keep the same bay, day and night. It stays empty when you are out, and its light turns white so nobody is tempted.</p>
        <p className="big-price"><b>{money(RATES.month.price)}</b> for {RATES.month.days} days</p>
        <div><button type="button" className="btn" onClick={openBest}>Choose your monthly bay</button></div>
      </div>
    </section>
  );
}

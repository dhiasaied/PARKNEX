import { useStore } from '../state/store.js';
import { endFilm } from '../state/rooftop.js';

const STEPS = [
  () => 'Coming up the ramp',
  (b) => `Reading plate ${b.plate}`,
  (b) => `Barrier open. Follow the blue light to ${b.bay}`,
  (b) => `Parked in ${b.bay}`,
];

/** Captions over the filmed arrival. */
export default function FilmHud() {
  const film = useStore((s) => s.film);
  if (!film) return null;
  return (
    <div className="film">
      <div className="film-text" aria-live="polite">
        <span className="film-plate">{film.booking.plate}</span>
        <p key={film.step}>{STEPS[film.step](film.booking)}</p>
        <ol aria-hidden="true">{STEPS.map((_, i) => <li key={i} className={i <= film.step ? 'on' : ''} />)}</ol>
      </div>
      <button type="button" className="btn ghost small" onClick={endFilm}>Skip</button>
    </div>
  );
}

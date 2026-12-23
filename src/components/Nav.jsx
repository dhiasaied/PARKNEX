import { useEffect, useState } from 'react';
import { useStore } from '../state/store.js';
import Logo from './Logo.jsx';

const LINKS = [['how', 'How it works'], ['rates', 'Rates'], ['monthly', 'Monthly'], ['visit', 'Getting here']];

export default function Nav({ go }) {
  const openBest = useStore((s) => s.openBestBay);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  const jump = (id) => { setOpen(false); go(id); };
  return (
    <header className={`nav ${open ? 'is-open' : ''}`}>
      <Logo />
      <nav id="menu" aria-label="Main">
        {LINKS.map(([id, label]) => <button key={id} type="button" onClick={() => jump(id)}>{label}</button>)}
        <a href="#/panel">Operator panel</a>
      </nav>
      <button type="button" className="btn small" onClick={() => { setOpen(false); openBest(); }}>Reserve a bay</button>
      <button type="button" className="burger" aria-expanded={open} aria-controls="menu" aria-label="Menu" onClick={() => setOpen(!open)}><i /><i /></button>
    </header>
  );
}

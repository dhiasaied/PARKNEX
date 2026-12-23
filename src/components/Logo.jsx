export default function Logo({ note }) {
  return (
    <a className="logo" href="#/" aria-label="PARKNEX, home">
      <svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" /><path d="M20 50V14h15a12 12 0 0 1 0 24h-6" /></svg>
      <span>PARKNEX{note && <small>{note}</small>}</span>
    </a>
  );
}

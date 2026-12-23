import { useEffect } from 'react';
import { useStore } from '../state/store.js';

export default function Toast() {
  const toast = useStore((s) => s.toast);
  const dismiss = useStore((s) => s.dismissToast);
  // On the site a booking already has its own confirmation, so the toast waits for the panel.
  const show = toast && (window.location.hash.startsWith('#/panel') || !toast.title.startsWith('New booking'));
  useEffect(() => {
    if (!show) return undefined;
    const t = setTimeout(dismiss, 6000);
    return () => clearTimeout(t);
  }, [show, toast, dismiss]);
  return (
    <div className="toast-area" role="status">
      {show && <div className="toast" key={toast.id}><i /><div><b>{toast.title}</b><span>{toast.text}</span></div></div>}
    </div>
  );
}

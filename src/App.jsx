import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Stage from './three/Stage.jsx';
import { openRooftop } from './three/mood.js';
import { parkSeededCars, startLife } from './state/rooftop.js';
import { useStore } from './state/store.js';
import Toast from './components/Toast.jsx';
import Panel from './panel/Panel.jsx';
import Site from './sections/Site.jsx';

gsap.registerPlugin(ScrollTrigger);
parkSeededCars();

const watchHash = (run) => {
  window.addEventListener('hashchange', run);
  return () => window.removeEventListener('hashchange', run);
};
const readHash = () => window.location.hash;

export default function App() {
  const hash = useSyncExternalStore(watchHash, readHash);
  const panel = hash.startsWith('#/panel');
  const tip = useRef();
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    if (!ready) return undefined;
    const intro = openRooftop(() => useStore.getState().finishIntro());
    return () => intro?.kill();
  }, [ready]);
  useEffect(() => startLife(), []);

  return (
    <>
      {panel ? <Panel view={hash.split('/')[2] || 'rooftop'} tip={tip} /> : <Site ready={ready} tip={tip} />}
      <Stage tip={tip} onReady={onReady} />
      <Toast />
      <div className={`veil ${ready ? 'is-gone' : ''}`} aria-hidden="true"><span>PARKNEX</span></div>
    </>
  );
}


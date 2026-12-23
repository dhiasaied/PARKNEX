import { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { StageSlot } from '../three/Stage.jsx';
import { measure, update } from '../lib/scroll.js';
import { reducedMotion } from '../lib/device.js';
import { useStore } from '../state/store.js';
import BayTip from '../components/BayTip.jsx';
import Drawer from '../components/Drawer.jsx';
import FilmHud from '../components/FilmHud.jsx';
import Nav from '../components/Nav.jsx';
import Hero from './Hero.jsx';
import HowItWorks from './HowItWorks.jsx';
import Rates from './Rates.jsx';
import Monthly from './Monthly.jsx';
import Visit from './Visit.jsx';

export default function Site({ ready, tip }) {
  const root = useRef();
  const lenis = useRef();
  const focused = useStore((s) => s.drawer !== 'closed' || Boolean(s.film));

  useEffect(() => {
    window.scrollTo(0, 0);
    const smooth = new Lenis({ lerp: reducedMotion() ? 1 : 0.1 });
    lenis.current = smooth;
    const onScroll = ({ scroll: y }) => {
      update(y);
      ScrollTrigger.update();
      const { hover, setHover } = useStore.getState();
      if (hover) setHover(null);
    };
    smooth.on('scroll', onScroll);
    const raf = (t) => smooth.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    const sizes = new ResizeObserver(measure);
    sizes.observe(root.current);

    const ctx = gsap.context(() => {
      if (reducedMotion()) return;
      gsap.utils.toArray('[data-reveal]').forEach((el) => {
        gsap.from(el.children, {
          y: 44, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 78%', toggleActions: 'play none none reverse' },
        });
      });
    }, root);
    if (import.meta.env.DEV) window.__parknex = { lenis: smooth, useStore };
    return () => {
      ctx.revert();
      sizes.disconnect();
      gsap.ticker.remove(raf);
      smooth.destroy();
      useStore.getState().closeDrawer();
    };
  }, []);

  useEffect(() => {
    if (focused) lenis.current?.stop();
    else lenis.current?.start();
  }, [focused]);

  const go = useCallback((id) => {
    lenis.current?.scrollTo(id === 'top' ? 0 : `#${id}`, { duration: 1.8, immediate: reducedMotion() });
  }, []);

  return (
    <div className={`site ${focused ? 'is-focused' : ''}`}>
      <div className="site-stage">
        <StageSlot className="slot" mode="site" />
        <BayTip ref={tip} />
      </div>
      <div className="site-page" ref={root} inert={focused}>
        <Nav go={go} />
        <main>
          <Hero ready={ready} go={go} />
          <HowItWorks />
          <Rates />
          <Monthly />
          <Visit go={go} />
        </main>
      </div>
      <Drawer />
      <FilmHud />
    </div>
  );
}

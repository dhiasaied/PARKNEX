import gsap from 'gsap';
import { reducedMotion } from '../lib/device.js';

/** Light levels of the rooftop, from 0 (closed) to 1 (open). */
export const mood = { lamp: 0, leds: 0 };

/** Lamps strike, flicker, settle; then the bay lights spread out from the mast. */
export function openRooftop(onDone) {
  if (reducedMotion()) {
    mood.lamp = mood.leds = 1;
    onDone?.();
    return null;
  }
  return gsap
    .timeline({ delay: 0.5, onComplete: onDone })
    .to(mood, { lamp: 0.5, duration: 0.07 })
    .to(mood, { lamp: 0.08, duration: 0.09 })
    .to(mood, { lamp: 0.65, duration: 0.06, delay: 0.16 })
    .to(mood, { lamp: 0.2, duration: 0.1 })
    .to(mood, { lamp: 1, duration: 1.3, ease: 'power2.out' })
    .to(mood, { leds: 1, duration: 1.5, ease: 'power1.in' }, '-=0.7');
}

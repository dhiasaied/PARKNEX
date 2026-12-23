/** Scroll position expressed as a camera shot: 2.5 is halfway between shots 2 and 3. */
export const scroll = { shot: 0, marks: [] };

/** Reads where each [data-shot] block sits, so the camera never drifts from the text. */
export function measure() {
  scroll.marks = [...document.querySelectorAll('[data-shot]')]
    .map((el) => {
      const box = el.getBoundingClientRect();
      const y = box.top + window.scrollY + box.height / 2 - window.innerHeight / 2;
      return { shot: Number(el.dataset.shot), y: Math.max(0, y) };
    })
    .sort((a, b) => a.y - b.y);
  update(window.scrollY);
}

const ease = (t) => t * t * (3 - 2 * t);

export function update(y) {
  const { marks } = scroll;
  if (!marks.length) return;
  if (y <= marks[0].y) { scroll.shot = marks[0].shot; return; }
  for (let i = 1; i < marks.length; i++) {
    if (y <= marks[i].y) {
      const a = marks[i - 1], b = marks[i];
      // Each shot holds still for a moment around its text.
      const t = Math.min(1, Math.max(0, ((y - a.y) / (b.y - a.y) - 0.14) / 0.72));
      scroll.shot = a.shot + (b.shot - a.shot) * ease(t);
      return;
    }
  }
  scroll.shot = marks.at(-1).shot;
}

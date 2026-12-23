const FONT = {
  0: '0e11131519110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e', 4: '02060a121f0202',
  5: '1f101e0101110e', 6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c',
};

/** Number drawn like the LED counters at a garage entrance. */
export default function DotMatrix({ value, label }) {
  const digits = String(value).padStart(2, '0').split('');
  return (
    <svg className="dots" viewBox={`0 0 ${digits.length * 6 - 1} 7`} role="img" aria-label={label}>
      {digits.flatMap((d, i) =>
        Array.from({ length: 35 }, (_, k) => {
          const x = k % 5, y = Math.floor(k / 5);
          const on = (parseInt(FONT[d].substr(y * 2, 2), 16) >> (4 - x)) & 1;
          return <circle key={`${i}-${k}`} cx={i * 6 + x + 0.5} cy={y + 0.5} r="0.4" className={on ? 'on' : ''} />;
        }),
      )}
    </svg>
  );
}

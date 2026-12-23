const TUNISIAN = /^\d{1,3} TUN \d{1,4}$/;
const FOREIGN = /^(?=.*[A-Z])(?=.*\d)[A-Z0-9]{4,10}$/;

/** Formats a plate while it is typed: "215tun4821" becomes "215 TUN 4821". */
export function formatPlate(raw) {
  const text = String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const local = text.match(/^(\d{1,3})(T(?:U(?:N)?)?)(\d{0,4})/);
  if (local && text.length <= 10) {
    const [, series, letters, number] = local;
    if (letters === 'TUN') return `${series} TUN${number ? ` ${number}` : ''}`;
    if (!number) return `${series} ${letters}`;
  }
  // Seven digits in a row can only be a Tunisian plate typed without its letters.
  if (/^\d{7}$/.test(text)) return `${text.slice(0, 3)} TUN ${text.slice(3)}`;
  return text.slice(0, 10);
}

export function isPlate(value) {
  const plate = String(value).trim();
  return TUNISIAN.test(plate) || FOREIGN.test(plate);
}

/** The same plate typed two ways gives the same key. */
export function plateKey(value) {
  return String(value).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

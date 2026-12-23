const stamp = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
const safe = (t) => String(t).replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');

export function bookingToIcs(booking, garage) {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PARKNEX//Booking//EN', 'BEGIN:VEVENT',
    `UID:${booking.id}@parknex`, `DTSTAMP:${stamp(booking.createdAt)}`,
    `DTSTART:${stamp(booking.start)}`, `DTEND:${stamp(booking.end)}`,
    `SUMMARY:${safe(`Parking at ${garage.name}, bay ${booking.bay}`)}`,
    `DESCRIPTION:${safe(`Plate ${booking.plate}. The barrier reads it and opens by itself.`)}`,
    `LOCATION:${safe(`${garage.name} ${garage.level}, ${garage.area}`)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}

export function download(name, text, type = 'text/calendar') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

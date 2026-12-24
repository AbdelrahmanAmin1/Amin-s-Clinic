/** A calendar file for one appointment. */

export interface CalendarEvent {
  id: string;
  start: Date;
  end: Date;
  title: string;
  place: string;
  notes: string;
  url: string;
  /** Reminder this many minutes before. */
  remind: number;
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
const text = (v: string) => v.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

/** Lines longer than 75 bytes must be folded, without cutting a letter in half. */
function fold(line: string): string {
  const parts: string[] = [];
  let part = '';
  let size = 0;
  for (const ch of line) {
    const bytes = new TextEncoder().encode(ch).length;
    if (size + bytes > 74) {
      parts.push(part);
      part = '';
      size = 0;
    }
    part += ch;
    size += bytes;
  }
  return [...parts, part].join('\r\n ');
}

export function calendarFile(e: CalendarEvent, now = new Date()): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Clinic turns//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${e.id}@clinic-turns`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(e.start)}`,
    `DTEND:${stamp(e.end)}`,
    `SUMMARY:${text(e.title)}`,
    `LOCATION:${text(e.place)}`,
    `DESCRIPTION:${text(e.notes)}`,
    `URL:${e.url}`,
    'BEGIN:VALARM',
    `TRIGGER:-PT${e.remind}M`,
    'ACTION:DISPLAY',
    `DESCRIPTION:${text(e.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].map(fold).join('\r\n');
}

import { formatInTimeZone } from 'date-fns-tz';
import { hr } from 'date-fns/locale';
import type { Content } from '../../functions/src/domain';
export const courseTimezone = 'Europe/Zagreb';
export function formatDate(date: string | number) {
  return formatInTimeZone(new Date(date), courseTimezone, 'd. MMMM yyyy. · HH:mm', { locale: hr });
}
const icsDate = (date: string) =>
  new Date(date)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
const escape = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
function fold(line: string) {
  let result = '',
    bytes = 0;
  for (const ch of line) {
    const len = new TextEncoder().encode(ch).length;
    if (bytes + len > 73) {
      result += '\r\n ';
      bytes = 1;
    }
    result += ch;
    bytes += len;
  }
  return result;
}
export function toICS(events: Content[]) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Course Workspace//HR',
    'CALSCALE:GREGORIAN',
  ];
  for (const e of events)
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.id}@course-workspace`,
      `DTSTAMP:${icsDate(new Date().toISOString())}`,
      `DTSTART:${icsDate(e.startsAt)}`,
      `DTEND:${icsDate(e.endsAt)}`,
      `SUMMARY:${escape(e.title)}`,
      `DESCRIPTION:${escape(e.body)}`,
      `LOCATION:${escape(e.location)}`,
      'END:VEVENT',
    );
  return [...lines, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
export function googleCalendarUrl(e: Content) {
  return (
    'https://calendar.google.com/calendar/render?' +
    new URLSearchParams({
      action: 'TEMPLATE',
      text: e.title,
      dates: `${icsDate(e.startsAt)}/${icsDate(e.endsAt)}`,
      details: e.body,
      location: e.location,
      ctz: courseTimezone,
    })
  );
}

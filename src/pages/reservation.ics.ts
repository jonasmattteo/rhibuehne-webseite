import type { APIRoute } from 'astro';
import { getReservation } from '../lib/reservation';

/** Kalender-Erinnerung für die Öffnung der Ticket-Reservation */
export const GET: APIRoute = async ({ site }) => {
  const r = await getReservation();
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rhibuehne Eglisau//Reservation//DE', 'CALSCALE:GREGORIAN'];
  if (r.ab && r.stueck) {
    const link = new URL(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/tickets/`, site).href;
    lines.push(
      'BEGIN:VEVENT',
      `UID:reservation-${stamp(r.ab)}@rhibuehne.ch`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(r.ab)}`,
      `DTEND:${stamp(new Date(r.ab.getTime() + 30 * 60_000))}`,
      `SUMMARY:Rhibühne: Reservation «${r.stueck.titel}» öffnet`,
      `DESCRIPTION:Jetzt Tickets reservieren: ${link}`,
      `URL:${link}`,
      'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:Reservation öffnet in 15 Minuten', 'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return new Response(lines.join('\r\n') + '\r\n', { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
};

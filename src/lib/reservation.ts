import { getEinstellung } from './utils';

/**
 * Reservationsstatus der aktuellen Saison.
 *
 * Die Seite ist statisch – der Status wird beim Build berechnet UND im Browser
 * nochmals anhand der Uhrzeit geprüft (siehe Base.astro). So schaltet die Seite
 * pünktlich zur Öffnung um, ohne dass jemand neu veröffentlichen muss.
 *
 *  vorher       – Reservation noch nicht offen (oder kein Eventfrog-Link)
 *  offen        – Reservation läuft
 *  ausverkauft  – im Admin als ausverkauft markiert
 *  vorbei       – Dernière ist gespielt / kein aktuelles Stück
 */
export type TicketStatus = 'vorher' | 'offen' | 'ausverkauft' | 'vorbei';
export const TICKET_STATUS: TicketStatus[] = ['vorher', 'offen', 'ausverkauft', 'vorbei'];

const TZ = 'Europe/Zurich';

/** "2027-02-15T18:00" (Schweizer Zeit) → Date */
export function zuerichZeit(datum: string): Date {
  const [d, t = '00:00'] = datum.replace(' ', 'T').split('T');
  const guess = new Date(`${d}T${t.slice(0, 5)}:00Z`);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(guess)
      .map((p) => [p.type, p.value]),
  );
  const alsZuerich = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return new Date(guess.getTime() - (alsZuerich - guess.getTime()));
}

const ymd = (d: Date) => d.toLocaleDateString('sv-SE', { timeZone: TZ });

export async function getReservation() {
  const stueck = (await getEinstellung('startseite')).stueck;
  const res = stueck?.reservation;
  const spiel = stueck?.auffuehrungen ?? [];
  const letzte = spiel.at(-1);

  const ab = res?.ab ? zuerichZeit(res.ab) : undefined;
  // Bis Ende des Tages der Dernière gilt die Saison als laufend
  const ende = letzte ? new Date(zuerichZeit(ymd(letzte.datum)).getTime() + 86_400_000) : undefined;
  const eventfrog = res?.eventfrog?.trim() || undefined;
  const ausverkauft = !!res?.ausverkauft;

  function status(jetzt = new Date()): TicketStatus {
    if (!stueck || !ende || jetzt >= ende) return 'vorbei';
    if (ausverkauft) return 'ausverkauft';
    if (eventfrog && (!ab || jetzt >= ab)) return 'offen';
    return 'vorher';
  }

  const abText = ab
    ? `${ab.toLocaleDateString('de-CH', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${ab.toLocaleTimeString('de-CH', { timeZone: TZ, hour: '2-digit', minute: '2-digit' })} Uhr`
    : undefined;
  const abKurz = ab
    ? `${ab.toLocaleDateString('de-CH', { timeZone: TZ, day: 'numeric', month: 'long' })}, ${ab.toLocaleTimeString('de-CH', { timeZone: TZ, hour: '2-digit', minute: '2-digit' })} Uhr`
    : undefined;

  return {
    stueck,
    spiel,
    ab,
    ende,
    eventfrog,
    ausverkauft,
    hinweis: res?.hinweis?.trim() || undefined,
    status,
    abText,
    abKurz,
    /** Für das Browser-Skript in Base.astro */
    client: { ab: ab?.getTime() ?? null, ende: ende?.getTime() ?? null, eventfrog: !!eventfrog, ausverkauft, aktiv: !!stueck },
  };
}

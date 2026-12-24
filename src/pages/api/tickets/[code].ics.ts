/** The turn as a calendar file. */
import type { APIRoute } from 'astro';
import { ADDRESS, PHONE } from '../../../content/clinic';
import { pages } from '../../../content/pages';
import { ui } from '../../../content/ui';
import { addDays, cairoInstant, digits, span, toClock, type Day } from '../../../lib/cairo';
import { calendarFile } from '../../../lib/ics';
import { getSettings } from '../../../server/db';
import { publicUrl } from '../../../server/http';
import { clinicDb } from '../../../server/live';
import { findByCode } from '../../../server/queue';
import { planFor, turnStarts } from '../../../server/schedule';

/** A moment given as minutes from the evening's own midnight, which may be past the next one. */
const moment = (day: Day, minutes: number) =>
  cairoInstant(minutes >= 24 * 60 ? addDays(day, 1) : day, toClock(minutes));

export const GET: APIRoute = ({ params, url }) => {
  const db = clinicDb();
  const b = findByCode(db, params.code!);
  if (!b || b.status === 'cancelled') return new Response('Not found', { status: 404 });

  const plan = planFor(db, b.day);
  const { start, end } = span(plan);
  const exact = getSettings(db).showAround;
  const from = exact ? turnStarts(plan, b.turn) : start;
  const u = ui[b.lang];
  const file = calendarFile({
    id: b.code,
    start: moment(b.day, from),
    end: moment(b.day, exact ? Math.max(from + 15, Math.min(end, from + 30)) : end),
    title: u.turnWith(b.turn, pages[b.lang].name),
    place: ADDRESS[b.lang],
    // No spaces in the number: in plain Arabic text they would turn its groups around.
    notes: `${exact ? `${u.aroundNote}\n` : ''}${u.call}: ${digits(PHONE, b.lang)}`,
    url: publicUrl(`${b.lang === 'en' ? '/en' : ''}/t/${b.code}`, url),
    remind: 120,
  });
  return new Response(file, {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="clinic-turn.ics"' },
  });
};

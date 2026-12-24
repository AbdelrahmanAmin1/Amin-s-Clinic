/** A patient takes a turn. */
import type { APIRoute } from 'astro';
import type { BookingError } from '../../content/ui';
import { isDay } from '../../lib/cairo';
import { egyptianMobile, personName } from '../../lib/phone';
import { json, readJson } from '../../server/http';
import { HOUR, count, tooMany, visitor } from '../../server/limits';
import { clinicDb } from '../../server/live';
import { takeTurn } from '../../server/queue';

/** Bookings one connection may make in an hour. Many phones can share one address in Egypt, so not too few. */
const PER_HOUR = 10;

const REQUEST_ID = /^[0-9a-f]{32}$/;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const no = (error: BookingError, status: number) => json({ error }, status);

  const form = await readJson(request);
  if (!form) return no('network', 400);
  // A field people never see. Only programs fill it in.
  if (form.website) return no('slow', 429);

  const name = personName(String(form.name ?? ''));
  if (!name) return no('name', 422);
  const phone = egyptianMobile(String(form.phone ?? ''));
  if (!phone) return no('phone', 422);
  if (form.consent !== true) return no('consent', 422);
  if (!isDay(form.day)) return no('closed', 422);

  const who = `book:${visitor(request, clientAddress)}`;
  if (tooMany(who, PER_HOUR, HOUR)) return no('slow', 429);

  const result = takeTurn(clinicDb(), {
    day: form.day,
    name,
    phone,
    visit: form.visit === 'follow' ? 'follow' : 'new',
    lang: form.lang === 'en' ? 'en' : 'ar',
    source: 'web',
    requestId: REQUEST_ID.test(String(form.requestId)) ? String(form.requestId) : undefined,
  });
  if (!result.ok) return no(result.error, 409);
  count(who);
  return json({ code: result.booking.code, turn: result.booking.turn }, 201);
};

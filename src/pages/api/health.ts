/** Lets the server check that the site and its database are working. */
import type { APIRoute } from 'astro';
import { json } from '../../server/http';
import { clinicDb } from '../../server/live';

export const GET: APIRoute = () => {
  clinicDb().prepare('SELECT 1').get();
  return json({ ok: true });
};

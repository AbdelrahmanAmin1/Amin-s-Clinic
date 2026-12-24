/** One action from the clinic screen. Needs a clinic login. */
import type { APIRoute } from 'astro';
import { clinicAction } from '../../server/clinic';
import { json, readJson, signedIn } from '../../server/http';
import { clinicDb } from '../../server/live';

export const POST: APIRoute = async ({ cookies, request }) => {
  if (!signedIn(cookies)) return json({ ok: false, error: 'login' }, 401);
  const fields = await readJson(request);
  if (!fields) return json({ ok: false, error: 'request' }, 400);
  const result = clinicAction(clinicDb(), fields);
  return json(result, result.ok ? 200 : 409);
};

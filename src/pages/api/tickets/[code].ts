/** A patient gives their turn up. The code in the address is the key. */
import type { APIRoute } from 'astro';
import { json } from '../../../server/http';
import { clinicDb } from '../../../server/live';
import { cancelByPatient } from '../../../server/queue';

export const DELETE: APIRoute = ({ params }) => {
  const done = cancelByPatient(clinicDb(), params.code!);
  return json({ ok: done }, done ? 200 : 409);
};

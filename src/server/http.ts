/** Small helpers for pages and API routes. */
import type { AstroCookies } from 'astro';
import { COOKIE, validSession } from './auth';
import { clinicDb } from './live';

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

/** The request's JSON object, or null when it isn't one. */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  if (!request.headers.get('content-type')?.startsWith('application/json')) return null;
  try {
    const body: unknown = await request.json();
    return body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Did this request come from one of our own pages? The browser writes both
 * headers itself. `Astro.url` can't be used: in production it says localhost.
 */
export function fromHere({ headers }: Request): boolean {
  const origin = headers.get('origin');
  // Compare hosts only: behind the proxy we see http while the browser says https.
  if (origin) return URL.canParse(origin) && new URL(origin).host === headers.get('host');
  return headers.get('sec-fetch-site') === 'same-origin';
}

/** Is the visitor's side of the connection encrypted? */
export function isSecure(request: Request, url: URL): boolean {
  if (process.env.TRUST_PROXY === '1') return request.headers.get('x-forwarded-proto') === 'https';
  return url.protocol === 'https:';
}

/** A public address on this site. Set SITE_URL, since behind the proxy we only see http. */
export function publicUrl(path: string, here: URL): string {
  return new URL(path, process.env.SITE_URL || here.origin).href;
}

/** Does this device hold a clinic login? Every clinic page and action asks. */
export function signedIn(cookies: AstroCookies): boolean {
  return validSession(clinicDb(), cookies.get(COOKIE)?.value);
}

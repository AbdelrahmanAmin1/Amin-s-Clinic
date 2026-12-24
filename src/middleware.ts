import { defineMiddleware } from 'astro:middleware';
import { fromHere } from './server/http';

// Pages and answers that hold someone's details or change by the minute.
const PRIVATE = /^\/(api|clinic|live|t|en\/t)(\/|$)/;

export const onRequest = defineMiddleware(async ({ request, url }, next) => {
  // Nothing may be changed by a form or script on another website.
  if (request.method !== 'GET' && request.method !== 'HEAD' && !fromHere(request)) {
    return new Response('Forbidden', { status: 403 });
  }

  const response = await next();
  const { headers } = response;
  const isPrivate = PRIVATE.test(url.pathname);
  headers.set('Cache-Control', isPrivate ? 'no-store' : 'no-cache');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  // A ticket's address is its key, so never pass it on to another site.
  headers.set('Referrer-Policy', isPrivate ? 'same-origin' : 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  if (isPrivate) headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
});

import type { APIRoute } from 'astro';
import { publicUrl } from '../server/http';

export const GET: APIRoute = ({ url }) =>
  new Response(`User-agent: *\nDisallow: /api/\nDisallow: /live/\n\nSitemap: ${publicUrl('/sitemap.xml', url)}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });

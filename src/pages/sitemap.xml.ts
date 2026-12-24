import type { APIRoute } from 'astro';
import { publicUrl } from '../server/http';

const PAGES = [
  { ar: '/', en: '/en/' },
  { ar: '/privacy', en: '/en/privacy' },
];

export const GET: APIRoute = ({ url }) => {
  const at = (path: string) => publicUrl(path, url);
  const rows = PAGES.flatMap((page) =>
    (['ar', 'en'] as const).map((lang) =>
      `<url><loc>${at(page[lang])}</loc>` +
      (['ar', 'en'] as const).map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${at(page[l])}"/>`).join('') +
      '</url>'),
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${rows.join('')}</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};

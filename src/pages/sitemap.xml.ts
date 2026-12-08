import type { APIRoute } from 'astro';
import { SITE_URL } from '../config/site';

export const prerender = true;

const paths = [
  '/',
  '/easy-grader/',
  '/final-exam-calculator/',
  '/semester-grade-calculator/',
  '/weighted-grade-calculator/',
  '/final-grade-calculator/',
  '/about/',
  '/privacy/',
  '/terms/',
];

export const GET: APIRoute = () => {
  const lastmod = new Date().toISOString().slice(0, 10);

  const urls = paths
    .map(
      (path) => `  <url>
    <loc>${SITE_URL}${path}</loc>
    <lastmod>${lastmod}</lastmod>
  </url>`,
    )
    .join('\n');

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};

/**
 * Sitemap generado en cada pedido, desde la base.
 *
 * `@astrojs/sitemap` lo armaba durante el build: incluía el panel (/admin/…) y
 * nunca las fichas, porque las rutas con [slug] no existen en ese momento.
 * Así, ocultar o publicar una propiedad se refleja solo.
 *
 * Conserva el nombre `sitemap-index.xml` porque es la URL que ya publicaba el
 * sitio (robots.txt); Google acepta un <urlset> con cualquier nombre.
 * Al agregar una página pública nueva, sumarla a PAGES.
 */
import type { APIRoute } from 'astro';
import { supabase, PUBLIC_TABLE } from '../lib/supabase';

export const prerender = false;

const PAGES = ['/', '/corporativo/', '/catalogo/', '/venta/', '/alquiler/', '/invertir/', '/nosotros/', '/contacto/'];

export const GET: APIRoute = async ({ site }) => {
  const { data, error } = await supabase
    .from(PUBLIC_TABLE)
    .select('slug, for_sale, for_rent, sale_status, rent_status, updated_at');

  // Un sitemap sin fichas le diría a Google que ya no existen. Con 503 conserva
  // el anterior y vuelve a intentar.
  if (error) {
    console.error('[sitemap] Supabase error:', error.message);
    return new Response('Sitemap no disponible', { status: 503, headers: { 'Retry-After': '3600' } });
  }

  const urls: { path: string; lastmod?: string }[] = PAGES.map((path) => ({ path }));
  for (const p of data) {
    const lastmod = p.updated_at?.slice(0, 10);
    // Mismo criterio que las grillas: las vendidas y alquiladas no se listan.
    if (p.for_sale && p.sale_status !== 'sold')   urls.push({ path: `/venta/${encodeURIComponent(p.slug)}/`, lastmod });
    if (p.for_rent && p.rent_status !== 'rented') urls.push({ path: `/alquiler/${encodeURIComponent(p.slug)}/`, lastmod });
  }

  const body = urls
    .map((u) => `  <url><loc>${new URL(u.path, site).href}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
    .join('\n');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};

#!/usr/bin/env node
/**
 * Recomprime las fotos ya subidas a Supabase Storage (bucket property-images).
 *
 * Las fotos viejas son PNG/JPEG originales de celular (2–3 MB cada una). Vercel
 * las optimiza al servirlas, pero cada tamaño nuevo que se pide tiene que bajar
 * el original entero y la primera carga tarda 1–4 s. Desde que el admin
 * comprime al subir, las fotos nuevas ya llegan livianas; este script alinea las
 * viejas con el mismo criterio:
 *
 *   lado mayor ≤ 2400 px · WebP calidad 82 · cache-control de un año
 *
 * Qué hace, por cada foto PNG/JPEG referenciada en `properties` y `homepage_cards`:
 *   1. la baja, la convierte y la sube al MISMO directorio con extensión .webp;
 *   2. reemplaza la URL en `cover_image` y en `images` (mismo índice, así que
 *      `image_positions` sigue alineado: el encuadre es en porcentajes);
 *   3. deja el original en Storage como respaldo (salvo --delete-originals).
 *
 * Uso:
 *   node scripts/recompress-images.mjs                 # simulación: no escribe nada
 *   node scripts/recompress-images.mjs --apply         # sube y actualiza la base
 *   node scripts/recompress-images.mjs --apply --delete-originals
 *
 * Variables (se leen de .env):
 *   PUBLIC_SUPABASE_URL
 *   PUBLIC_SUPABASE_ANON_KEY     alcanza para simular (sólo ve propiedades visibles)
 *   SUPABASE_SERVICE_ROLE_KEY    obligatoria para --apply (y para ver las ocultas).
 *                                Nunca va al repo ni al navegador.
 *
 * Es idempotente: una foto que ya es .webp se saltea, así que se puede correr
 * de nuevo sin problema. Deja un registro en recompress-images.log.json.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';

// ── .env mínimo (sin dependencias) ────────────────────────────────────────
if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const APPLY = process.argv.includes('--apply');
const DELETE_ORIGINALS = process.argv.includes('--delete-originals');
const URL_BASE = process.env.PUBLIC_SUPABASE_URL;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const KEY = SERVICE || process.env.PUBLIC_SUPABASE_ANON_KEY;

const BUCKET = 'property-images';
const MAX_SIDE = 2400;
const QUALITY = 82;
const PUBLIC_PREFIX = `${URL_BASE}/storage/v1/object/public/${BUCKET}/`;

/** Fotos usadas en el código (no en la base) que también conviene convertir. */
const EXTRA = [
  `${PUBLIC_PREFIX}1ebbf264-8e59-4127-95a0-d49b2df5c546/1779382648915-0clll236b14.png`, // fondo mobile del hero
];

if (!URL_BASE || !KEY) {
  console.error('✘ Faltan PUBLIC_SUPABASE_URL y una key en .env');
  process.exit(1);
}
if (APPLY && !SERVICE) {
  console.error('✘ --apply necesita SUPABASE_SERVICE_ROLE_KEY en .env (la anon key no puede escribir).');
  process.exit(1);
}

const headers = { apikey: KEY, Authorization: `Bearer ${KEY}` };
const mb = (n) => (n / 1048576).toFixed(2) + ' MB';

async function rest(path, init = {}) {
  const res = await fetch(`${URL_BASE}/rest/v1/${path}`, { ...init, headers: { ...headers, ...(init.headers || {}) } });
  if (!res.ok) throw new Error(`${init.method || 'GET'} ${path} → ${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

// ── 1. Filas con fotos ───────────────────────────────────────────────────
// Con service key se lee la tabla real (incluye propiedades ocultas); sin ella,
// la vista pública.
const tables = [
  { name: SERVICE ? 'properties' : 'properties_public', write: 'properties' },
  { name: 'homepage_cards', write: 'homepage_cards' },
];
const rows = [];
for (const t of tables) {
  const data = await rest(`${t.name}?select=id,name,cover_image,images`);
  for (const r of data) rows.push({ ...r, table: t.write });
}

const isTarget = (u) => typeof u === 'string' && u.startsWith(PUBLIC_PREFIX) && /\.(png|jpe?g)$/i.test(u);
const urls = new Set(EXTRA.filter(isTarget));
for (const r of rows) for (const u of [r.cover_image, ...(r.images || [])]) if (isTarget(u)) urls.add(u);

console.log(`${APPLY ? 'APLICANDO' : 'SIMULACIÓN'} — ${rows.length} filas, ${urls.size} fotos PNG/JPEG para convertir${SERVICE ? '' : ' (sólo visibles: sin service key)'}\n`);

// ── 2. Convertir y subir ─────────────────────────────────────────────────
const map = {};      // url original → url webp
const log = [];
let before = 0, after = 0;

for (const src of urls) {
  const objectPath = decodeURIComponent(src.slice(PUBLIC_PREFIX.length));
  const destPath = objectPath.replace(/\.(png|jpe?g)$/i, '.webp');
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error(`descarga ${res.status}`);
    const input = Buffer.from(await res.arrayBuffer());
    const output = await sharp(input)
      .rotate()                                                     // respeta la orientación EXIF
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toBuffer();

    if (output.length >= input.length) {
      console.log(`=  ${objectPath}  (${mb(input.length)}; convertida no pesa menos, se deja)`);
      log.push({ src, skipped: 'no-gain', before: input.length, after: output.length });
      continue;
    }
    before += input.length; after += output.length;

    if (APPLY) {
      const up = await fetch(`${URL_BASE}/storage/v1/object/${BUCKET}/${destPath}`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'image/webp', 'x-upsert': 'true', 'cache-control': 'max-age=31536000' },
        body: output,
      });
      if (!up.ok) throw new Error(`subida ${up.status} ${await up.text()}`);
    }
    map[src] = PUBLIC_PREFIX + destPath.split('/').map(encodeURIComponent).join('/');
    log.push({ src, dest: map[src], before: input.length, after: output.length });
    console.log(`✔  ${objectPath}  ${mb(input.length)} → ${mb(output.length)}`);
  } catch (e) {
    console.error(`✘  ${objectPath}: ${e.message}`);
    log.push({ src, error: e.message });
  }
}

// ── 3. Reemplazar URLs en la base ────────────────────────────────────────
let updated = 0;
for (const r of rows) {
  const cover = map[r.cover_image] ?? r.cover_image;
  const images = (r.images || []).map((u) => map[u] ?? u);
  const changed = cover !== r.cover_image || images.some((u, i) => u !== r.images[i]);
  if (!changed) continue;
  updated++;
  console.log(`↻  ${r.table} · ${r.name}`);
  if (APPLY) {
    await rest(`${r.table}?id=eq.${r.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ cover_image: cover, images }),
    });
  }
}

// ── 4. Originales ────────────────────────────────────────────────────────
// Sólo se borran los que se convirtieron bien y nunca los de EXTRA (los usa el
// código desplegado hasta que se publique la versión con la URL nueva).
if (APPLY && DELETE_ORIGINALS) {
  const del = Object.keys(map).filter((u) => !EXTRA.includes(u)).map((u) => decodeURIComponent(u.slice(PUBLIC_PREFIX.length)));
  if (del.length) {
    const res = await fetch(`${URL_BASE}/storage/v1/object/${BUCKET}`, {
      method: 'DELETE',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefixes: del }),
    });
    console.log(res.ok ? `\n🗑  ${del.length} originales borrados` : `\n✘ No se pudieron borrar los originales: ${res.status}`);
  }
}

writeFileSync('recompress-images.log.json', JSON.stringify({ apply: APPLY, date: new Date().toISOString(), map, log }, null, 2));
console.log(`\nTotal: ${mb(before)} → ${mb(after)} (${before ? Math.round((1 - after / before) * 100) : 0}% menos) · ${updated} filas ${APPLY ? 'actualizadas' : 'a actualizar'}`);
if (!APPLY) console.log('Nada se modificó. Para aplicar: node scripts/recompress-images.mjs --apply');

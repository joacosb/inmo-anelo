# Inmobiliaria Añelo — Contexto del proyecto

## Stack actual

| Capa | Tecnología |
|---|---|
| Framework | Astro 5 (SSR en todas las páginas — `export const prerender = false`; no queda ninguna prerenderizada) |
| Adapter | `@astrojs/vercel` — deploy en Vercel |
| Base de datos | Supabase (PostgreSQL) |
| Auth admin | Supabase Auth (email/password) |
| Storage imágenes | Supabase Storage — bucket `property-images` (público) |
| Estilos | **Tailwind CSS v4** (`@import "tailwindcss"`) en `src/styles/global.css` con variables centralizadas en `@theme` |
| Iconos | Lucide (CDN) |
| Fuentes | Google Fonts — Cormorant Garamond (títulos display) + Montserrat (cuerpo) |
| Analytics | Google Tag Manager + Google Ads conversion tracking |

## Estructura de archivos clave

```
src/
  lib/
    supabase.ts          — cliente Supabase, tipos (Property, etc.), helpers statusClass/zoneLabel
    site-content.ts      — qué secciones tienen contenido publicado; fuente única de las
                           reglas que apagan bloques, tarjetas y sublinks (fail-open)
    contact.ts           — teléfono, WhatsApp, email, dirección, waLink(), quoteUrl(): fuente única
    map.ts               — capa base de los mapas Leaflet (OpenStreetMap; CARTO pide API key)
  env.d.ts               — tipos de Astro.locals (siteContent)
  middleware.ts          — protege /admin/* con cookie sb_token + memo de site-content por request
  pages/
    index.astro          — home orientada a empresas: hero, servicios incluidos, portafolio, Pampa III, proceso, CTA
    corporativo.astro    — SSR: propiedades corporativas (CorporateCard), proceso, FAQ y formulario #cotizar
    alquiler/            — grilla + mapa de alquiler permanente en bg-brand-black
      index.astro
      [slug].astro       — ficha pública con ListingDetail.astro en dark luxury
    venta/               — grilla + mapa de propiedades en venta en bg-brand-black
      index.astro
      [slug].astro       — ficha pública con ListingDetail.astro en dark luxury
    invertir.astro       — estática
    nosotros.astro       — estática
    404.astro            — página de error con el estilo del sitio (noindex)
    sitemap-index.xml.ts — sitemap SSR desde la base: páginas públicas + fichas publicadas
    contacto.astro       — QuoteForm + canales de contacto (lee ?interes= y ?propiedad=)
    admin/
      index.astro        — login (POST → set cookie sb_token)
      logout.astro       — borra cookie, redirige
      dashboard/         — métricas rápidas con tarjetas dark luxury (#242420)
      propiedades/
        index.astro      — lista de propiedades con toggle de estado 1-click
        [id].astro       — formulario de edición completa + gestión de fotos + preview de portada
        nueva.astro      — alta de nueva propiedad
      homepage/          — gestión del portafolio destacado
  components/
    Navbar.astro         — navbar fijo, 100% Tailwind. Alto en --nav-h; menú desktop desde lg:flex
    ContactDock.astro    — mobile: barra fija WhatsApp + Cotizar; desktop: botón flotante de WhatsApp
    QuoteForm.astro      — formulario de cotización: arma el mensaje y lo abre en WhatsApp (o email)
    CorporateCard.astro  — tarjeta de propiedad corporativa (carrusel + modal de corporativo.astro)
    ServicesIncluded.astro, HowWeWork.astro, CorporateFaq.astro — bloques compartidos home/corporativo
    FaqSchema.astro      — JSON-LD FAQPage; va junto a las preguntas visibles, con el mismo array
    Footer.astro         — pie de página unificado (sin mención de marcas secundarias)
    PropertyCard.astro   — tarjeta modular dark luxury (#242420). Soporta enlaces directos y hideStatus
    ListingsBrowser.astro— buscador de /venta/ y /alquiler/ con filtros oscuros y Leaflet
    ListingDetail.astro  — vista de detalle pública en contenedor oscuro con ficha técnica y mapa
  layouts/
    Layout.astro         — layout público (navbar, footer, ContactDock, tracking delegado de WhatsApp)
    AdminLayout.astro    — layout admin dark luxury (#1B1B18 / #242420) con marca oficial
  styles/
    global.css           — Tailwind v4, tokens @theme centralizados y reseteos globales
docs/
  GUIA-DE-ESTILOS.md     — reglas obligatorias de CSS/Tailwind para el sitio público
  tokens.css             — paleta compartida entre el sitio público y el admin
scripts/
  check-css.mjs          — guardia estática de global.css; corre como `prebuild`
  vendor-leaflet.mjs     — copia Leaflet a public/vendor/; corre como `prebuild`
  audit-ui.mjs           — auditoría visual (espaciado, alineación, contraste, desborde)
  check-rls.mjs          — verifica que RLS bloquee escrituras anónimas en Supabase
  recompress-images.mjs  — convierte las fotos viejas de Storage a WebP ≤2400px y actualiza las URLs
                           (simula por defecto; --apply necesita SUPABASE_SERVICE_ROLE_KEY en .env)
```

## Convenciones del Sistema de Diseño y CSS (Tailwind CSS v4)

> **Antes de cualquier cambio visual, leé [`docs/GUIA-DE-ESTILOS.md`](docs/GUIA-DE-ESTILOS.md).**
> Es la guía completa: capas de CSS, contenedor canónico, superficies claras/oscuras,
> tokens, breakpoints y los antipatrones que ya rompieron el sitio. Lo de abajo es el resumen.
>
> Dos comandos las verifican, así que no hay que acordarse de memoria:
> - `npm run check:css` — guardia estática, sin dependencias. **Corre solo en cada `npm run build`**
>   (enganchado como `prebuild`), también en el deploy de Vercel: si se reintroduce el bug, el build falla.
> - `npm run audit:ui` — auditoría con navegador contra el sitio levantado: espaciado, alineación,
>   contraste y desborde. Ninguno de esos cuatro problemas rompe el build, así que hay que medirlos.
> - `npm run check:rls` — verifica que Row Level Security bloquee escrituras anónimas. La anon key
>   es pública por diseño, así que RLS es lo único que protege la base.

- **Fuente de Verdad**: `@theme` en `src/styles/global.css` define la paleta oficial:
  - `--color-brand-black: #1B1B18`
  - `--color-brand-gold: #c9a84c`
  - `--color-brand-gold-light: #e8c97a`
  - `--font-display: 'Cormorant Garamond'`
  - `--font-body: 'Montserrat'`
- **Modularidad por Componente**: Los componentes Astro deben mantenerse aislados en sus archivos usando clases de Tailwind (ej. `bg-[#242420]`, `text-brand-gold`, `font-display`, `border-stone-800`, `rounded-2xl`) o bloques `<style>` específicos del archivo.
- **Sin Colisiones Globales**: En `global.css` NUNCA deben ponerse reglas genéricas a etiquetas HTML (ej. `nav { ... }`, `section { padding: … }` o `footer { … }`) que puedan colisionar con componentes específicos. Si un grupo de secciones legacy necesita el padding clásico, se usa la clase explícita `.section-pad`.
- **Todo el CSS propio va en una `@layer`**: Tailwind v4 declara `@layer theme, base, components, utilities`. El CSS **sin capa siempre le gana a las utilidades de Tailwind**, sin importar la especificidad. Por eso `global.css` tiene exactamente dos bloques:
  - `@layer base { … }` — tokens `:root`, `html`, `body`. El reseteo `* { margin: 0; padding: 0 }` NO se reescribe: ya lo aplica el preflight de Tailwind. Escribirlo fuera de capa anula todos los `p-*`, `m-*`, `mx-auto` y `space-y-*` del sitio.
  - `@layer components { … }` — todos los estilos legacy por clase (`.hero`, `.prop-card`, `.build-*`, etc.), de modo que las utilidades de Tailwind siempre puedan sobrescribirlos.
- **Alto del navbar**: única fuente de verdad en `--nav-h` (`:root`). Lo consumen `Navbar.astro` (`h-[var(--nav-h)]`), el offset del contenido en `Layout.astro` (`pt-[var(--nav-h)]`), `html { scroll-padding-top }` para los anclas, `.hero` y `.build-sticky`. Nunca hardcodear `70px` / `88px`.
- **Logo**: el logo oficial es la marca registrada en el INPI (Nº 2857413, clase 36): brújula +
  "AÑELO" en marrón, `public/logo-anelo.png`. Va siempre tal cual, sobre placa blanca (marrón sobre
  negro no se lee): no recolorear, redibujar ni volver al monograma "IA". Derivados: `favicon.png`
  y `apple-touch-icon.png` (sólo la brújula), `logo-inmobiliaria-anelo.png` (cuadrado, JSON-LD).
- **Navbar y Footer son 100% Tailwind**: `Navbar.astro` y `Footer.astro` no dependen de ninguna regla en `global.css` (no existen `.nav-links`, `.nav-logo`, `.footer-top`, etc.). El menú de escritorio aparece a partir de `lg` (1024px). Para que entre, "Inicio" no es un item (el logo lleva a la home; el drawer mobile sí lo lista) y las etiquetas son cortas (Empresas, Comprar, Alquilar, Invertir, Nosotros + CTA "Cotizar alojamiento"). Medido: a 1024px quedan ~27px entre logo y menú. Si sumás un item, volvé a medir.
- **Un solo ancho de contenido**: `--content-max` (80rem / 1280px). En markup Tailwind se usa `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`; en markup legacy, la clase equivalente `.container-site`. Toda sección de ancho completo lleva un contenedor adentro: la sección pone fondo y padding vertical, el contenedor pone ancho y gutter. Nunca gutters en porcentaje (`padding: 0 8%`), que desalinean respecto del resto de la página.
- **Superficies**: el sitio es dark luxury y la tipografía legacy (`.section-title`, `.section-sub`, `.section-label`) está pensada para fondo claro. Todo bloque oscuro lleva `on-dark`; todo bloque claro lleva `on-light`. Sin eso, `.section-title` queda `#1B1B18` sobre `#1B1B18` (invisible). El dorado `--color-brand-gold` sólo se usa sobre fondo oscuro: sobre blanco da 2.3:1.
- **WhatsApp**: una sola identidad en todo el sitio — `--color-wa` / `--color-wa-hover` con texto `--color-wa-ink` (nunca blanco: da 2:1). En Tailwind, `bg-wa text-wa-ink hover:bg-wa-hover`.

## Público principal y conversión

- **El foco del sitio son empresas que buscan alojamiento para su personal.** "Empresas" va
  primero en el menú, el CTA fijo es "Cotizar alojamiento" y la home habla a compras/logística.
  Inversión, venta y alquiler permanente siguen, pero en segundo plano.
- **Todo CTA de cotización apunta a `quoteUrl()`** (`/contacto/?interes=alquiler-corporativo#cotizar`);
  con `quoteUrl(nombre)` además precarga la propiedad en el mensaje.
- **No hay backend de formularios.** `QuoteForm` valida, arma un mensaje ordenado y lo abre en
  WhatsApp (o mailto). Nunca dejar un `<form>` sin handler: el envío por defecto (GET) mete los
  datos personales en la URL y Google Analytics los registra.
- **Conversiones**: un listener delegado en `Layout.astro` dispara `whatsapp_click` + la conversión
  de Google Ads en *cualquier* click a `wa.me`. No agregar `onclick="gtag(...)"` en los links
  (contaría doble). `data-track="..."` define la categoría del evento. El formulario dispara
  `generate_lead` + conversión por su cuenta.
- **Copy**: sólo afirmaciones que la inmobiliaria ya publica (24 hs para cotizar, contrato mínimo
  de 1 mes, servicios incluidos, contrato a nombre de la empresa, capacidades de cada propiedad).
  Nada de precios, facturación u otros compromisos sin confirmarlos.
- **Rentabilidad**: siempre "hasta 12% anual en USD", confirmado por la inmobiliaria. No usar rangos
  (convivían 8–12, 9–12 y 10–12 según la página).
- **Sin popups automáticos.** El de servicios que se abría a los 12 s se eliminó (tapaba la
  pantalla en mobile y Google penaliza los intersticiales).

## SEO técnico

- **Dominio canónico: con `www`** (Vercel redirige el pelado hacia ahí). Fuente única: `site` en
  `astro.config.mjs`, que consumen Layout, ListingDetail y el sitemap. `public/robots.txt` es estático
  y lo repite: si cambia uno, cambiar el otro.
- **Sitemap**: al agregar una página pública, sumarla a `PAGES` en `sitemap-index.xml.ts`. Las fichas
  salen solas. No volver a `@astrojs/sitemap`: no ve las rutas SSR con `[slug]` y listaba `/admin/`.
- **FAQPage sólo donde la FAQ se ve**, vía `FaqSchema`. Nunca en Layout.
- **Fotos**: los carruseles, el modal y la ficha precargan sólo las fotos vecinas y recién al
  interactuar. No precargar álbumes enteros.

## Portafolio y Navegación Directa (Homepage `index.astro`)

- Las tarjetas del portafolio en `index.astro` no muestran badges de ocupación (`hideStatus={true}`).
- Cada tarjeta navega directamente a la sección correspondiente mediante hipervínculos nativos (`<a>`), sin abrir modales genéricos intermedios (`noModal={true}`):
  - **Unidades Funcionales**: `/corporativo/#secComplejos`
  - **Complejos Residenciales**: `/corporativo/#secComplejos`
  - **Edificios de Departamentos**: `/corporativo/#secEdificios`
  - **Lotes e Inversión**: `/venta/?tipo=terreno`

## Venta y Alquiler Permanente (`/venta/`, `/alquiler/`)

- **Alquiler permanente es una sección propia del navbar**, no un sublink de "Comprar" (alquilar
  no es comprar). Sus sublinks usan `?tipo=` igual que venta, porque ambas páginas montan el
  mismo `ListingsBrowser`. No se filtran por contenido: si no hay resultados, el buscador ya
  muestra su propio estado vacío.

- Ambas páginas están envueltas en el contenedor oscuro `bg-brand-black` para continuidad visual con el hero y la navbar.
- **`ListingsBrowser.astro`**: Filtros en panel elevado `#242420` con bordes dorados y tarjetas dark luxury.
- **`ListingDetail.astro`**: Ficha `/venta/[slug]` y `/alquiler/[slug]` sobre fondo oscuro `bg-brand-black`, panel de ficha técnica `#242420` en blanco/dorado de alto contraste y breadcrumbs con links claros.

## Panel Administrador (`/admin/`)

- Toda la interfaz administrativa (`AdminLayout.astro`, `dashboard`, `propiedades`, `homepage`) está unificada bajo la misma línea estética **dark luxury** (`#1B1B18` / `#242420`), marcas en dorado y fuentes `Cormorant Garamond` / `Montserrat`.

### Visibilidad pública (`active`)

- `active` es el interruptor maestro de una propiedad: en `false` se conserva entera en el
  panel (datos, fotos, encuadres) pero desaparece del sitio. No hace falta borrar nada.
- No requiere filtrar en cada página: **todas las páginas públicas leen de la vista
  `properties_public`, que ya filtra `where active`**. Una ficha `/venta/[slug]` o
  `/alquiler/[slug]` de una propiedad oculta no encuentra fila y redirige a la grilla.
- Como `where active` excluye también `NULL`, en el admin sólo `active === true` cuenta
  como visible. No usar `!== false`: dejaría una fila NULL marcada como publicada cuando
  el sitio no la muestra.
- El listado `/admin/propiedades/` ya **no** filtra por `active`: muestra todas, marca las
  ocultas (foto en gris, borde punteado, badge "Oculta al público") y tiene un filtro
  Todas / Visibles / Ocultas que se recuerda en `localStorage`.
- Se cambia desde dos lugares: el botón `Ocultar` / `Mostrar` de cada card (PATCH directo,
  1 click) y la casilla "Visible en el sitio público" arriba del formulario de edición.

#### Bloques que se apagan solos

Ocultar propiedades deja secciones sin contenido, así que los bloques que dependen de
ellas se condicionan a que su grupo no esté vacío. Al agregar una subsección nueva hay
que hacer lo mismo: un `.map()` vacío no oculta el encabezado que lo envuelve.

- `/corporativo/`: `#secComplejos` sólo con complejos; el encabezado y la grilla de
  `#secEdificios` sólo con edificios (la `<section>` sobrevive porque contiene el CTA de
  cotización). La barra "Filtrar sólo disponibles" sólo si hay algo que filtrar, y sin
  ninguna propiedad se muestra un mensaje en lugar de una página hueca.
- `/invertir/`: la sección `#propiedades` desaparece entera.
- `/` (homepage): cada tarjeta del portafolio se esconde si su destino quedó vacío
  (`cardDest()` + `destinoVacio()` en `index.astro`), y la sección entera si no queda
  ninguna. **Es fail-open a propósito**: si la consulta a Supabase falla no se oculta
  nada, porque un link flojo es preferible a un portafolio en blanco por un error de red.
- `/venta/` y `/alquiler/` no necesitan nada: `ListingsBrowser` ya trae su estado vacío.

- `Navbar.astro`: cada sublink del menú (escritorio y mobile) se saca si su destino
  quedó vacío. Si un item se queda sin ningún sublink, desaparecen el chevron y el
  desplegable, pero **el link principal nunca se toca**: `/corporativo/` sigue siendo una
  página válida aunque una subsección esté vacía. `sublinks` se pone en `undefined` y no
  en `[]`, porque un array vacío es truthy y dejaría el dropdown colgado sin nada adentro.

Las reglas viven en un solo lugar, **`src/lib/site-content.ts`** (`getSiteContent()`), que
comparten el navbar, la homepage e `/invertir/`. Al agregar una sección enlazable hay que
sumar su regla ahí, no repetir la condición en cada página.

`src/middleware.ts` memoiza el resultado por request en `Astro.locals.siteContent()`: el
navbar y la página piden lo mismo y sin eso la home consultaría Supabase dos veces por
render. Es perezoso, así que una página que no lo use no paga ninguna consulta. Quien lo
consuma debe tolerar que sea `undefined` (una página prerenderizada no pasa por el
middleware) y caer a `getSiteContent()`.

Por esto mismo **`contacto.astro` y `nosotros.astro` dejaron de ser prerenderizadas**: eran
las dos únicas estáticas, y prerenderizarlas congelaba el menú en el estado que la base
tenía durante el build. Hoy no queda ninguna página prerenderizada.

---

## Modelo de datos — tabla `properties` en Supabase

```sql
id             uuid PK
name           text
slug           text UNIQUE
type           enum (complejo | edificio | uf)
zone           enum (centro | forestada)
status         enum (available | occupied | partial)
status_text    text   -- badge custom: "Ocupado", "¡Quedan 2!", etc.
description    text
cover_image    text   -- URL pública en Supabase Storage (o path legacy /xxx.webp)
cover_position text   -- object-position CSS para el encuadre del card, ej: "42% 30%". DEFAULT '50% 50%'
images         text[] -- todas las fotos de la propiedad (URLs de Supabase Storage)
unit_count     int    -- cantidad de UFs
max_guests     int
matterport_url text
sort_order     int
active         bool   -- visibilidad pública; false = guardada pero fuera del sitio
created_at / updated_at timestamptz
```

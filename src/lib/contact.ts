/**
 * Datos de contacto y destinos de conversión — fuente única.
 *
 * Antes el número de WhatsApp y el email estaban escritos a mano en ~25 lugares
 * (cuando cambió el teléfono hubo que tocar archivo por archivo). Cualquier
 * link de contacto nuevo sale de acá.
 */
export const CONTACT = {
  phoneDisplay: '+54 9 2944 486303',
  phoneE164: '+5492944486303',
  /** Número en el formato que espera wa.me (sin + ni espacios). */
  whatsapp: '5492944486303',
  email: 'grupopampanqn@gmail.com',
  instagramUrl: 'https://www.instagram.com/inmobiliaria.anelo',
  instagramHandle: '@inmobiliaria.anelo',
  address: 'Vaca Muerta 8305, Añelo, Neuquén',
  hours: ['Lunes a viernes: 9:00 – 18:00 hs', 'Sábados: 9:00 – 13:00 hs'],
} as const;

/** Link a WhatsApp con mensaje precargado opcional. */
export function waLink(text?: string): string {
  const base = `https://wa.me/${CONTACT.whatsapp}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** Link mailto con asunto y cuerpo opcionales. */
export function mailLink(subject?: string, body?: string): string {
  const q = new URLSearchParams();
  if (subject) q.set('subject', subject);
  if (body) q.set('body', body);
  const qs = q.toString().replace(/\+/g, '%20');
  return `mailto:${CONTACT.email}${qs ? `?${qs}` : ''}`;
}

/**
 * Destino de todos los CTA "Cotizar alojamiento". El formulario de /contacto/
 * lee `?interes=` para preseleccionar el tipo de consulta y `?propiedad=` para
 * precargar el mensaje.
 */
export function quoteUrl(propiedad?: string): string {
  const q = new URLSearchParams({ interes: 'alquiler-corporativo' });
  if (propiedad) q.set('propiedad', propiedad);
  return `/contacto/?${q.toString()}#cotizar`;
}
export const QUOTE_URL = quoteUrl();

/** Conversión de Google Ads que se dispara en cada contacto (WhatsApp o formulario). */
export const ADS_CONVERSION = 'AW-17170667639/kKlFCJvU_JccEPewzvs_';

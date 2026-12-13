/**
 * Opciones de alojamiento corporativo — fuente única.
 *
 * Sale de lo que la inmobiliaria ya ofrece por escrito en sus cotizaciones
 * (casas de La Forestada, complejos de 6 casas, edificios del centro y
 * unidades chicas). Sin precios: se cotizan por mail o WhatsApp.
 * Lo usan StayOptions (home y /corporativo/) y TeamPlanner.
 */

export const HOUSE_CAPACITY = 4;      // casa de 2 dormitorios, 2 singles por dormitorio
export const COMPLEX_HOUSES = 6;      // casas por complejo
export const COMPLEX_CAPACITY = HOUSE_CAPACITY * COMPLEX_HOUSES; // 24

/** Edificios del centro, de menor a mayor capacidad. */
export const BUILDINGS = [
  { name: 'Edificio Pampa I', capacity: 20 },
  { name: 'Edificio Pampa II', capacity: 65 },
  { name: 'Edificio Pampa III', capacity: 78 },
] as const;

export const TOURS = {
  forestada: 'https://my.matterport.com/show/?m=z9F3K5h3gok',
  pampa3: 'https://my.matterport.com/show/?m=HdzbizKQMrt',
} as const;

export interface StayOption {
  id: string;
  eyebrow: string;
  title: string;
  capacity: string;
  image: string;
  imageAlt: string;
  summary: string;
  features: { icon: string; label: string }[];
  tour?: string;
  quoteName: string;
}

export const STAY_OPTIONS: StayOption[] = [
  {
    id: 'casa-forestada',
    eyebrow: 'Loteo La Forestada · RP 17',
    title: 'Casa de 2 dormitorios',
    capacity: '4 personas por casa',
    image: '/complejo-victoria1.webp',
    imageAlt: 'Casas de un complejo en Loteo La Forestada, Añelo',
    summary: 'La opción más pedida. Casas completas, amobladas y equipadas, con todos los servicios incluidos.',
    features: [
      { icon: 'bed-double', label: '2 dormitorios con 2 camas single cada uno' },
      { icon: 'droplets',   label: '2 baños, living comedor y cocina equipada' },
      { icon: 'snowflake',  label: 'Aire frío/calor en dormitorios y calefactor en el living' },
      { icon: 'utensils',   label: 'Patio con parrilla' },
      { icon: 'tv',         label: 'Smart TV, DirecTV y wifi' },
      { icon: 'sparkles',   label: 'Sommier y colchones La Cardeuse' },
    ],
    tour: TOURS.forestada,
    quoteName: 'Casa de 2 dormitorios en La Forestada',
  },
  {
    id: 'complejo',
    eyebrow: 'Loteo La Forestada · RP 17',
    title: 'Complejo completo',
    capacity: '6 casas · hasta 24 personas',
    image: '/complejo-maria1.webp',
    imageAlt: 'Vista aérea de un complejo de casas en Añelo',
    summary: 'Para cuadrillas grandes: el complejo entero para tu empresa, o las casas que necesites.',
    features: [
      { icon: 'layers',   label: 'Se alquila por casa o el complejo entero' },
      { icon: 'users',    label: 'Combinables: 4 complejos alojan a 96 personas' },
      { icon: 'car',      label: 'Estacionamiento para camionetas' },
      { icon: 'wrench',   label: 'Mantenimiento incluido, con gente toda la semana' },
      { icon: 'zap',      label: 'Luz, gas, agua, wifi y DirecTV incluidos' },
      { icon: 'map-pin',  label: 'A 5 minutos del centro de Añelo' },
    ],
    tour: TOURS.forestada,
    quoteName: 'Complejo completo en La Forestada',
  },
  {
    id: 'edificios',
    eyebrow: 'Centro de Añelo',
    title: 'Edificios Pampa',
    capacity: 'De 20 a 78 personas',
    image: '/edificio-pampa3.webp',
    imageAlt: 'Edificio Pampa III, en el centro de Añelo',
    summary: 'Departamentos de 1 dormitorio y monoambientes, todos con camas single. Por piso o edificio completo.',
    features: [
      { icon: 'building-2', label: 'Pampa I (20), Pampa II (65) y Pampa III (78 personas)' },
      { icon: 'bed-single', label: 'Monoambientes y 1 dormitorio, camas single' },
      { icon: 'layers',     label: 'Por piso o el edificio completo' },
      { icon: 'utensils',   label: 'Patio y parrilla de uso común' },
      { icon: 'box',        label: 'Espacio de guardado para equipos' },
      { icon: 'map-pin',    label: 'A pasos de todo, sin traslados' },
    ],
    tour: TOURS.pampa3,
    quoteName: 'Edificio en el centro de Añelo',
  },
];

/** Opcionales y condiciones que se repiten en todas las cotizaciones. */
export const STAY_EXTRAS = [
  { icon: 'sparkles',      title: 'Limpieza y blancos', text: 'Opcional: limpieza una o dos veces por semana, con recambio semanal de ropa de cama y toallas.' },
  { icon: 'key-round',     title: 'Para 1 o 2 personas', text: 'También hay monoambientes y unidades de 1 dormitorio en La Forestada.' },
  { icon: 'calendar-days', title: 'Contrato flexible', text: 'Desde 1 mes. A nombre de la empresa, con ajuste trimestral por IPC.' },
  { icon: 'receipt',       title: 'Factura mensual', text: 'Pago por transferencia contra factura, del 1 al 10 de cada mes.' },
];

export interface PlanLine { qty: number; label: string; people: number }
export interface Plan { title: string; lines: PlanLine[]; capacity: number; note?: string }

/** Combinaciones sugeridas para N personas (misma lógica que el planificador del navegador). */
export function plansFor(n: number): Plan[] {
  const plans: Plan[] = [];
  if (n <= 0) return plans;

  // 1) Casas y complejos en La Forestada
  const houses = Math.ceil(n / HOUSE_CAPACITY);
  const complexes = Math.floor(houses / COMPLEX_HOUSES);
  const rest = houses - complexes * COMPLEX_HOUSES;
  const lines: PlanLine[] = [];
  if (complexes) lines.push({ qty: complexes, label: complexes === 1 ? 'complejo completo' : 'complejos completos', people: complexes * COMPLEX_CAPACITY });
  if (rest) lines.push({ qty: rest, label: rest === 1 ? 'casa de 2 dormitorios' : 'casas de 2 dormitorios', people: rest * HOUSE_CAPACITY });
  plans.push({
    title: 'Casas en La Forestada',
    lines,
    capacity: houses * HOUSE_CAPACITY,
    note: n <= 2 ? 'Para 1 o 2 personas también hay monoambientes y unidades de 1 dormitorio.' : undefined,
  });

  // 2) Edificio en el centro (el más chico que alcance, o Pampa III + casas)
  if (n > 4) {
    const fit = BUILDINGS.find((b) => b.capacity >= n);
    if (fit) {
      plans.push({ title: 'Edificio en el centro', lines: [{ qty: 1, label: fit.name, people: fit.capacity }], capacity: fit.capacity, note: 'Se puede alquilar por piso, según cuántas personas sean.' });
    } else {
      const big = BUILDINGS[BUILDINGS.length - 1];
      const extra = Math.ceil((n - big.capacity) / HOUSE_CAPACITY);
      plans.push({
        title: 'Centro + La Forestada',
        lines: [
          { qty: 1, label: big.name, people: big.capacity },
          { qty: extra, label: extra === 1 ? 'casa en La Forestada' : 'casas en La Forestada', people: extra * HOUSE_CAPACITY },
        ],
        capacity: big.capacity + extra * HOUSE_CAPACITY,
      });
    }
  }
  return plans;
}

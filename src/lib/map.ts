/**
 * Capa base de los mapas Leaflet (ficha de propiedad y buscador).
 *
 * Antes usábamos CARTO (`basemaps.cartocdn.com`), pero empezó a exigir API key:
 * los tiles responden 200 con la leyenda "API KEY REQUIRED" dibujada en la
 * imagen, así que el mapa "carga" pero no muestra nada. OpenStreetMap no pide
 * clave; sólo exige la atribución visible.
 *
 * Fuente única: los dos mapas reciben esto por `define:vars`.
 */
export const MAP_TILES = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  maxZoom: 19,
};

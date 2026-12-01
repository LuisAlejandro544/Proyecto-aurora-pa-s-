/**
 * Datos geográficos y geopolíticos de las 20 naciones soberanas de Latinoamérica,
 * junto con funciones puras de proyección cartográfica, detección de clics en polígonos
 * (point-in-polygon) y filtrado regional para el selector y el mapa interactivo.
 */

import type { CountryMetadata, LatamRegion, ProjectedCountry } from './types';

export const MAP_WIDTH = 920;
export const MAP_HEIGHT = 1040;

const LON_MIN = -118.5;
const LON_MAX = -33.5;
const LAT_MAX = 33.5;
const LAT_MIN = -56.5;

/**
 * Proyecta coordenadas geográficas [longitud, latitud] al plano cartesiano del mapa [x, y].
 */
export function projectLatLon(lon: number, lat: number): [number, number] {
  const x = 36 + ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * (MAP_WIDTH - 72);
  const y = 32 + ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * (MAP_HEIGHT - 64);
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}

/**
 * Calcula el centroide promedio de un polígono proyectado para ubicar etiquetas o marcadores.
 */
export function computeCentroid(points: Array<[number, number]>): [number, number] {
  if (points.length === 0) return [0, 0];
  let sx = 0;
  let sy = 0;
  for (const [x, y] of points) {
    sx += x;
    sy += y;
  }
  return [sx / points.length, sy / points.length];
}

/**
 * Algoritmo ray-casting para verificar si un punto (x, y) en coordenadas del mapa
 * cae dentro de un polígono dado.
 */
export function pointInPolygon(x: number, y: number, polygon: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Convierte mes y año de turno en etiqueta legible en español (ej. "Ene 2026").
 */
export function formatCampaignDate(month: number, year: number): string {
  const names = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const idx = Math.max(0, Math.min(11, month - 1));
  return `${names[idx]} ${year}`;
}

export const LATAM_COUNTRIES: CountryMetadata[] = [
  {
    id: 'MEX',
    name: 'México',
    capital: 'Ciudad de México',
    region: 'Norte y Centro',
    economy: 78,
    stability: 66,
    defense: 72,
    population_m: 129.8,
    difficulty: 'Fácil',
    traitTitle: 'Corredor Manufacturero',
    traitDesc: 'Base industrial amplia que acelera el crecimiento del tesoro desde el primer turno.',
    neighbors: ['GTM', 'CUB'],
    capitalCoord: [-99.13, 19.43],
    geoPolygon: [
      [-117.1, 32.5], [-114.8, 32.6], [-111.0, 31.3], [-108.2, 31.8], [-106.5, 31.7],
      [-103.5, 29.0], [-100.2, 27.6], [-97.1, 25.9], [-97.8, 22.2], [-96.1, 19.2],
      [-93.2, 18.4], [-90.5, 19.8], [-90.4, 21.2], [-86.8, 21.3], [-87.4, 18.5],
      [-89.1, 17.8], [-91.0, 17.8], [-90.5, 16.2], [-92.2, 14.5], [-95.2, 16.2],
      [-99.9, 16.8], [-104.3, 19.1], [-105.7, 21.5], [-107.6, 24.5], [-110.9, 27.9],
      [-113.2, 30.2], [-114.7, 31.6], [-113.8, 28.4], [-111.6, 24.7], [-109.9, 22.9],
      [-112.1, 24.8], [-114.2, 27.7], [-116.1, 30.3],
    ],
    flag: { layout: 'vertical', colors: ['#15803d', '#f8fafc', '#dc2626'], accent: '#b45309' },
  },
  {
    id: 'GTM',
    name: 'Guatemala',
    capital: 'Ciudad de Guatemala',
    region: 'Norte y Centro',
    economy: 46,
    stability: 58,
    defense: 42,
    population_m: 18.1,
    difficulty: 'Media',
    traitTitle: 'Nudo del Istmo',
    traitDesc: 'Posición bisagra entre México y Centroamérica con ventaja comercial vecinal.',
    neighbors: ['MEX', 'SLV', 'HND'],
    capitalCoord: [-90.51, 14.63],
    geoPolygon: [
      [-92.2, 14.5], [-90.5, 16.2], [-91.0, 17.8], [-89.1, 17.8],
      [-88.6, 15.8], [-88.2, 15.6], [-89.3, 14.4], [-90.1, 13.8],
    ],
    flag: { layout: 'vertical', colors: ['#38bdf8', '#f8fafc', '#38bdf8'], accent: '#eab308' },
  },
  {
    id: 'SLV',
    name: 'El Salvador',
    capital: 'San Salvador',
    region: 'Norte y Centro',
    economy: 44,
    stability: 64,
    defense: 45,
    population_m: 6.4,
    difficulty: 'Alta',
    traitTitle: 'Pulso del Pacífico',
    traitDesc: 'Territorio compacto y ágil con alto retorno por inversión en infraestructura.',
    neighbors: ['GTM', 'HND'],
    capitalCoord: [-89.22, 13.69],
    geoPolygon: [
      [-90.1, 13.8], [-89.3, 14.4], [-88.2, 13.9], [-87.7, 13.2], [-89.0, 13.4],
    ],
    flag: { layout: 'horizontal', colors: ['#1d4ed8', '#f8fafc', '#1d4ed8'], accent: '#eab308' },
  },
  {
    id: 'HND',
    name: 'Honduras',
    capital: 'Tegucigalpa',
    region: 'Norte y Centro',
    economy: 43,
    stability: 54,
    defense: 44,
    population_m: 10.6,
    difficulty: 'Alta',
    traitTitle: 'Puerta Caribeña',
    traitDesc: 'Conecta rutas del Caribe occidental con el corazón centroamericano.',
    neighbors: ['GTM', 'SLV', 'NIC'],
    capitalCoord: [-87.21, 14.07],
    geoPolygon: [
      [-89.3, 14.4], [-88.2, 15.6], [-86.0, 15.9], [-83.2, 15.0],
      [-84.5, 14.6], [-86.5, 13.6], [-87.7, 13.2], [-88.2, 13.9],
    ],
    flag: { layout: 'horizontal', colors: ['#0284c7', '#f8fafc', '#0284c7'], accent: '#0284c7' },
  },
  {
    id: 'NIC',
    name: 'Nicaragua',
    capital: 'Managua',
    region: 'Norte y Centro',
    economy: 41,
    stability: 55,
    defense: 48,
    population_m: 7.0,
    difficulty: 'Alta',
    traitTitle: 'Corredor Lacustre',
    traitDesc: 'Control estratégico sobre lagos interoceánicos y paso central.',
    neighbors: ['HND', 'CRI'],
    capitalCoord: [-86.25, 12.13],
    geoPolygon: [
      [-87.7, 13.2], [-86.5, 13.6], [-84.5, 14.6], [-83.2, 15.0],
      [-83.5, 11.9], [-83.7, 10.9], [-85.7, 11.2], [-87.0, 12.4],
    ],
    flag: { layout: 'horizontal', colors: ['#1d4ed8', '#f8fafc', '#1d4ed8'], accent: '#eab308' },
  },
  {
    id: 'CRI',
    name: 'Costa Rica',
    capital: 'San José',
    region: 'Norte y Centro',
    economy: 58,
    stability: 82,
    defense: 32,
    population_m: 5.2,
    difficulty: 'Media',
    traitTitle: 'Diplomacia Verde',
    traitDesc: 'Estabilidad institucional superior que reduce el costo de acuerdos regionales.',
    neighbors: ['NIC', 'PAN'],
    capitalCoord: [-84.09, 9.93],
    geoPolygon: [
      [-85.7, 11.2], [-83.7, 10.9], [-82.6, 9.6], [-82.9, 8.2],
      [-83.7, 8.6], [-85.0, 9.6], [-85.8, 10.3],
    ],
    flag: { layout: 'horizontal', colors: ['#1e3a8a', '#f8fafc', '#dc2626', '#f8fafc', '#1e3a8a'] },
  },
  {
    id: 'PAN',
    name: 'Panamá',
    capital: 'Ciudad de Panamá',
    region: 'Norte y Centro',
    economy: 68,
    stability: 72,
    defense: 40,
    population_m: 4.5,
    difficulty: 'Media',
    traitTitle: 'Canal Interoceánico',
    traitDesc: 'Peajes marítimos constantes que multiplican la liquidez comercial.',
    neighbors: ['CRI', 'COL'],
    capitalCoord: [-79.52, 8.98],
    geoPolygon: [
      [-82.9, 8.2], [-82.6, 9.6], [-79.9, 9.5], [-77.3, 8.6],
      [-77.9, 7.3], [-79.8, 8.7], [-81.0, 7.6], [-82.3, 8.2],
    ],
    flag: { layout: 'horizontal', colors: ['#f8fafc', '#1d4ed8', '#dc2626'] },
  },
  {
    id: 'CUB',
    name: 'Cuba',
    capital: 'La Habana',
    region: 'Caribe',
    economy: 50,
    stability: 64,
    defense: 66,
    population_m: 11.0,
    difficulty: 'Media',
    traitTitle: 'Llave del Golfo',
    traitDesc: 'Defensa insular consolidada y proyección marítima sobre el Caribe.',
    neighbors: ['MEX', 'HTI'],
    capitalCoord: [-82.36, 23.11],
    geoPolygon: [
      [-84.9, 21.8], [-82.4, 23.1], [-79.5, 22.8], [-76.2, 21.2],
      [-74.1, 20.2], [-75.5, 19.9], [-78.8, 20.8], [-81.2, 22.0], [-83.5, 22.1],
    ],
    flag: { layout: 'cuba', colors: ['#1d4ed8', '#f8fafc', '#dc2626'] },
  },
  {
    id: 'HTI',
    name: 'Haití',
    capital: 'Puerto Príncipe',
    region: 'Caribe',
    economy: 34,
    stability: 42,
    defense: 36,
    population_m: 11.7,
    difficulty: 'Alta',
    traitTitle: 'Resiliencia Antillana',
    traitDesc: 'Desafío exigente en el Caribe: estabilizar el frente interno abre el arco insular.',
    neighbors: ['CUB', 'DOM'],
    capitalCoord: [-72.34, 18.54],
    geoPolygon: [
      [-74.4, 18.5], [-72.9, 19.9], [-71.7, 19.7], [-71.8, 18.0], [-73.3, 18.2],
    ],
    flag: { layout: 'horizontal', colors: ['#1e3a8a', '#dc2626'], accent: '#f8fafc' },
  },
  {
    id: 'DOM',
    name: 'Rep. Dominicana',
    capital: 'Santo Domingo',
    region: 'Caribe',
    economy: 60,
    stability: 70,
    defense: 48,
    population_m: 11.3,
    difficulty: 'Media',
    traitTitle: 'Eje Turístico Caribeño',
    traitDesc: 'Economía de servicios en expansión ideal para acuerdos comerciales.',
    neighbors: ['HTI', 'VEN'],
    capitalCoord: [-69.93, 18.48],
    geoPolygon: [
      [-71.7, 19.7], [-69.1, 19.2], [-68.3, 18.6], [-69.9, 18.4], [-71.3, 17.6], [-71.8, 18.0],
    ],
    flag: { layout: 'horizontal', colors: ['#1d4ed8', '#f8fafc', '#dc2626'] },
  },
  {
    id: 'COL',
    name: 'Colombia',
    capital: 'Bogotá',
    region: 'Andina',
    economy: 70,
    stability: 64,
    defense: 70,
    population_m: 52.2,
    difficulty: 'Fácil',
    traitTitle: 'Puente Bioceánico',
    traitDesc: 'Acceso simultáneo al Pacífico y Caribe con cinco fronteras estratégicas.',
    neighbors: ['PAN', 'VEN', 'ECU', 'PER', 'BRA'],
    capitalCoord: [-74.07, 4.71],
    geoPolygon: [
      [-77.3, 8.6], [-75.5, 10.5], [-71.8, 12.4], [-71.4, 11.2], [-73.0, 9.2],
      [-70.1, 7.0], [-67.5, 6.2], [-66.9, 1.8], [-69.8, 1.2], [-70.0, -4.2],
      [-72.8, -1.6], [-75.6, 0.2], [-78.8, 1.5], [-77.9, 4.2], [-77.9, 7.3],
    ],
    flag: { layout: 'horizontal', colors: ['#eab308', '#1d4ed8', '#dc2626'] },
  },
  {
    id: 'VEN',
    name: 'Venezuela',
    capital: 'Caracas',
    region: 'Andina',
    economy: 58,
    stability: 52,
    defense: 68,
    population_m: 28.8,
    difficulty: 'Media',
    traitTitle: 'Cuenca Petrolera',
    traitDesc: 'Alto potencial energético e industrial si se estabiliza el frente interno.',
    neighbors: ['COL', 'BRA', 'DOM'],
    capitalCoord: [-66.90, 10.48],
    geoPolygon: [
      [-71.8, 12.4], [-68.0, 10.6], [-62.0, 10.7], [-60.0, 8.5], [-61.4, 5.9],
      [-64.5, 4.0], [-66.9, 1.8], [-67.5, 6.2], [-70.1, 7.0], [-73.0, 9.2], [-71.4, 11.2],
    ],
    flag: { layout: 'horizontal', colors: ['#eab308', '#1d4ed8', '#dc2626'], accent: '#f8fafc' },
  },
  {
    id: 'ECU',
    name: 'Ecuador',
    capital: 'Quito',
    region: 'Andina',
    economy: 55,
    stability: 58,
    defense: 50,
    population_m: 18.2,
    difficulty: 'Media',
    traitTitle: 'Mitad del Mundo',
    traitDesc: 'Economía dolarizada y salida directa al Pacífico andino.',
    neighbors: ['COL', 'PER'],
    capitalCoord: [-78.47, -0.18],
    geoPolygon: [
      [-78.8, 1.5], [-75.8, 0.2], [-75.2, -1.5], [-78.5, -4.8], [-80.4, -3.4], [-81.0, -2.2], [-80.1, 0.6],
    ],
    flag: { layout: 'horizontal', colors: ['#eab308', '#1d4ed8', '#dc2626'] },
  },
  {
    id: 'PER',
    name: 'Perú',
    capital: 'Lima',
    region: 'Andina',
    economy: 67,
    stability: 61,
    defense: 64,
    population_m: 34.3,
    difficulty: 'Fácil',
    traitTitle: 'Eje Minero Andino',
    traitDesc: 'Reservas minerales de clase mundial y fuerte presencia en el Pacífico sur.',
    neighbors: ['ECU', 'COL', 'BRA', 'BOL', 'CHL'],
    capitalCoord: [-77.04, -12.05],
    geoPolygon: [
      [-80.4, -3.4], [-78.5, -4.8], [-75.2, -1.5], [-73.5, -0.5], [-70.0, -4.2],
      [-70.5, -7.2], [-69.6, -11.0], [-69.0, -14.5], [-69.6, -17.5], [-70.4, -18.3],
      [-74.5, -15.5], [-77.5, -12.0], [-79.5, -7.8], [-81.3, -4.6],
    ],
    flag: { layout: 'vertical', colors: ['#dc2626', '#f8fafc', '#dc2626'] },
  },
  {
    id: 'BOL',
    name: 'Bolivia',
    capital: 'La Paz',
    region: 'Andina',
    economy: 52,
    stability: 57,
    defense: 50,
    population_m: 12.4,
    difficulty: 'Media',
    traitTitle: 'Triángulo del Litio',
    traitDesc: 'Corazón geográfico de Sudamérica rodeado por cinco socios clave.',
    neighbors: ['PER', 'BRA', 'PRY', 'ARG', 'CHL'],
    capitalCoord: [-68.12, -16.50],
    geoPolygon: [
      [-69.6, -11.0], [-65.3, -10.3], [-60.3, -14.0], [-57.8, -17.8],
      [-58.1, -20.1], [-62.6, -22.2], [-64.4, -22.8], [-67.2, -22.9],
      [-69.5, -17.6], [-69.0, -14.5],
    ],
    flag: { layout: 'horizontal', colors: ['#dc2626', '#eab308', '#15803d'] },
  },
  {
    id: 'BRA',
    name: 'Brasil',
    capital: 'Brasilia',
    region: 'Cono Sur',
    economy: 86,
    stability: 68,
    defense: 84,
    population_m: 216.4,
    difficulty: 'Fácil',
    traitTitle: 'Potencia Continental',
    traitDesc: 'Mayor economía y masa territorial de Sudamérica; colinda con casi toda la región.',
    neighbors: ['VEN', 'COL', 'PER', 'BOL', 'PRY', 'ARG', 'URY'],
    capitalCoord: [-47.88, -15.79],
    geoPolygon: [
      [-66.9, 1.8], [-64.5, 4.0], [-61.4, 5.9], [-59.8, 1.5], [-56.0, 2.2],
      [-51.6, 4.2], [-49.8, 0.2], [-44.2, -2.5], [-38.5, -3.7], [-34.8, -7.2],
      [-37.5, -11.5], [-39.0, -15.0], [-41.0, -21.5], [-46.5, -24.0], [-48.5, -27.5],
      [-51.0, -31.5], [-53.4, -33.7], [-55.8, -30.9], [-57.6, -30.2], [-54.0, -26.5],
      [-54.6, -25.5], [-55.5, -22.5], [-57.8, -20.1], [-57.8, -17.8], [-60.3, -14.0],
      [-65.3, -10.3], [-69.6, -11.0], [-70.5, -7.2], [-70.0, -4.2], [-69.8, 1.2],
    ],
    flag: { layout: 'brazil', colors: ['#15803d', '#eab308', '#1e3a8a'] },
  },
  {
    id: 'PRY',
    name: 'Paraguay',
    capital: 'Asunción',
    region: 'Cono Sur',
    economy: 50,
    stability: 65,
    defense: 46,
    population_m: 6.9,
    difficulty: 'Media',
    traitTitle: 'Energía Hidroeléctrica',
    traitDesc: 'Excedente energético regional que impulsa acuerdos con el Cono Sur.',
    neighbors: ['BOL', 'BRA', 'ARG'],
    capitalCoord: [-57.58, -25.26],
    geoPolygon: [
      [-62.6, -22.2], [-58.1, -20.1], [-57.8, -22.0], [-55.5, -22.5],
      [-54.6, -25.5], [-55.8, -27.3], [-58.6, -27.2], [-60.8, -24.1],
    ],
    flag: { layout: 'horizontal', colors: ['#dc2626', '#f8fafc', '#1d4ed8'], accent: '#eab308' },
  },
  {
    id: 'URY',
    name: 'Uruguay',
    capital: 'Montevideo',
    region: 'Cono Sur',
    economy: 62,
    stability: 84,
    defense: 44,
    population_m: 3.4,
    difficulty: 'Media',
    traitTitle: 'Estabilidad del Plata',
    traitDesc: 'Instituciones sólidas que amortiguan crisis cambiarias y elevan el prestigio.',
    neighbors: ['BRA', 'ARG'],
    capitalCoord: [-56.16, -34.90],
    geoPolygon: [
      [-57.6, -30.2], [-55.8, -30.9], [-53.4, -33.7], [-54.9, -34.9], [-58.4, -34.0], [-58.1, -31.8],
    ],
    flag: { layout: 'horizontal', colors: ['#f8fafc', '#1d4ed8', '#f8fafc', '#1d4ed8'], accent: '#eab308' },
  },
  {
    id: 'CHL',
    name: 'Chile',
    capital: 'Santiago',
    region: 'Cono Sur',
    economy: 74,
    stability: 73,
    defense: 66,
    population_m: 19.6,
    difficulty: 'Fácil',
    traitTitle: 'Cobre y Litio Austral',
    traitDesc: 'Fuerte ingreso minero y defensa andina natural a lo largo del Pacífico.',
    neighbors: ['PER', 'BOL', 'ARG'],
    capitalCoord: [-70.66, -33.45],
    geoPolygon: [
      [-70.4, -18.3], [-69.6, -17.5], [-68.5, -21.0], [-67.2, -22.9], [-68.5, -27.5],
      [-70.3, -32.8], [-71.3, -37.2], [-72.2, -41.5], [-73.0, -47.0], [-73.5, -52.5],
      [-70.5, -54.0], [-74.5, -52.0], [-74.2, -46.0], [-73.5, -40.5], [-72.5, -35.5],
      [-71.6, -30.0], [-70.5, -24.0],
    ],
    flag: { layout: 'chile', colors: ['#1d4ed8', '#f8fafc', '#dc2626'] },
  },
  {
    id: 'ARG',
    name: 'Argentina',
    capital: 'Buenos Aires',
    region: 'Cono Sur',
    economy: 72,
    stability: 59,
    defense: 70,
    population_m: 46.7,
    difficulty: 'Fácil',
    traitTitle: 'Granero del Sur',
    traitDesc: 'Extenso territorio agroindustrial y cinco fronteras clave en Sudamérica.',
    neighbors: ['BOL', 'PRY', 'BRA', 'URY', 'CHL'],
    capitalCoord: [-58.38, -34.60],
    geoPolygon: [
      [-67.2, -22.9], [-64.4, -22.8], [-62.6, -22.2], [-60.8, -24.1], [-58.6, -27.2],
      [-55.8, -27.3], [-54.0, -26.5], [-57.6, -30.2], [-58.1, -31.8], [-58.4, -34.0],
      [-57.0, -36.5], [-62.0, -39.0], [-65.0, -42.5], [-67.5, -46.0], [-68.5, -51.5],
      [-68.6, -54.8], [-70.5, -54.0], [-73.5, -52.5], [-73.0, -47.0], [-72.2, -41.5],
      [-71.3, -37.2], [-70.3, -32.8], [-68.5, -27.5],
    ],
    flag: { layout: 'horizontal', colors: ['#38bdf8', '#f8fafc', '#38bdf8'], accent: '#eab308' },
  },
];

export const PROJECTED_COUNTRIES: ProjectedCountry[] = LATAM_COUNTRIES.map((country) => {
  const points = country.geoPolygon.map(([lon, lat]) => projectLatLon(lon, lat));
  const extraPoints = (country.extraPolygons ?? []).map((poly) =>
    poly.map(([lon, lat]) => projectLatLon(lon, lat)),
  );
  return {
    ...country,
    points,
    extraPoints,
    centroid: computeCentroid(points),
    capitalPoint: projectLatLon(country.capitalCoord[0], country.capitalCoord[1]),
  };
});

/**
 * Filtra los países según la región seleccionada y un texto de búsqueda opcional.
 */
export function filterCountries(
  countries: ProjectedCountry[],
  region: LatamRegion,
  search: string,
): ProjectedCountry[] {
  const q = search.trim().toLowerCase();
  return countries.filter((c) => {
    const regionMatch = region === 'Todas' || c.region === region;
    const textMatch =
      q.length === 0 ||
      c.name.toLowerCase().includes(q) ||
      c.capital.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q);
    return regionMatch && textMatch;
  });
}

/**
 * Determina qué país se encuentra bajo las coordenadas [x, y] dentro del mapa proyectado.
 */
export function hitTestCountry(
  x: number,
  y: number,
  countries: ProjectedCountry[] = PROJECTED_COUNTRIES,
): ProjectedCountry | null {
  // Revisar primero países más pequeños/insulares para facilitar selección precisa en Centroamérica/Caribe
  const priorityOrder = ['SLV', 'HTI', 'DOM', 'CRI', 'PAN', 'GTM', 'HND', 'NIC', 'URY', 'ECU', 'CUB', 'PRY'];
  const sorted = [...countries].sort((a, b) => {
    const ia = priorityOrder.indexOf(a.id);
    const ib = priorityOrder.indexOf(b.id);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return 0;
  });

  for (const country of sorted) {
    if (pointInPolygon(x, y, country.points)) {
      return country;
    }
    for (const extra of country.extraPoints) {
      if (pointInPolygon(x, y, extra)) {
        return country;
      }
    }
  }
  return null;
}

/**
 * Genera el payload compacto inicial que consume el constructor de Rust WASM.
 */
export function serializeCountriesForWasm(): string {
  return JSON.stringify(
    LATAM_COUNTRIES.map((c) => ({
      id: c.id,
      name: c.name,
      capital: c.capital,
      region: c.region,
      economy: c.economy,
      stability: c.stability,
      defense: c.defense,
      population_m: c.population_m,
      neighbors: c.neighbors,
    })),
  );
}

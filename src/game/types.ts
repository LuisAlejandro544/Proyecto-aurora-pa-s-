/**
 * Definición de tipos compartidos entre la interfaz React, los datos geográficos
 * de Latinoamérica y el motor compilado en Rust WebAssembly + Lua.
 */

export type ScreenMode = 'boot' | 'title' | 'country_select' | 'playing';

export type DiplomaticStatus = 'owned' | 'ally' | 'neutral' | 'rival';

export type LatamRegion = 'Todas' | 'Norte y Centro' | 'Caribe' | 'Andina' | 'Cono Sur';

export type CountryActionId =
  | 'invest_economy'
  | 'civic_program'
  | 'reinforce_defense'
  | 'trade_pact'
  | 'diplomatic_pressure'
  | 'form_alliance'
  | 'integrate_nation';

export interface FlagPattern {
  layout: 'horizontal' | 'vertical' | 'cuba' | 'chile' | 'brazil';
  colors: string[];
  accent?: string;
}

export interface CountryMetadata {
  id: string;
  name: string;
  capital: string;
  region: Exclude<LatamRegion, 'Todas'>;
  economy: number;
  stability: number;
  defense: number;
  population_m: number;
  difficulty: 'Fácil' | 'Media' | 'Alta';
  traitTitle: string;
  traitDesc: string;
  neighbors: string[];
  /** Coordenadas [lon, lat] del polígono principal en formato geográfico */
  geoPolygon: Array<[number, number]>;
  /** Polígonos secundarios opcionales (islas o Tierra del Fuego) */
  extraPolygons?: Array<Array<[number, number]>>;
  /** Coordenadas [lon, lat] de la capital */
  capitalCoord: [number, number];
  flag: FlagPattern;
}

export interface ProjectedCountry extends CountryMetadata {
  points: Array<[number, number]>;
  extraPoints: Array<Array<[number, number]>>;
  centroid: [number, number];
  capitalPoint: [number, number];
}

export interface CountryState {
  id: string;
  name: string;
  capital: string;
  region: string;
  economy: number;
  stability: number;
  defense: number;
  relation: number;
  population_m: number;
  status: DiplomaticStatus;
  neighbors: string[];
}

export interface EventChoice {
  label: string;
  summary: string;
}

export interface ActiveEvent {
  code: number;
  title: string;
  description: string;
  choices: EventChoice[];
}

export interface GameSnapshot {
  player_id: string;
  turn: number;
  year: number;
  month: number;
  treasury: number;
  last_income: number;
  influence: number;
  global_stability: number;
  total_defense: number;
  owned_count: number;
  ally_count: number;
  victory_target: number;
  insolvency_turns: number;
  outcome: 'playing' | 'victory' | 'defeat';
  outcome_reason: string;
  active_event: ActiveEvent | null;
  logs: string[];
  countries: CountryState[];
  engine_version: string;
}

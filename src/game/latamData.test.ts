/**
 * Pruebas unitarias deterministas de lógica pura de mapa, proyecciones,
 * detección de polígonos y ejecución directa del binario Rust WebAssembly + Lua VM.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  LATAM_COUNTRIES,
  PROJECTED_COUNTRIES,
  filterCountries,
  formatCampaignDate,
  hitTestCountry,
  pointInPolygon,
  projectLatLon,
  serializeCountriesForWasm,
} from './latamData';
import initWasm, { LatamEngine } from '../wasm/latam_engine.js';

test('contiene exactamente 20 naciones soberanas de Latinoamérica', () => {
  assert.equal(LATAM_COUNTRIES.length, 20);
  const ids = new Set(LATAM_COUNTRIES.map((c) => c.id));
  assert.equal(ids.size, 20);
  assert.ok(ids.has('MEX'));
  assert.ok(ids.has('COL'));
  assert.ok(ids.has('BRA'));
  assert.ok(ids.has('ARG'));
  assert.ok(ids.has('CUB'));
});

test('proyección y hit-testing detectan la capital dentro del polígono nacional', () => {
  const col = PROJECTED_COUNTRIES.find((c) => c.id === 'COL');
  assert.ok(col);
  assert.equal(pointInPolygon(col.capitalPoint[0], col.capitalPoint[1], col.points), true);
  const hit = hitTestCountry(col.capitalPoint[0], col.capitalPoint[1]);
  assert.equal(hit?.id, 'COL');
});

test('filtrado regional y formato de fecha de campaña funcionan correctamente', () => {
  const andina = filterCountries(PROJECTED_COUNTRIES, 'Andina', '');
  assert.equal(andina.length, 5);
  const search = filterCountries(PROJECTED_COUNTRIES, 'Todas', 'montevideo');
  assert.equal(search.length, 1);
  assert.equal(search[0].id, 'URY');

  assert.equal(formatCampaignDate(1, 2026), 'Ene 2026');
  assert.equal(formatCampaignDate(10, 2027), 'Oct 2027');
  const [px, py] = projectLatLon(-74.07, 4.71);
  assert.ok(px > 0 && py > 0);
});

test('motor Rust WebAssembly + Piccolo Lua VM ejecuta campaña, acciones y eventos', async () => {
  const wasmPath = path.resolve(process.cwd(), 'src/wasm/latam_engine_bg.wasm');
  const wasmBytes = fs.readFileSync(wasmPath);
  await initWasm(wasmBytes);

  const luaPath = path.resolve(process.cwd(), 'src/lua/campaign_rules.lua');
  const luaScript = fs.readFileSync(luaPath, 'utf-8');

  const engine = new LatamEngine('COL', serializeCountriesForWasm(), luaScript);
  try {
    const initial = JSON.parse(engine.get_state_json());
    assert.equal(initial.player_id, 'COL');
    assert.equal(initial.turn, 1);
    assert.equal(initial.owned_count, 1);
    assert.ok(initial.treasury > 300);

    // Evaluar expresión directa en la VM Lua dentro de WebAssembly
    const luaEval = engine.eval_lua('calc_turn_income(70, 70, 2, 1, 1.0)');
    assert.ok(Number(luaEval) > 50);

    // Invertir en economía propia
    const afterInvest = JSON.parse(engine.perform_action('COL', 'invest_economy'));
    assert.ok(afterInvest.treasury < initial.treasury);
    const colState = afterInvest.countries.find((c: { id: string }) => c.id === 'COL');
    assert.equal(colState.economy, 78);

    // Avanzar turnos hasta disparar el evento Lua en el turno 3
    engine.advance_turn();
    const turn3 = JSON.parse(engine.advance_turn());
    assert.equal(turn3.turn, 3);
    assert.ok(turn3.active_event !== null);

    // Resolver evento
    const resolved = JSON.parse(engine.resolve_event(0));
    assert.equal(resolved.active_event, null);
  } finally {
    engine.free();
  }
});

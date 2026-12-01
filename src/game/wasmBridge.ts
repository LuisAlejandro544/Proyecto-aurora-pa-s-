/**
 * Puente asíncrono entre React y el módulo binario Rust WebAssembly (`latam_engine_bg.wasm`),
 * encargado de instanciar la máquina virtual Lua (`piccolo`) y sincronizar el estado de la partida.
 */

import initWasm, { LatamEngine } from '../wasm/latam_engine.js';
import defaultLuaRules from '../lua/campaign_rules.lua?raw';
import { serializeCountriesForWasm } from './latamData';
import type { CountryActionId, GameSnapshot } from './types';

let wasmReadyPromise: Promise<void> | null = null;

/**
 * Inicializa el módulo WebAssembly una sola vez en todo el ciclo de vida del navegador.
 */
export async function ensureWasmInitialized(): Promise<void> {
  if (!wasmReadyPromise) {
    wasmReadyPromise = initWasm().then(() => undefined);
  }
  return wasmReadyPromise;
}

export function getDefaultLuaRules(): string {
  return defaultLuaRules;
}

export class CampaignRuntime {
  private engine: LatamEngine;

  private constructor(engine: LatamEngine) {
    this.engine = engine;
  }

  public static async create(
    playerCountryId: string,
    customLuaScript?: string,
  ): Promise<CampaignRuntime> {
    await ensureWasmInitialized();
    const countriesJson = serializeCountriesForWasm();
    const script = customLuaScript ?? defaultLuaRules;
    const engine = new LatamEngine(playerCountryId, countriesJson, script);
    return new CampaignRuntime(engine);
  }

  public getSnapshot(): GameSnapshot {
    return JSON.parse(this.engine.get_state_json()) as GameSnapshot;
  }

  public getLuaScript(): string {
    return this.engine.get_lua_script();
  }

  public loadLuaRules(script: string): GameSnapshot {
    const json = this.engine.load_lua_rules(script);
    return JSON.parse(json) as GameSnapshot;
  }

  public evalLuaExpression(expr: string): string {
    return this.engine.eval_lua(expr);
  }

  public performAction(targetId: string, actionId: CountryActionId): GameSnapshot {
    const json = this.engine.perform_action(targetId, actionId);
    return JSON.parse(json) as GameSnapshot;
  }

  public advanceTurn(): GameSnapshot {
    const json = this.engine.advance_turn();
    return JSON.parse(json) as GameSnapshot;
  }

  public resolveEvent(choiceIndex: number): GameSnapshot {
    const json = this.engine.resolve_event(choiceIndex);
    return JSON.parse(json) as GameSnapshot;
  }

  public dispose(): void {
    this.engine.free();
  }
}

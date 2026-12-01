/* tslint:disable */
/* eslint-disable */

export class LatamEngine {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Avanza un turno de campaña ejecutando ingresos, ajustes de vecinos y eventos Lua.
     */
    advance_turn(): string;
    /**
     * Evalúa una expresión directa en la consola Lua embebida.
     */
    eval_lua(expr: string): string;
    /**
     * Devuelve la cadena identificadora del motor compilado.
     */
    get_engine_info(): string;
    /**
     * Devuelve el script Lua activo actualmente en la VM.
     */
    get_lua_script(): string;
    /**
     * Devuelve el estado completo de la partida serializado en JSON.
     */
    get_state_json(): string;
    /**
     * Recarga el script Lua en caliente dentro de la VM WebAssembly.
     */
    load_lua_rules(script: string): string;
    /**
     * Inicializa el motor Rust+WASM con la lista de 20 países de Latinoamérica y el script Lua de reglas.
     */
    constructor(player_id: string, countries_json: string, lua_script: string);
    /**
     * Ejecuta una acción interna o diplomática sobre un país objetivo usando fórmulas de Lua.
     */
    perform_action(target_id: string, action_id: string): string;
    /**
     * Resuelve el evento regional pendiente según la opción elegida por el jugador.
     */
    resolve_event(choice_index: number): string;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_latamengine_free: (a: number, b: number) => void;
    readonly latamengine_advance_turn: (a: number) => [number, number, number, number];
    readonly latamengine_eval_lua: (a: number, b: number, c: number) => [number, number, number, number];
    readonly latamengine_get_engine_info: (a: number) => [number, number];
    readonly latamengine_get_lua_script: (a: number) => [number, number];
    readonly latamengine_get_state_json: (a: number) => [number, number];
    readonly latamengine_load_lua_rules: (a: number, b: number, c: number) => [number, number, number, number];
    readonly latamengine_new: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly latamengine_perform_action: (a: number, b: number, c: number, d: number, e: number) => [number, number, number, number];
    readonly latamengine_resolve_event: (a: number, b: number) => [number, number, number, number];
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;

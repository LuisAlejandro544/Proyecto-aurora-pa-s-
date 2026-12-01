/*!
 * Núcleo principal del motor geopolítico en Rust compilado a WebAssembly (`wasm32-unknown-unknown`).
 *
 * Propósito del archivo:
 * - Mantener el estado autoritativo de la partida: tesoro, influencia, turno, países de Latinoamérica,
 *   relaciones diplomáticas, eventos activos y condiciones de victoria/derrota.
 * - Delegar las fórmulas económicas, diplomáticas y disparadores de eventos al intérprete Lua (`lua_vm.rs`).
 * - Exportar una API segura mediante `wasm-bindgen` consumida directamente por la interfaz React.
 */

mod lua_vm;

use lua_vm::LuaRulesVm;
use serde::{Deserialize, Serialize};
use wasm_bindgen::prelude::*;

/// Estado diplomático de un país frente al jugador.
/// 0 = Propio (Federación del jugador), 1 = Aliado, 2 = Neutral, 3 = Rival.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum DiplomaticStatus {
    Owned,
    Ally,
    Neutral,
    Rival,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CountryInit {
    pub id: String,
    pub name: String,
    pub capital: String,
    pub region: String,
    pub economy: i32,
    pub stability: i32,
    pub defense: i32,
    pub population_m: f64,
    pub neighbors: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CountryState {
    pub id: String,
    pub name: String,
    pub capital: String,
    pub region: String,
    pub economy: i32,
    pub stability: i32,
    pub defense: i32,
    pub relation: i32,
    pub population_m: f64,
    pub status: DiplomaticStatus,
    pub neighbors: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EventChoice {
    pub label: String,
    pub summary: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ActiveEvent {
    pub code: i32,
    pub title: String,
    pub description: String,
    pub choices: Vec<EventChoice>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GameSnapshot {
    pub player_id: String,
    pub turn: i32,
    pub year: i32,
    pub month: i32,
    pub treasury: i32,
    pub last_income: i32,
    pub influence: i32,
    pub global_stability: i32,
    pub total_defense: i32,
    pub owned_count: i32,
    pub ally_count: i32,
    pub victory_target: i32,
    pub insolvency_turns: i32,
    pub outcome: String, // "playing" | "victory" | "defeat"
    pub outcome_reason: String,
    pub active_event: Option<ActiveEvent>,
    pub logs: Vec<String>,
    pub countries: Vec<CountryState>,
    pub engine_version: String,
}

#[wasm_bindgen]
pub struct LatamEngine {
    player_id: String,
    turn: i32,
    treasury: i32,
    last_income: i32,
    influence: i32,
    insolvency_turns: i32,
    victory_target: i32,
    outcome: String,
    outcome_reason: String,
    active_event: Option<ActiveEvent>,
    logs: Vec<String>,
    countries: Vec<CountryState>,
    lua_vm: LuaRulesVm,
}

#[wasm_bindgen]
impl LatamEngine {
    /// Inicializa el motor Rust+WASM con la lista de 20 países de Latinoamérica y el script Lua de reglas.
    #[wasm_bindgen(constructor)]
    pub fn new(
        player_id: &str,
        countries_json: &str,
        lua_script: &str,
    ) -> Result<LatamEngine, JsValue> {
        let init_list: Vec<CountryInit> = serde_json::from_str(countries_json)
            .map_err(|e| JsValue::from_str(&format!("JSON de países inválido: {e}")))?;

        let mut lua_vm = LuaRulesVm::new(lua_script)
            .map_err(|e| JsValue::from_str(&e))?;

        let mut player_found = false;
        let mut player_econ = 50;
        let mut countries: Vec<CountryState> = Vec::with_capacity(init_list.len());

        // Determinar vecinos directos del jugador para bonificación inicial de relación.
        let player_neighbors: Vec<String> = init_list
            .iter()
            .find(|c| c.id == player_id)
            .map(|c| c.neighbors.clone())
            .unwrap_or_default();

        for c in init_list {
            let is_player = c.id == player_id;
            if is_player {
                player_found = true;
                player_econ = c.economy;
            }
            let is_neighbor = player_neighbors.contains(&c.id);
            let initial_relation = if is_player {
                100
            } else if is_neighbor {
                55
            } else {
                45
            };
            let status = if is_player {
                DiplomaticStatus::Owned
            } else {
                DiplomaticStatus::Neutral
            };

            countries.push(CountryState {
                id: c.id,
                name: c.name,
                capital: c.capital,
                region: c.region,
                economy: c.economy,
                stability: c.stability,
                defense: c.defense,
                relation: initial_relation,
                population_m: c.population_m,
                status,
                neighbors: c.neighbors,
            });
        }

        if !player_found {
            return Err(JsValue::from_str("El país seleccionado no existe en el mapa."));
        }

        let player_name = countries
            .iter()
            .find(|c| c.id == player_id)
            .map(|c| c.name.clone())
            .unwrap_or_else(|| player_id.to_string());

        let initial_treasury = 260 + player_econ * 3;
        let initial_income: f64 = lua_vm
            .call_global("calc_turn_income", (player_econ as f64, 70.0_f64, 0.0_f64, 1.0_f64, 1.0_f64))
            .unwrap_or(45.0);

        let mut engine = LatamEngine {
            player_id: player_id.to_string(),
            turn: 1,
            treasury: initial_treasury,
            last_income: initial_income.round() as i32,
            influence: 40,
            insolvency_turns: 0,
            victory_target: 12,
            outcome: "playing".to_string(),
            outcome_reason: String::new(),
            active_event: None,
            logs: vec![format!(
                "Campaña iniciada liderando {player_name}. Meta: integrar o aliar 12 naciones."
            )],
            countries,
            lua_vm,
        };

        engine.recompute_income();
        Ok(engine)
    }

    /// Devuelve la cadena identificadora del motor compilado.
    pub fn get_engine_info(&self) -> String {
        "Motor Rust 1.100.1 (wasm32) + Piccolo Lua VM".to_string()
    }

    /// Devuelve el estado completo de la partida serializado en JSON.
    pub fn get_state_json(&self) -> String {
        let snapshot = self.build_snapshot();
        serde_json::to_string(&snapshot).unwrap_or_else(|_| "{}".to_string())
    }

    /// Recarga el script Lua en caliente dentro de la VM WebAssembly.
    pub fn load_lua_rules(&mut self, script: &str) -> Result<String, JsValue> {
        self.lua_vm
            .load_script(script)
            .map_err(|e| JsValue::from_str(&e))?;
        self.recompute_income();
        self.push_log("Reglas Lua actualizadas en vivo dentro de WebAssembly.".to_string());
        Ok(self.get_state_json())
    }

    /// Devuelve el script Lua activo actualmente en la VM.
    pub fn get_lua_script(&self) -> String {
        self.lua_vm.current_script().to_string()
    }

    /// Evalúa una expresión directa en la consola Lua embebida.
    pub fn eval_lua(&mut self, expr: &str) -> Result<String, JsValue> {
        self.lua_vm
            .eval_expression(expr)
            .map_err(|e| JsValue::from_str(&e))
    }

    /// Ejecuta una acción interna o diplomática sobre un país objetivo usando fórmulas de Lua.
    pub fn perform_action(&mut self, target_id: &str, action_id: &str) -> Result<String, JsValue> {
        if self.outcome != "playing" {
            return Err(JsValue::from_str("La campaña ya finalizó."));
        }
        if self.active_event.is_some() {
            return Err(JsValue::from_str("Resuelve el evento diplomático pendiente antes de actuar."));
        }

        let target_idx = self
            .countries
            .iter()
            .position(|c| c.id == target_id)
            .ok_or_else(|| JsValue::from_str("País objetivo no encontrado."))?;

        let global_stab = self.calc_global_stability() as f64;
        let player_econ = self.calc_owned_economy() as f64;
        let is_neighbor = self.is_border_or_close(target_id);
        let neighbor_bonus = if is_neighbor { 1.0_f64 } else { 0.0_f64 };

        let target_status = self.countries[target_idx].status.clone();
        let target_name = self.countries[target_idx].name.clone();
        let target_econ = self.countries[target_idx].economy as f64;
        let target_stab = self.countries[target_idx].stability as f64;
        let target_def = self.countries[target_idx].defense as f64;
        let target_rel = self.countries[target_idx].relation as f64;

        match action_id {
            "invest_economy" => {
                if target_status != DiplomaticStatus::Owned {
                    return Err(JsValue::from_str("Solo puedes invertir en industria dentro de tus territorios."));
                }
                let cost: f64 = self
                    .lua_vm
                    .call_global("calc_action_cost", (90.0_f64, target_econ, global_stab, 1.0_f64))
                    .map_err(|e| JsValue::from_str(&e))?;
                let cost_i = cost.round() as i32;
                if self.treasury < cost_i {
                    return Err(JsValue::from_str(&format!("Tesoro insuficiente (requiere ${cost_i}).")));
                }
                self.treasury -= cost_i;
                self.countries[target_idx].economy = (self.countries[target_idx].economy + 8).min(100);
                self.influence += 4;
                self.push_log(format!(
                    "Inversión industrial en {target_name}: +8 Economía (-${cost_i})."
                ));
            }
            "civic_program" => {
                if target_status != DiplomaticStatus::Owned {
                    return Err(JsValue::from_str("Solo aplica en territorios propios."));
                }
                let cost: f64 = self
                    .lua_vm
                    .call_global("calc_action_cost", (70.0_f64, target_econ, target_stab, 0.9_f64))
                    .map_err(|e| JsValue::from_str(&e))?;
                let cost_i = cost.round() as i32;
                if self.treasury < cost_i {
                    return Err(JsValue::from_str(&format!("Tesoro insuficiente (requiere ${cost_i}).")));
                }
                self.treasury -= cost_i;
                self.countries[target_idx].stability = (self.countries[target_idx].stability + 10).min(100);
                self.influence += 5;
                self.push_log(format!(
                    "Programa cívico en {target_name}: +10 Estabilidad (-${cost_i})."
                ));
            }
            "reinforce_defense" => {
                if target_status != DiplomaticStatus::Owned {
                    return Err(JsValue::from_str("Solo puedes fortificar tus propios territorios."));
                }
                let cost: f64 = self
                    .lua_vm
                    .call_global("calc_action_cost", (85.0_f64, target_econ, global_stab, 1.05_f64))
                    .map_err(|e| JsValue::from_str(&e))?;
                let cost_i = cost.round() as i32;
                if self.treasury < cost_i {
                    return Err(JsValue::from_str(&format!("Tesoro insuficiente (requiere ${cost_i}).")));
                }
                self.treasury -= cost_i;
                self.countries[target_idx].defense = (self.countries[target_idx].defense + 10).min(100);
                self.push_log(format!(
                    "Defensa reforzada en {target_name}: +10 Defensa (-${cost_i})."
                ));
            }
            "trade_pact" => {
                if target_status == DiplomaticStatus::Owned {
                    return Err(JsValue::from_str("Elige otra nación para firmar un acuerdo comercial."));
                }
                let cost = 60;
                let inf_cost = 8;
                if self.treasury < cost || self.influence < inf_cost {
                    return Err(JsValue::from_str("Requiere $60 de tesoro y 8 de influencia."));
                }
                let gain: f64 = self
                    .lua_vm
                    .call_global("calc_diplomacy_gain", (self.influence as f64, target_rel, neighbor_bonus))
                    .map_err(|e| JsValue::from_str(&e))?;
                let gain_i = gain.round().max(8.0) as i32;

                self.treasury -= cost;
                self.influence -= inf_cost;
                self.countries[target_idx].relation = (self.countries[target_idx].relation + gain_i).min(100);
                self.countries[target_idx].economy = (self.countries[target_idx].economy + 3).min(100);
                if self.countries[target_idx].status == DiplomaticStatus::Rival
                    && self.countries[target_idx].relation >= 45
                {
                    self.countries[target_idx].status = DiplomaticStatus::Neutral;
                }
                self.push_log(format!(
                    "Acuerdo comercial con {target_name}: +{gain_i} Relación (-$60, -8 Inf)."
                ));
            }
            "diplomatic_pressure" => {
                if target_status == DiplomaticStatus::Owned {
                    return Err(JsValue::from_str("No puedes enviar misión diplomática a tu propio territorio."));
                }
                let inf_cost = 14;
                if self.influence < inf_cost {
                    return Err(JsValue::from_str("Influencia insuficiente (requiere 14 pts)."));
                }
                let gain: f64 = self
                    .lua_vm
                    .call_global("calc_diplomacy_gain", (self.influence as f64 * 1.25, target_rel, neighbor_bonus))
                    .map_err(|e| JsValue::from_str(&e))?;
                let gain_i = gain.round().max(12.0) as i32;
                self.influence -= inf_cost;
                self.countries[target_idx].relation = (self.countries[target_idx].relation + gain_i).min(100);
                self.push_log(format!(
                    "Cumbre bilateral con {target_name}: +{gain_i} Relación (-14 Inf)."
                ));
            }
            "form_alliance" => {
                if target_status == DiplomaticStatus::Owned || target_status == DiplomaticStatus::Ally {
                    return Err(JsValue::from_str("Esta nación ya forma parte de tu bloque."));
                }
                if self.countries[target_idx].relation < 65 {
                    return Err(JsValue::from_str("Requiere al menos 65 de Relación para forjar alianza."));
                }
                let inf_cost = 18;
                if self.influence < inf_cost {
                    return Err(JsValue::from_str("Requiere 18 de Influencia para sellar la alianza."));
                }
                self.influence -= inf_cost;
                self.countries[target_idx].status = DiplomaticStatus::Ally;
                self.countries[target_idx].relation = (self.countries[target_idx].relation + 8).min(100);
                self.push_log(format!(
                    "¡Alianza estratégica firmada con {target_name}! Bloque regional ampliado."
                ));
            }
            "integrate_nation" => {
                if target_status != DiplomaticStatus::Ally {
                    return Err(JsValue::from_str("Primero debes ser Aliado antes de proponer integración."));
                }
                if self.countries[target_idx].relation < 82 {
                    return Err(JsValue::from_str("Requiere Relación ≥ 82 para integración pacífica."));
                }
                let readiness: f64 = self
                    .lua_vm
                    .call_global(
                        "calc_integration_chance",
                        (target_rel, self.influence as f64, target_def),
                    )
                    .map_err(|e| JsValue::from_str(&e))?;
                let cost_i = 150;
                let inf_cost = 25;
                if self.treasury < cost_i || self.influence < inf_cost {
                    return Err(JsValue::from_str("Requiere $150 de tesoro y 25 de influencia."));
                }
                if readiness < 50.0 {
                    return Err(JsValue::from_str(&format!(
                        "Preparación insuficiente ({:.0}%). Aumenta influencia o relación.",
                        readiness
                    )));
                }
                self.treasury -= cost_i;
                self.influence -= inf_cost;
                self.countries[target_idx].status = DiplomaticStatus::Owned;
                self.countries[target_idx].relation = 100;
                self.push_log(format!(
                    "¡Integración completada! {target_name} se une a la Federación (-$150, -25 Inf)."
                ));
            }
            _ => {
                return Err(JsValue::from_str("Acción desconocida."));
            }
        }

        let _ = player_econ;
        self.recompute_income();
        self.evaluate_victory_or_defeat();
        Ok(self.get_state_json())
    }

    /// Avanza un turno de campaña ejecutando ingresos, ajustes de vecinos y eventos Lua.
    pub fn advance_turn(&mut self) -> Result<String, JsValue> {
        if self.outcome != "playing" {
            return Err(JsValue::from_str("La campaña ya terminó."));
        }
        if self.active_event.is_some() {
            return Err(JsValue::from_str("Debes responder al evento pendiente primero."));
        }

        self.turn += 1;
        self.recompute_income();
        self.treasury += self.last_income;

        let owned = self.count_status(DiplomaticStatus::Owned);
        let allies = self.count_status(DiplomaticStatus::Ally);
        self.influence = (self.influence + 10 + allies * 2 + owned).min(250);

        // Pequeña deriva geopolítica determinista por turno en vecinos y rivales.
        let turn_seed = self.turn;
        for (idx, c) in self.countries.iter_mut().enumerate() {
            if c.status == DiplomaticStatus::Owned {
                continue;
            }
            let drift = ((turn_seed + idx as i32) % 5) - 2; // -2..+2
            if c.status == DiplomaticStatus::Ally {
                c.relation = (c.relation + 1).clamp(40, 100);
            } else {
                c.relation = (c.relation + drift).clamp(10, 95);
                if c.relation < 30 {
                    c.status = DiplomaticStatus::Rival;
                } else if c.relation >= 40 && c.status == DiplomaticStatus::Rival {
                    c.status = DiplomaticStatus::Neutral;
                }
            }
        }

        if self.treasury < -150 {
            self.insolvency_turns += 1;
        } else {
            self.insolvency_turns = 0;
        }

        // Consultar al script Lua si corresponde disparar un evento regional en este turno.
        let global_stab = self.calc_global_stability() as f64;
        let owned_econ = self.calc_owned_economy() as f64;
        let event_code_f: f64 = self
            .lua_vm
            .call_global("eval_turn_event", (self.turn as f64, global_stab, owned_econ))
            .unwrap_or(0.0);
        let event_code = event_code_f.round() as i32;

        if event_code > 0 {
            self.active_event = Self::build_event_from_code(event_code);
        }

        self.push_log(format!(
            "Turno {} cerrado: ingresos netos ${:+}, influencia actual {}.",
            self.turn - 1,
            self.last_income,
            self.influence
        ));

        self.evaluate_victory_or_defeat();
        Ok(self.get_state_json())
    }

    /// Resuelve el evento regional pendiente según la opción elegida por el jugador.
    pub fn resolve_event(&mut self, choice_index: u8) -> Result<String, JsValue> {
        let Some(evt) = self.active_event.take() else {
            return Err(JsValue::from_str("No hay evento activo para resolver."));
        };

        let player_idx = self
            .countries
            .iter()
            .position(|c| c.id == self.player_id)
            .unwrap_or(0);

        match (evt.code, choice_index) {
            (1, 0) => {
                self.treasury += 120;
                self.influence += 8;
                self.push_log("Cumbre Comercial: +$120 de tesoro y +8 de influencia.".to_string());
            }
            (1, _) => {
                self.countries[player_idx].economy =
                    (self.countries[player_idx].economy + 6).min(100);
                self.push_log("Inversión de Cumbre en puertos locales: +6 Economía.".to_string());
            }
            (2, 0) => {
                self.treasury -= 70;
                self.countries[player_idx].stability =
                    (self.countries[player_idx].stability + 6).min(100);
                self.push_log("Fondo de estabilización cambiaria aplicado (-$70, +6 Estabilidad).".to_string());
            }
            (2, _) => {
                self.countries[player_idx].stability =
                    (self.countries[player_idx].stability - 8).max(0);
                self.treasury += 40;
                self.push_log("Ajuste libre frente a volatilidad: +$40, -8 Estabilidad.".to_string());
            }
            (3, 0) => {
                for c in self.countries.iter_mut() {
                    if c.status != DiplomaticStatus::Owned {
                        c.relation = (c.relation + 8).min(100);
                    }
                }
                self.treasury -= 50;
                self.push_log("Acuerdo Hemisférico firmado: +8 Relación regional (-$50).".to_string());
            }
            (3, _) => {
                self.influence += 16;
                self.push_log("Discurso soberano en cumbre: +16 Influencia diplomática.".to_string());
            }
            (4, 0) => {
                self.countries[player_idx].economy =
                    (self.countries[player_idx].economy + 7).min(100);
                self.countries[player_idx].defense =
                    (self.countries[player_idx].defense + 5).min(100);
                self.treasury -= 60;
                self.push_log("Corredor logístico inaugurado: +7 Economía, +5 Defensa (-$60).".to_string());
            }
            (4, _) => {
                self.treasury += 90;
                self.push_log("Concesión privada de corredor: +$90 al tesoro.".to_string());
            }
            _ => {
                if choice_index == 0 {
                    self.countries[player_idx].defense =
                        (self.countries[player_idx].defense + 6).min(100);
                    self.treasury -= 45;
                    self.push_log("Patrullaje fronterizo reforzado: +6 Defensa (-$45).".to_string());
                } else {
                    self.influence += 10;
                    self.push_log("Mediación pacífica en frontera: +10 Influencia.".to_string());
                }
            }
        }

        self.recompute_income();
        self.evaluate_victory_or_defeat();
        Ok(self.get_state_json())
    }
}

impl LatamEngine {
    fn recompute_income(&mut self) {
        let econ = self.calc_owned_economy() as f64;
        let stab = self.calc_global_stability() as f64;
        let allies = self.count_status(DiplomaticStatus::Ally) as f64;
        let owned = self.count_status(DiplomaticStatus::Owned) as f64;

        let inc: f64 = self
            .lua_vm
            .call_global("calc_turn_income", (econ, stab, allies, owned, 1.0_f64))
            .unwrap_or(35.0);
        self.last_income = inc.round() as i32;
    }

    fn count_status(&self, status: DiplomaticStatus) -> i32 {
        self.countries.iter().filter(|c| c.status == status).count() as i32
    }

    fn calc_owned_economy(&self) -> i32 {
        let owned: Vec<&CountryState> = self
            .countries
            .iter()
            .filter(|c| c.status == DiplomaticStatus::Owned)
            .collect();
        if owned.is_empty() {
            return 0;
        }
        let sum: i32 = owned.iter().map(|c| c.economy).sum();
        sum / (owned.len() as i32)
    }

    fn calc_global_stability(&self) -> i32 {
        let owned: Vec<&CountryState> = self
            .countries
            .iter()
            .filter(|c| c.status == DiplomaticStatus::Owned)
            .collect();
        if owned.is_empty() {
            return 0;
        }
        let sum: i32 = owned.iter().map(|c| c.stability).sum();
        sum / (owned.len() as i32)
    }

    fn calc_total_defense(&self) -> i32 {
        self.countries
            .iter()
            .filter(|c| c.status == DiplomaticStatus::Owned)
            .map(|c| c.defense)
            .sum()
    }

    fn is_border_or_close(&self, target_id: &str) -> bool {
        self.countries
            .iter()
            .filter(|c| c.status == DiplomaticStatus::Owned)
            .any(|owned| owned.neighbors.iter().any(|n| n == target_id))
    }

    fn push_log(&mut self, msg: String) {
        self.logs.insert(0, msg);
        if self.logs.len() > 8 {
            self.logs.truncate(8);
        }
    }

    fn evaluate_victory_or_defeat(&mut self) {
        let owned = self.count_status(DiplomaticStatus::Owned);
        let allies = self.count_status(DiplomaticStatus::Ally);
        let stab = self.calc_global_stability();

        if owned + allies >= self.victory_target || owned >= 8 {
            self.outcome = "victory".to_string();
            self.outcome_reason = format!(
                "Lideraste un bloque latinoamericano sólido ({owned} territorios integrados y {allies} aliados)."
            );
        } else if stab <= 0 {
            self.outcome = "defeat".to_string();
            self.outcome_reason =
                "La estabilidad nacional colapsó por completo y el gobierno perdió gobernabilidad."
                    .to_string();
        } else if self.insolvency_turns >= 3 {
            self.outcome = "defeat".to_string();
            self.outcome_reason =
                "Insolvencia fiscal prolongada durante 3 turnos consecutivos.".to_string();
        }
    }

    fn build_event_from_code(code: i32) -> Option<ActiveEvent> {
        match code {
            1 => Some(ActiveEvent {
                code,
                title: "Auge del Corredor Comercial".to_string(),
                description:
                    "Las exportaciones regionales alcanzan récord trimestral. Decide el destino del excedente."
                        .to_string(),
                choices: vec![
                    EventChoice {
                        label: "Recaudar reservas ($120)".to_string(),
                        summary: "+$120 Tesoro · +8 Influencia".to_string(),
                    },
                    EventChoice {
                        label: "Modernizar puertos".to_string(),
                        summary: "+6 Economía nacional".to_string(),
                    },
                ],
            }),
            2 => Some(ActiveEvent {
                code,
                title: "Volatilidad Cambiaria Regional".to_string(),
                description:
                    "Las divisas sufren presión externa. El banco central solicita instrucciones."
                        .to_string(),
                choices: vec![
                    EventChoice {
                        label: "Activar fondo de respaldo".to_string(),
                        summary: "-$70 Tesoro · +6 Estabilidad".to_string(),
                    },
                    EventChoice {
                        label: "Mantener libre flotación".to_string(),
                        summary: "+$40 Tesoro · -8 Estabilidad".to_string(),
                    },
                ],
            }),
            3 => Some(ActiveEvent {
                code,
                title: "Cumbre de Integración Latinoamericana".to_string(),
                description:
                    "Cancilleres de toda la región se reúnen para definir acuerdos multilaterales."
                        .to_string(),
                choices: vec![
                    EventChoice {
                        label: "Financiar tratado común".to_string(),
                        summary: "-$50 Tesoro · +8 Relación con todos".to_string(),
                    },
                    EventChoice {
                        label: "Priorizar agenda propia".to_string(),
                        summary: "+16 Influencia diplomática".to_string(),
                    },
                ],
            }),
            4 => Some(ActiveEvent {
                code,
                title: "Avance en Infraestructura Bioceánica".to_string(),
                description:
                    "Ingenieros proponen conectar ejes ferroviarios y energéticos estratégicos."
                        .to_string(),
                choices: vec![
                    EventChoice {
                        label: "Inversión estatal directa".to_string(),
                        summary: "-$60 Tesoro · +7 Economía · +5 Defensa".to_string(),
                    },
                    EventChoice {
                        label: "Otorgar concesión mixta".to_string(),
                        summary: "+$90 Tesoro inmediato".to_string(),
                    },
                ],
            }),
            _ => Some(ActiveEvent {
                code: 5,
                title: "Tensión en Franja Fronteriza".to_string(),
                description:
                    "Se registran roces aduaneros en un paso estratégico vecino."
                        .to_string(),
                choices: vec![
                    EventChoice {
                        label: "Desplegar refuerzo".to_string(),
                        summary: "-$45 Tesoro · +6 Defensa".to_string(),
                    },
                    EventChoice {
                        label: "Convocar mesa de diálogo".to_string(),
                        summary: "+10 Influencia diplomática".to_string(),
                    },
                ],
            }),
        }
    }

    fn build_snapshot(&self) -> GameSnapshot {
        let zero_based = (self.turn - 1).max(0);
        let year = 2026 + (zero_based / 4);
        let month = 1 + ((zero_based % 4) * 3);

        GameSnapshot {
            player_id: self.player_id.clone(),
            turn: self.turn,
            year,
            month,
            treasury: self.treasury,
            last_income: self.last_income,
            influence: self.influence,
            global_stability: self.calc_global_stability(),
            total_defense: self.calc_total_defense(),
            owned_count: self.count_status(DiplomaticStatus::Owned),
            ally_count: self.count_status(DiplomaticStatus::Ally),
            victory_target: self.victory_target,
            insolvency_turns: self.insolvency_turns,
            outcome: self.outcome.clone(),
            outcome_reason: self.outcome_reason.clone(),
            active_event: self.active_event.clone(),
            logs: self.logs.clone(),
            countries: self.countries.clone(),
            engine_version: self.get_engine_info(),
        }
    }
}

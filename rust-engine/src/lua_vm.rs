/*!
 * Módulo de máquina virtual Lua embebida (`piccolo` en Rust puro).
 *
 * Propósito del archivo:
 * - Instanciar una VM de Lua dentro del binario WebAssembly sin depender de librerías C.
 * - Cargar y compilar el script de reglas (`campaign_rules.lua`) en tiempo de ejecución.
 * - Exponer funciones puente tipadas desde Rust hacia las funciones globales definidas en Lua
 *   (cálculo de ingresos, costos de acción, ganancia diplomática, eventos aleatorios y evaluación libre).
 */

use piccolo::{Closure, Executor, FromMultiValue, IntoMultiValue, Lua, Value};

pub struct LuaRulesVm {
    lua: Lua,
    loaded_script: String,
}

impl LuaRulesVm {
    /// Crea una nueva máquina virtual Lua con la librería estándar core y carga el script inicial.
    pub fn new(script: &str) -> Result<Self, String> {
        let mut vm = Self {
            lua: Lua::core(),
            loaded_script: String::new(),
        };
        vm.load_script(script)?;
        Ok(vm)
    }

    /// Compila y ejecuta un script Lua completo para registrar sus funciones globales en la VM.
    pub fn load_script(&mut self, script: &str) -> Result<(), String> {
        // Reiniciamos la arena para evitar residuos de definiciones anteriores al recargar reglas.
        let mut fresh_lua = Lua::core();
        let exec = fresh_lua
            .try_enter(|ctx| {
                let closure = Closure::load(ctx, None, script.as_bytes())?;
                Ok(ctx.stash(Executor::start(ctx, closure.into(), ())))
            })
            .map_err(|e| format!("Error de compilación Lua: {e}"))?;

        fresh_lua
            .execute::<()>(&exec)
            .map_err(|e| format!("Error de ejecución al inicializar Lua: {e}"))?;

        self.lua = fresh_lua;
        self.loaded_script = script.to_string();
        Ok(())
    }

    /// Devuelve el código fuente Lua actualmente cargado en la VM.
    pub fn current_script(&self) -> &str {
        &self.loaded_script
    }

    /// Llama a una función global de Lua por nombre y convierte su valor de retorno al tipo esperado.
    pub fn call_global<A, R>(&mut self, fn_name: &str, args: A) -> Result<R, String>
    where
        A: for<'gc> IntoMultiValue<'gc>,
        R: for<'gc> FromMultiValue<'gc>,
    {
        let exec = self
            .lua
            .try_enter(|ctx| {
                let key = ctx.intern(fn_name.as_bytes());
                let val = ctx.get_global(key);
                let Value::Function(func) = val else {
                    return Err(anyhow::anyhow!("La función Lua '{fn_name}' no existe").into());
                };
                Ok(ctx.stash(Executor::start(ctx, func, args)))
            })
            .map_err(|e| format!("Error preparando llamada Lua '{fn_name}': {e}"))?;

        self.lua
            .execute::<R>(&exec)
            .map_err(|e| format!("Error ejecutando '{fn_name}' en Lua: {e}"))
    }

    /// Evalúa una expresión o fragmento Lua ad-hoc desde el inspector del juego y devuelve texto legible.
    pub fn eval_expression(&mut self, expr: &str) -> Result<String, String> {
        let trimmed = expr.trim();
        let wrapped = if trimmed.starts_with("return ") {
            trimmed.to_string()
        } else {
            format!("return ({trimmed})")
        };

        let exec = self
            .lua
            .try_enter(|ctx| {
                let closure = Closure::load(ctx, None, wrapped.as_bytes())
                    .or_else(|_| Closure::load(ctx, None, trimmed.as_bytes()))?;
                Ok(ctx.stash(Executor::start(ctx, closure.into(), ())))
            })
            .map_err(|e| format!("Error de sintaxis Lua: {e}"))?;

        let result_val = self
            .lua
            .execute::<f64>(&exec)
            .map(|n| {
                if (n - n.round()).abs() < 1e-9 {
                    format!("{}", n.round() as i64)
                } else {
                    format!("{n:.2}")
                }
            })
            .or_else(|_| {
                let exec_str = self
                    .lua
                    .try_enter(|ctx| {
                        let closure = Closure::load(ctx, None, wrapped.as_bytes())
                            .or_else(|_| Closure::load(ctx, None, trimmed.as_bytes()))?;
                        Ok(ctx.stash(Executor::start(ctx, closure.into(), ())))
                    })
                    .map_err(|e| format!("{e}"))?;
                self.lua
                    .execute::<String>(&exec_str)
                    .map_err(|e| format!("{e}"))
            })
            .or_else(|_| {
                let exec_bool = self
                    .lua
                    .try_enter(|ctx| {
                        let closure = Closure::load(ctx, None, wrapped.as_bytes())
                            .or_else(|_| Closure::load(ctx, None, trimmed.as_bytes()))?;
                        Ok(ctx.stash(Executor::start(ctx, closure.into(), ())))
                    })
                    .map_err(|e| format!("{e}"))?;
                self.lua
                    .execute::<bool>(&exec_bool)
                    .map(|b| b.to_string())
                    .map_err(|e| format!("{e}"))
            });

        result_val.map_err(|e| format!("Error evaluando expresión Lua: {e}"))
    }
}

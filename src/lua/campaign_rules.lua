-- Reglas de simulación geopolítica en Lua ejecutadas dentro del motor Rust WebAssembly.
-- Puedes inspeccionar o modificar estas fórmulas en vivo desde el modal de Scripts Lua.

local BASE_TAX_FACTOR = 0.85
local ALLY_TRADE_BONUS = 14

function calc_turn_income(economy, stability, ally_count, owned_count, tax_rate)
  local stability_mod = 0.55 + (stability / 180.0)
  local territorial = owned_count * (economy * BASE_TAX_FACTOR * stability_mod)
  local alliance_trade = ally_count * ALLY_TRADE_BONUS
  return (territorial + alliance_trade) * tax_rate
end

function calc_action_cost(base_cost, economy, stability, modifier)
  local discount = 1.0 - (stability / 500.0)
  local scale = 1.0 + (economy / 280.0)
  return base_cost * discount * scale * modifier
end

function calc_diplomacy_gain(influence, relation, neighbor_bonus)
  local base_gain = 12 + (influence / 18.0)
  local proximity = neighbor_bonus * 5.0
  local resistance = relation / 40.0
  return base_gain + proximity - resistance
end

function calc_integration_chance(relation, influence, target_defense)
  local raw = (relation * 0.72) + (influence * 0.45) - (target_defense * 0.30)
  if raw < 0 then
    return 0
  end
  if raw > 100 then
    return 100
  end
  return raw
end

function eval_turn_event(turn, stability, economy)
  if turn % 3 ~= 0 then
    return 0
  end
  if stability < 45 then
    return 2
  end
  if economy >= 70 then
    return 1
  end
  local slot = (turn / 3) % 4
  if slot == 0 then
    return 4
  elseif slot == 1 then
    return 1
  elseif slot == 2 then
    return 3
  else
    return 5
  end
end

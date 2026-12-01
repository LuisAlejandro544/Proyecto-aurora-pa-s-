/**
 * Colección de ventanas modales estilo motor Godot:
 * - PauseModal: pausa de campaña con acceso a reanudar, reiniciar, cambiar país o menú.
 * - EventModal: decisiones de eventos geopolíticos evaluados por el motor Lua/Rust.
 * - OutcomeModal: resumen final de victoria o derrota con métricas tabulares.
 * - LuaConsoleModal: visor y editor en caliente del script Lua dentro de WebAssembly.
 */

import { useState } from 'react';
import { Code2, Play, RotateCcw, Terminal, Trophy, X, AlertTriangle, Globe2 } from 'lucide-react';
import type { ActiveEvent, GameSnapshot } from '../game/types';
import { gameAudio } from '../game/audio';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onChangeCountry: () => void;
  onTitle: () => void;
}

export function PauseModal({ onResume, onRestart, onChangeCountry, onTitle }: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Menú de Pausa"
    >
      <div className="gd-panel rounded-md w-full max-w-sm p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#353f50] pb-3">
          <h2 className="font-display text-lg font-bold text-white">Campaña en Pausa</h2>
          <button
            type="button"
            onClick={() => {
              gameAudio.playClick();
              onResume();
            }}
            aria-label="Cerrar pausa"
            className="gd-btn rounded p-1.5 text-[#9aa7b8] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              gameAudio.playClick();
              onResume();
            }}
            className="w-full gd-btn-primary rounded px-4 py-2.5 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Reanudar Partida
          </button>
          <button
            type="button"
            onClick={() => {
              gameAudio.playClick();
              onRestart();
            }}
            className="w-full gd-btn rounded px-4 py-2 text-sm font-medium text-[#e6edf5] flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#5ca4df]" />
            Reiniciar Campaña
          </button>
          <button
            type="button"
            onClick={() => {
              gameAudio.playClick();
              onChangeCountry();
            }}
            className="w-full gd-btn rounded px-4 py-2 text-sm font-medium text-[#e6edf5] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Globe2 className="w-4 h-4 text-[#e0a43b]" />
            Selector de Países
          </button>
          <button
            type="button"
            onClick={() => {
              gameAudio.playClick();
              onTitle();
            }}
            className="w-full gd-btn rounded px-4 py-2 text-sm font-medium text-[#9aa7b8] hover:text-white cursor-pointer"
          >
            Volver al Menú Principal
          </button>
        </div>
      </div>
    </div>
  );
}

interface EventModalProps {
  event: ActiveEvent;
  onChoose: (idx: number) => void;
}

export function EventModal({ event, onChoose }: EventModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={event.title}
    >
      <div className="gd-panel rounded-md w-full max-w-lg p-6 space-y-5">
        <div className="space-y-1.5 border-b border-[#353f50] pb-3">
          <div className="text-xs font-mono-tabular text-[#e0a43b]">
            Despacho Regional · Evento #{event.code}
          </div>
          <h2 className="font-display text-xl font-bold text-white">{event.title}</h2>
        </div>

        <p className="text-sm text-[#c7d2e0] leading-relaxed">{event.description}</p>

        <div className="space-y-2.5">
          {event.choices.map((choice, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                gameAudio.playAction('diplomacy');
                onChoose(idx);
              }}
              className="w-full gd-btn rounded p-3.5 text-left flex items-center justify-between gap-4 cursor-pointer"
            >
              <span className="text-sm font-semibold text-white">{choice.label}</span>
              <span className="text-xs font-mono-tabular text-[#5ca4df] shrink-0">
                {choice.summary}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

interface OutcomeModalProps {
  snapshot: GameSnapshot;
  onPlayAgain: () => void;
  onSelectCountry: () => void;
}

export function OutcomeModal({ snapshot, onPlayAgain, onSelectCountry }: OutcomeModalProps) {
  const isVictory = snapshot.outcome === 'victory';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? 'Victoria de Campaña' : 'Fin de Campaña'}
    >
      <div className="gd-panel rounded-md w-full max-w-md p-6 space-y-5">
        <div className="flex items-center gap-3 border-b border-[#353f50] pb-3.5">
          {isVictory ? (
            <div className="w-10 h-10 rounded bg-[#45b87a]/20 border border-[#45b87a] flex items-center justify-center text-[#45b87a]">
              <Trophy className="w-5 h-5" />
            </div>
          ) : (
            <div className="w-10 h-10 rounded bg-[#d9534f]/20 border border-[#d9534f] flex items-center justify-center text-[#d9534f]">
              <AlertTriangle className="w-5 h-5" />
            </div>
          )}
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              {isVictory ? 'Hegemonía Alcanzada' : 'Campaña Interrumpida'}
            </h2>
            <p className="text-xs text-[#9aa7b8]">Turno {snapshot.turn}</p>
          </div>
        </div>

        <p className="text-sm text-[#c7d2e0] leading-relaxed">{snapshot.outcome_reason}</p>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="gd-inset rounded p-3 text-center">
            <div className="text-[11px] text-[#9aa7b8]">Territorios</div>
            <div className="font-mono-tabular text-lg font-semibold text-white">
              {snapshot.owned_count}
            </div>
          </div>
          <div className="gd-inset rounded p-3 text-center">
            <div className="text-[11px] text-[#9aa7b8]">Aliados</div>
            <div className="font-mono-tabular text-lg font-semibold text-[#45b87a]">
              {snapshot.ally_count}
            </div>
          </div>
          <div className="gd-inset rounded p-3 text-center">
            <div className="text-[11px] text-[#9aa7b8]">Tesoro</div>
            <div className="font-mono-tabular text-lg font-semibold text-[#e0a43b]">
              ${snapshot.treasury}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={() => {
              gameAudio.playClick();
              onPlayAgain();
            }}
            className="flex-1 gd-btn-primary rounded px-4 py-2.5 text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            Jugar de Nuevo
          </button>
          <button
            type="button"
            onClick={() => {
              gameAudio.playClick();
              onSelectCountry();
            }}
            className="gd-btn rounded px-4 py-2.5 text-sm font-medium text-[#e6edf5] cursor-pointer whitespace-nowrap"
          >
            Cambiar País
          </button>
        </div>
      </div>
    </div>
  );
}

interface LuaConsoleModalProps {
  initialScript: string;
  onApplyScript?: (script: string) => { ok: boolean; message: string };
  onEvalExpression?: (expr: string) => string;
  onClose: () => void;
}

export function LuaConsoleModal({
  initialScript,
  onApplyScript,
  onEvalExpression,
  onClose,
}: LuaConsoleModalProps) {
  const [scriptText, setScriptText] = useState(initialScript);
  const [exprInput, setExprInput] = useState('calc_turn_income(75, 70, 2, 1, 1.0)');
  const [evalResult, setEvalResult] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleApply = () => {
    if (!onApplyScript) {
      setStatusMsg('Inicia una campaña para recargar reglas en caliente dentro de la VM.');
      return;
    }
    const res = onApplyScript(scriptText);
    setStatusMsg(res.message);
  };

  const handleEval = () => {
    if (!onEvalExpression) {
      setEvalResult('Inicia una campaña para ejecutar expresiones en la VM Lua activa.');
      return;
    }
    setEvalResult(onEvalExpression(exprInput));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Inspector de Scripts Lua"
    >
      <div className="gd-panel rounded-md w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#353f50] bg-[#1e242e]">
          <div className="flex items-center gap-2.5">
            <Code2 className="w-4 h-4 text-[#e0a43b]" />
            <h2 className="font-display text-base font-bold text-white">
              Scripts Lua y Motor WebAssembly (Piccolo VM en Rust)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar inspector Lua"
            className="gd-btn rounded p-1.5 text-[#9aa7b8] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex-1 overflow-y-auto gd-scroll space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#9aa7b8]">
              <span>src/lua/campaign_rules.lua</span>
              <span>Ejecutado directamente en latam_engine_bg.wasm</span>
            </div>
            <textarea
              value={scriptText}
              onChange={(e) => setScriptText(e.target.value)}
              spellCheck={false}
              aria-label="Editor de código Lua"
              className="w-full h-56 gd-inset rounded p-3 font-mono-tabular text-xs text-[#dbe6f5] leading-relaxed focus:outline-none focus:border-[#5ca4df] resize-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#9aa7b8]">
              {statusMsg ?? 'Modifica cualquier fórmula y aplícala en vivo sin recargar la página.'}
            </div>
            <button
              type="button"
              onClick={handleApply}
              className="gd-btn-primary rounded px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Aplicar Script en WASM
            </button>
          </div>

          <div className="border-t border-[#353f50] pt-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#e6edf5]">
              <Terminal className="w-3.5 h-3.5 text-[#5ca4df]" />
              Consola de Evaluación Lua
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={exprInput}
                onChange={(e) => setExprInput(e.target.value)}
                aria-label="Expresión Lua"
                className="flex-1 gd-inset rounded px-3 py-2 font-mono-tabular text-xs text-white focus:outline-none focus:border-[#5ca4df]"
              />
              <button
                type="button"
                onClick={handleEval}
                className="gd-btn rounded px-3.5 py-2 text-xs font-medium text-white cursor-pointer whitespace-nowrap"
              >
                Evaluar
              </button>
            </div>
            {evalResult !== null && (
              <div className="gd-inset rounded px-3 py-2 font-mono-tabular text-xs text-[#45b87a]">
                Resultado Lua: {evalResult}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

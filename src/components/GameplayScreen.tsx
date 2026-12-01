/**
 * Pantalla principal de juego en formato horizontal con estética de motor Godot:
 * - Barra superior HUD con recursos tabulares, progreso del bloque y botón Siguiente Turno.
 * - Mapa táctico de Latinoamérica ocupando la zona central.
 * - Panel Inspector derecho conectado al motor Rust WebAssembly + Lua para acciones internas y diplomáticas.
 */

import { useEffect } from 'react';
import {
  Building2,
  Code2,
  Coins,
  FastForward,
  Flag,
  Handshake,
  Landmark,
  Pause,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PROJECTED_COUNTRIES, formatCampaignDate } from '../game/latamData';
import type { CountryActionId, CountryState, GameSnapshot } from '../game/types';
import { CountryFlag } from './CountryFlag';
import { LatamMapCanvas } from './LatamMapCanvas';
import { gameAudio } from '../game/audio';

interface GameplayScreenProps {
  snapshot: GameSnapshot;
  selectedCountryId: string;
  feedbackMsg: { text: string; isError: boolean } | null;
  muted: boolean;
  onSelectCountry: (id: string) => void;
  onPerformAction: (targetId: string, actionId: CountryActionId) => void;
  onAdvanceTurn: () => void;
  onOpenLuaModal: () => void;
  onOpenPause: () => void;
  onToggleMute: () => void;
}

const STATUS_LABEL: Record<CountryState['status'], string> = {
  owned: 'Territorio Nacional',
  ally: 'Aliado Estratégico',
  neutral: 'Nación Neutral',
  rival: 'Tensión / Rival',
};

export function GameplayScreen({
  snapshot,
  selectedCountryId,
  feedbackMsg,
  muted,
  onSelectCountry,
  onPerformAction,
  onAdvanceTurn,
  onOpenLuaModal,
  onOpenPause,
  onToggleMute,
}: GameplayScreenProps) {
  const playerMeta =
    PROJECTED_COUNTRIES.find((c) => c.id === snapshot.player_id) ?? PROJECTED_COUNTRIES[0];
  const targetMeta =
    PROJECTED_COUNTRIES.find((c) => c.id === selectedCountryId) ?? playerMeta;
  const targetState =
    snapshot.countries.find((c) => c.id === selectedCountryId) ?? snapshot.countries[0];

  const isOwned = targetState.status === 'owned';
  const isAlly = targetState.status === 'ally';
  const blocCount = snapshot.owned_count + snapshot.ally_count;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        onOpenPause();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        onToggleMute();
      } else if (e.key === ' ' && !snapshot.active_event && snapshot.outcome === 'playing') {
        e.preventDefault();
        onAdvanceTurn();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onAdvanceTurn, onOpenPause, onToggleMute, snapshot.active_event, snapshot.outcome]);

  return (
    <main className="w-full h-full flex flex-col bg-[#161a21] text-[#e6edf5] overflow-hidden select-none">
      {/* HUD Superior estilo barra de herramientas de motor */}
      <header className="h-14 shrink-0 bg-[#1e242e] border-b border-[#323c4d] px-3.5 flex items-center justify-between gap-3">
        {/* Identidad del jugador y fecha */}
        <div className="flex items-center gap-2.5 shrink-0">
          <CountryFlag flag={playerMeta.flag} name={playerMeta.name} size="sm" />
          <div className="leading-tight">
            <div className="text-xs font-bold text-white whitespace-nowrap">{playerMeta.name}</div>
            <div className="text-[11px] font-mono-tabular text-[#9aa7b8] whitespace-nowrap">
              Turno {snapshot.turn} · {formatCampaignDate(snapshot.month, snapshot.year)}
            </div>
          </div>
        </div>

        {/* Métricas globales tabulares */}
        <div className="flex items-center gap-3 lg:gap-5">
          <HudMetric
            icon={<Coins className="w-3.5 h-3.5 text-[#e0a43b]" />}
            label="Tesoro"
            value={`$${snapshot.treasury}`}
            sub={`${snapshot.last_income >= 0 ? '+' : ''}${snapshot.last_income}/t`}
          />
          <HudMetric
            icon={<Landmark className="w-3.5 h-3.5 text-[#45b87a]" />}
            label="Estabilidad"
            value={`${snapshot.global_stability}%`}
          />
          <HudMetric
            icon={<Sparkles className="w-3.5 h-3.5 text-[#5ca4df]" />}
            label="Influencia"
            value={`${snapshot.influence}`}
          />
          <HudMetric
            icon={<Flag className="w-3.5 h-3.5 text-[#f4c563]" />}
            label="Bloque"
            value={`${blocCount}/${snapshot.victory_target}`}
          />
        </div>

        {/* Utilidades y botón principal de turno */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              gameAudio.playClick();
              onOpenLuaModal();
            }}
            aria-label="Abrir Scripts Lua"
            className="gd-btn rounded px-2.5 py-1.5 text-xs font-medium text-[#e0a43b] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Lua</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            className="gd-btn rounded p-2 text-[#cbd5e1] cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              gameAudio.playClick();
              onOpenPause();
            }}
            aria-label="Pausar campaña"
            className="gd-btn rounded p-2 text-[#cbd5e1] cursor-pointer"
          >
            <Pause className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onAdvanceTurn();
            }}
            className="gd-btn-primary rounded px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ml-1"
          >
            <span>Siguiente Turno</span>
            <FastForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Área de juego horizontal: Mapa (izquierda/centro) + Inspector Godot (derecha) */}
      <div className="flex-1 min-h-0 flex">
        <section className="flex-1 min-w-0 relative">
          <LatamMapCanvas
            mode="playing"
            selectedId={selectedCountryId}
            playerId={snapshot.player_id}
            countriesState={snapshot.countries}
            onSelectCountry={onSelectCountry}
          />

          {/* Leyenda cartográfica compacta sin píldoras */}
          <div className="pointer-events-none absolute top-3 left-3 z-20 gd-panel rounded px-3 py-1.5 flex items-center gap-3 text-[11px] text-[#cbd5e1]">
            <LegendItem color="#356c99" label="Propio" />
            <LegendItem color="#28724c" label="Aliado" />
            <LegendItem color="#333d4d" label="Neutral" />
            <LegendItem color="#7a3533" label="Rival" />
          </div>

          {/* Notificación breve del motor Rust/Lua */}
          {feedbackMsg && (
            <div
              role="status"
              className={`pointer-events-none absolute top-3 right-3 z-20 gd-panel rounded px-3 py-2 text-xs font-medium ${
                feedbackMsg.isError ? 'text-[#f28b82] border-[#d9534f]' : 'text-[#81e6ae] border-[#45b87a]'
              }`}
            >
              {feedbackMsg.text}
            </div>
          )}
        </section>

        {/* Inspector de Territorio estilo Godot Dock */}
        <aside className="w-80 lg:w-92 shrink-0 bg-[#1e242e] border-l border-[#323c4d] flex flex-col min-h-0">
          <div className="p-4 border-b border-[#323c4d] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <CountryFlag flag={targetMeta.flag} name={targetMeta.name} size="md" />
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-white truncate">
                    {targetState.name}
                  </h2>
                  <div className="text-[11px] text-[#9aa7b8] truncate">
                    {targetState.capital} · {STATUS_LABEL[targetState.status]}
                  </div>
                </div>
              </div>
              {!isOwned && (
                <div className="gd-inset rounded px-2.5 py-1 text-right shrink-0">
                  <div className="text-[10px] text-[#8d9bad]">Relación</div>
                  <div className="font-mono-tabular text-xs font-semibold text-white">
                    {targetState.relation}/100
                  </div>
                </div>
              )}
            </div>

            {/* Indicadores del país seleccionado */}
            <div className="grid grid-cols-3 gap-2">
              <MiniStat label="Economía" value={targetState.economy} color="#e0a43b" />
              <MiniStat label="Estabilidad" value={targetState.stability} color="#45b87a" />
              <MiniStat label="Defensa" value={targetState.defense} color="#5ca4df" />
            </div>
          </div>

          {/* Acciones contextuales ejecutadas en Rust + Lua */}
          <div className="p-4 flex-1 overflow-y-auto gd-scroll space-y-2.5">
            <div className="text-[11px] font-semibold text-[#9aa7b8]">
              {isOwned ? 'Gestión Interna (WASM + Lua)' : 'Diplomacia Regional (WASM + Lua)'}
            </div>

            {isOwned ? (
              <>
                <ActionBtn
                  icon={<Building2 className="w-4 h-4 text-[#e0a43b]" />}
                  title="Fomentar Industria"
                  desc="+8 Economía · +4 Influencia (Costo Lua)"
                  onClick={() => onPerformAction(targetState.id, 'invest_economy')}
                />
                <ActionBtn
                  icon={<Landmark className="w-4 h-4 text-[#45b87a]" />}
                  title="Programa Cívico"
                  desc="+10 Estabilidad · +5 Influencia"
                  onClick={() => onPerformAction(targetState.id, 'civic_program')}
                />
                <ActionBtn
                  icon={<Shield className="w-4 h-4 text-[#5ca4df]" />}
                  title="Reforzar Defensa"
                  desc="+10 Defensa nacional"
                  onClick={() => onPerformAction(targetState.id, 'reinforce_defense')}
                />
              </>
            ) : (
              <>
                <ActionBtn
                  icon={<Coins className="w-4 h-4 text-[#e0a43b]" />}
                  title="Acuerdo Comercial"
                  desc="-$60 · -8 Inf · Mejora relación y economía"
                  onClick={() => onPerformAction(targetState.id, 'trade_pact')}
                />
                <ActionBtn
                  icon={<Sparkles className="w-4 h-4 text-[#5ca4df]" />}
                  title="Cumbre Diplomática"
                  desc="-14 Influencia · Impulsa relación vecinal"
                  onClick={() => onPerformAction(targetState.id, 'diplomatic_pressure')}
                />
                {!isAlly && (
                  <ActionBtn
                    icon={<Handshake className="w-4 h-4 text-[#45b87a]" />}
                    title="Forjar Alianza"
                    desc="Req. Relación ≥ 65 · -18 Influencia"
                    disabled={targetState.relation < 65}
                    onClick={() => onPerformAction(targetState.id, 'form_alliance')}
                  />
                )}
                {isAlly && (
                  <ActionBtn
                    icon={<Flag className="w-4 h-4 text-[#f4c563]" />}
                    title="Integración Pacífica"
                    desc="Req. Relación ≥ 82 · -$150 · -25 Inf"
                    disabled={targetState.relation < 82}
                    onClick={() => onPerformAction(targetState.id, 'integrate_nation')}
                  />
                )}
              </>
            )}

            {/* Crónica reciente del motor */}
            <div className="pt-3 border-t border-[#323c4d] space-y-1.5">
              <div className="text-[11px] font-semibold text-[#9aa7b8]">Crónica de Campaña</div>
              <div className="gd-inset rounded p-2.5 space-y-1.5 max-h-36 overflow-y-auto gd-scroll">
                {snapshot.logs.slice(0, 5).map((entry, idx) => (
                  <p key={idx} className="text-[11px] text-[#c2cede] leading-snug">
                    {entry}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}

function HudMetric({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-7 h-7 rounded gd-inset flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="leading-tight">
        <div className="text-[10px] text-[#8d9bad]">{label}</div>
        <div className="font-mono-tabular text-xs font-semibold text-white whitespace-nowrap">
          {value}
          {sub && <span className="text-[10px] text-[#45b87a] ml-1">{sub}</span>}
        </div>
      </div>
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="w-2.5 h-2.5 rounded-[2px] inline-block" style={{ backgroundColor: color }} />
      <span>{label}</span>
    </span>
  );
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="gd-inset rounded p-2">
      <div className="text-[10px] text-[#8d9bad]">{label}</div>
      <div className="font-mono-tabular text-xs font-semibold text-white mt-0.5">{value}</div>
      <div className="w-full h-1 bg-[#11151c] rounded mt-1 overflow-hidden">
        <div className="h-full" style={{ width: `${value}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

function ActionBtn({
  icon,
  title,
  desc,
  disabled,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`w-full gd-btn rounded p-2.5 flex items-start gap-2.5 text-left ${
        disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
      }`}
    >
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div className="min-w-0">
        <div className="text-xs font-semibold text-white truncate">{title}</div>
        <div className="text-[11px] text-[#9aa7b8] leading-tight mt-0.5">{desc}</div>
      </div>
    </button>
  );
}

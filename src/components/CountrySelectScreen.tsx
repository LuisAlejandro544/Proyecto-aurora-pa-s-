/**
 * Pantalla dedicada de Selector de Países de Latinoamérica en formato horizontal.
 * Divide el espacio en lista filtrable por subregión (izquierda), mapa interactivo
 * (centro) e inspector técnico con estadísticas y rasgo único del país (derecha).
 */

import { useMemo, useState } from 'react';
import { ArrowLeft, Play, Search } from 'lucide-react';
import { PROJECTED_COUNTRIES, filterCountries } from '../game/latamData';
import type { LatamRegion } from '../game/types';
import { CountryFlag } from './CountryFlag';
import { LatamMapCanvas } from './LatamMapCanvas';
import { gameAudio } from '../game/audio';

interface CountrySelectScreenProps {
  selectedId: string;
  onSelect: (id: string) => void;
  onBack: () => void;
  onConfirmStart: (countryId: string) => void;
}

const REGIONS: LatamRegion[] = ['Todas', 'Norte y Centro', 'Caribe', 'Andina', 'Cono Sur'];

export function CountrySelectScreen({
  selectedId,
  onSelect,
  onBack,
  onConfirmStart,
}: CountrySelectScreenProps) {
  const [region, setRegion] = useState<LatamRegion>('Todas');
  const [search, setSearch] = useState('');

  const filtered = useMemo(
    () => filterCountries(PROJECTED_COUNTRIES, region, search),
    [region, search],
  );

  const selected = useMemo(
    () => PROJECTED_COUNTRIES.find((c) => c.id === selectedId) ?? PROJECTED_COUNTRIES[0],
    [selectedId],
  );

  return (
    <main className="w-full h-full flex flex-col bg-[#161a21] text-[#e6edf5] overflow-hidden select-none">
      {/* Barra superior del selector estilo motor Godot */}
      <header className="h-14 shrink-0 bg-[#1e242e] border-b border-[#323c4d] px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              gameAudio.playClick();
              onBack();
            }}
            className="gd-btn rounded px-3 py-1.5 text-xs font-medium text-[#e6edf5] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Menú
          </button>
          <h1 className="font-display text-lg font-bold text-white whitespace-nowrap">
            Selector de Países
          </h1>
        </div>

        {/* Filtros por subregión de Latinoamérica */}
        <div className="flex items-center gap-1 p-1 gd-inset rounded overflow-x-auto">
          {REGIONS.map((reg) => {
            const active = region === reg;
            return (
              <button
                key={reg}
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  setRegion(reg);
                }}
                className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#478cbf] text-white'
                    : 'text-[#9aa7b8] hover:text-white hover:bg-[#2a3342]'
                }`}
              >
                {reg}
              </button>
            );
          })}
        </div>

        {/* Buscador rápido */}
        <div className="relative w-52 shrink-0 hidden sm:block">
          <Search className="w-3.5 h-3.5 text-[#7d8b9e] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar país o capital..."
            aria-label="Buscar país o capital"
            className="w-full gd-inset rounded pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-[#6f7e91] focus:outline-none focus:border-[#5ca4df]"
          />
        </div>
      </header>

      {/* Cuerpo horizontal de 3 paneles */}
      <div className="flex-1 min-h-0 flex">
        {/* Lista de países (Izquierda) */}
        <aside className="w-64 lg:w-76 shrink-0 bg-[#1b2029] border-r border-[#323c4d] flex flex-col min-h-0">
          <div className="px-3.5 py-2 border-b border-[#2b3342] text-xs text-[#9aa7b8] flex items-center justify-between">
            <span>Naciones disponibles</span>
            <span className="font-mono-tabular">{filtered.length} / 20</span>
          </div>
          <div className="flex-1 overflow-y-auto gd-scroll p-2 space-y-1">
            {filtered.map((country) => {
              const isSelected = country.id === selected.id;
              return (
                <button
                  key={country.id}
                  type="button"
                  onClick={() => {
                    gameAudio.playClick();
                    onSelect(country.id);
                  }}
                  className={`w-full rounded px-2.5 py-2 flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer border ${
                    isSelected
                      ? 'bg-[#2c3c52] border-[#5ca4df] text-white'
                      : 'bg-transparent border-transparent hover:bg-[#242b37] text-[#cbd5e1]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CountryFlag flag={country.flag} name={country.name} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{country.name}</div>
                      <div className="text-[11px] text-[#8d9bad] truncate">{country.capital}</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono-tabular text-[#9aa7b8] shrink-0">
                    {country.difficulty}
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="p-4 text-xs text-center text-[#8d9bad]">
                No hay países que coincidan con la búsqueda.
              </div>
            )}
          </div>
        </aside>

        {/* Mapa interactivo de Latinoamérica (Centro) */}
        <section className="flex-1 min-w-0 relative">
          <LatamMapCanvas
            mode="selector"
            selectedId={selected.id}
            onSelectCountry={onSelect}
          />
        </section>

        {/* Inspector del país seleccionado (Derecha) */}
        <aside className="w-76 lg:w-88 shrink-0 bg-[#1e242e] border-l border-[#323c4d] flex flex-col justify-between min-h-0">
          <div className="p-4 overflow-y-auto gd-scroll space-y-4">
            {/* Encabezado del país */}
            <div className="flex items-center gap-3 pb-3 border-b border-[#323c4d]">
              <CountryFlag flag={selected.flag} name={selected.name} size="lg" />
              <div className="min-w-0">
                <h2 className="font-display text-xl font-bold text-white truncate">
                  {selected.name}
                </h2>
                <div className="text-xs text-[#9aa7b8]">
                  {selected.capital} · {selected.region}
                </div>
              </div>
            </div>

            {/* Datos demográficos y dificultad */}
            <div className="grid grid-cols-2 gap-2">
              <div className="gd-inset rounded p-2.5">
                <div className="text-[11px] text-[#8d9bad]">Población</div>
                <div className="font-mono-tabular text-sm font-semibold text-white">
                  {selected.population_m.toFixed(1)} M
                </div>
              </div>
              <div className="gd-inset rounded p-2.5">
                <div className="text-[11px] text-[#8d9bad]">Dificultad</div>
                <div className="font-mono-tabular text-sm font-semibold text-[#e0a43b]">
                  {selected.difficulty}
                </div>
              </div>
            </div>

            {/* Barras de atributos iniciales */}
            <div className="space-y-2.5">
              <StatBar label="Economía Base" value={selected.economy} color="#e0a43b" />
              <StatBar label="Estabilidad Social" value={selected.stability} color="#45b87a" />
              <StatBar label="Capacidad Defensiva" value={selected.defense} color="#5ca4df" />
            </div>

            {/* Rasgo estratégico nacional */}
            <div className="gd-inset rounded p-3 space-y-1">
              <div className="text-xs font-semibold text-[#5ca4df]">{selected.traitTitle}</div>
              <p className="text-xs text-[#b8c4d4] leading-relaxed">{selected.traitDesc}</p>
            </div>

            {/* Fronteras / Vecinos directos */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[#9aa7b8]">Fronteras y enlaces cercanos</div>
              <div className="flex flex-wrap gap-1.5">
                {selected.neighbors.map((nId) => {
                  const nb = PROJECTED_COUNTRIES.find((c) => c.id === nId);
                  if (!nb) return null;
                  return (
                    <button
                      key={nId}
                      type="button"
                      onClick={() => {
                        gameAudio.playClick();
                        onSelect(nb.id);
                      }}
                      className="gd-btn rounded px-2 py-1 text-[11px] text-[#dce5f2] cursor-pointer"
                    >
                      {nb.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Botón de confirmación */}
          <div className="p-4 border-t border-[#323c4d] bg-[#1a2029]">
            <button
              type="button"
              data-start="true"
              onClick={() => {
                gameAudio.playClick();
                onConfirmStart(selected.id);
              }}
              className="w-full gd-btn-primary rounded px-4 py-3 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              Comenzar con {selected.name}
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#b8c4d4]">{label}</span>
        <span className="font-mono-tabular font-semibold text-white">{value}/100</span>
      </div>
      <div className="w-full h-2 gd-inset rounded overflow-hidden">
        <div
          className="h-full rounded-sm transition-all duration-200"
          style={{ width: `${value}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

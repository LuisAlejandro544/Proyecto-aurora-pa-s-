/**
 * Pantalla principal (Menú de Título) en formato horizontal.
 * Presenta el arte clave de Latinoamérica, el emblema del juego y accesos directos
 * a Iniciar Campaña, Selector de Países y Visor de Scripts Lua.
 */

import { useEffect, useState } from 'react';
import { Code2, Globe2, Play } from 'lucide-react';
import { gameAudio } from '../game/audio';

interface TitleScreenProps {
  selectedCountryName: string;
  onQuickStart: () => void;
  onOpenSelector: () => void;
  onOpenLuaModal: () => void;
}

export function TitleScreen({
  selectedCountryName,
  onQuickStart,
  onOpenSelector,
  onOpenLuaModal,
}: TitleScreenProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        gameAudio.playClick();
        onQuickStart();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onQuickStart]);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#121720] text-[#e6edf5] select-none flex flex-col justify-between">
      {/* Arte de fondo 16:9 con espacio negativo calmo a la izquierda */}
      {!imgError ? (
        <img
          src="/src/assets/images/title_bg_1796154080442.jpg"
          alt="Vista cartográfica nocturna de Latinoamérica"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-90 pointer-events-none"
        />
      ) : (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 70% 45%, #1e334d 0%, #141c28 55%, #0e131b 100%)',
          }}
        />
      )}

      {/* Scrim lateral izquierdo para garantizar contraste AA del menú */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(16,21,29,0.94) 0%, rgba(16,21,29,0.78) 42%, rgba(16,21,29,0.18) 100%)',
        }}
      />

      {/* Contenedor horizontal principal */}
      <div className="relative z-10 flex-1 flex items-center px-8 md:px-14 lg:px-20">
        <div className="w-full max-w-md space-y-7">
          {/* Emblema SVG + Título */}
          <div className="space-y-3">
            <div className="flex items-center gap-3.5">
              <svg viewBox="0 0 48 48" className="w-11 h-11 shrink-0" aria-hidden="true">
                <rect x="3" y="3" width="42" height="42" rx="8" fill="#1e2736" stroke="#5ca4df" strokeWidth="2" />
                <path d="M24 9 L29 20 L39 24 L29 28 L24 39 L19 28 L9 24 L19 20 Z" fill="#5ca4df" />
                <circle cx="24" cy="24" r="3.5" fill="#e0a43b" />
              </svg>
              <div>
                <h1 className="font-display text-4xl lg:text-5xl font-bold tracking-tight text-white leading-none">
                  Soberanía Latam
                </h1>
                <p className="text-sm text-[#a6b5c8] mt-1.5">
                  Estrategia geopolítica continental en tiempo de turnos
                </p>
              </div>
            </div>
          </div>

          {/* Panel estilo Godot con los botones principales */}
          <div className="gd-panel rounded-md p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-[#9aa7b8] pb-2 border-b border-[#333d4d]">
              <span>Nación preparada</span>
              <span className="font-semibold text-[#e6edf5]">{selectedCountryName}</span>
            </div>

            <button
              type="button"
              data-start="true"
              onClick={() => {
                gameAudio.playClick();
                onQuickStart();
              }}
              className="w-full gd-btn-primary rounded px-4 py-3 flex items-center justify-between text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Play className="w-4 h-4 fill-current" />
                Iniciar Campaña
              </span>
              <span className="font-mono-tabular text-xs opacity-85">Enter</span>
            </button>

            <button
              type="button"
              onClick={() => {
                gameAudio.playClick();
                onOpenSelector();
              }}
              className="w-full gd-btn rounded px-4 py-2.5 flex items-center justify-between text-sm font-medium text-[#e6edf5] whitespace-nowrap cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Globe2 className="w-4 h-4 text-[#5ca4df]" />
                Selector de Países
              </span>
              <span className="font-mono-tabular text-xs text-[#9aa7b8]">20 naciones</span>
            </button>

            <button
              type="button"
              onClick={() => {
                gameAudio.playClick();
                onOpenLuaModal();
              }}
              className="w-full gd-btn rounded px-4 py-2.5 flex items-center justify-between text-sm font-medium text-[#e6edf5] whitespace-nowrap cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Code2 className="w-4 h-4 text-[#e0a43b]" />
                Scripts Lua y Reglas
              </span>
              <span className="font-mono-tabular text-xs text-[#9aa7b8]">WASM + Lua</span>
            </button>
          </div>
        </div>
      </div>

      {/* Línea plana inferior de controles */}
      <footer className="relative z-10 px-8 md:px-14 lg:px-20 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#9aa7b8]">
        <span>Clic País Seleccionar · Arrastrar Mover Mapa · Rueda Zoom · Espacio Siguiente Turno · Esc Pausa</span>
        <span className="font-mono-tabular text-[#7d8b9e]">Rust 1.100.1 · Piccolo Lua VM</span>
      </footer>
    </main>
  );
}

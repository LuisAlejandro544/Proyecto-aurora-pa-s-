/**
 * Pantalla de carga inicial estilo motor Godot.
 * Muestra el emblema cartográfico, el progreso de inicialización del binario Rust WebAssembly,
 * la compilación de reglas Lua en la VM Piccolo y el grafo territorial de Latinoamérica.
 */

import { useEffect, useState } from 'react';
import { ensureWasmInitialized } from '../game/wasmBridge';

interface BootScreenProps {
  onComplete: () => void;
  autostart: boolean;
}

const BOOT_STAGES = [
  { pct: 22, label: 'Cargando módulo WebAssembly (Rust 1.100.1)...' },
  { pct: 54, label: 'Iniciando máquina virtual Lua (Piccolo VM)...' },
  { pct: 82, label: 'Proyectando cartografía de 20 países de Latinoamérica...' },
  { pct: 100, label: 'Motor táctico listo para ejecución' },
];

export function BootScreen({ onComplete, autostart }: BootScreenProps) {
  const [stageIndex, setStageIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function bootSequence() {
      try {
        setStageIndex(0);
        await ensureWasmInitialized();
        if (cancelled) return;

        if (autostart) {
          setStageIndex(3);
          onComplete();
          return;
        }

        await new Promise((r) => setTimeout(r, 220));
        if (cancelled) return;
        setStageIndex(1);

        await new Promise((r) => setTimeout(r, 240));
        if (cancelled) return;
        setStageIndex(2);

        await new Promise((r) => setTimeout(r, 240));
        if (cancelled) return;
        setStageIndex(3);

        await new Promise((r) => setTimeout(r, 200));
        if (!cancelled) onComplete();
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Error al iniciar el motor WebAssembly');
        }
      }
    }

    void bootSequence();
    return () => {
      cancelled = true;
    };
  }, [autostart, onComplete]);

  const stage = BOOT_STAGES[stageIndex];

  return (
    <main className="relative w-full h-full flex items-center justify-center bg-[#13171e] text-[#e6edf5] select-none px-6">
      {/* Rejilla sutil de editor */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, #2a3342 1px, transparent 1px), linear-gradient(to bottom, #2a3342 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="relative z-10 w-full max-w-lg gd-panel rounded-md p-8 flex flex-col items-center text-center gap-6">
        {/* Emblema geométrico estilo motor */}
        <svg viewBox="0 0 88 88" className="w-20 h-20" aria-hidden="true">
          <rect x="6" y="6" width="76" height="76" rx="14" fill="#1b222d" stroke="#478cbf" strokeWidth="2.5" />
          <circle cx="44" cy="44" r="24" fill="none" stroke="#394659" strokeWidth="1.5" strokeDasharray="4 3" />
          <path d="M44 16 L51 37 L72 44 L51 51 L44 72 L37 51 L16 44 L37 37 Z" fill="#478cbf" opacity="0.9" />
          <circle cx="44" cy="44" r="6" fill="#e0a43b" />
        </svg>

        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-tight text-white">
            Soberanía Latam
          </h1>
          <p className="text-xs font-mono-tabular text-[#9aa7b8]">
            Rust WebAssembly · Lua Scripting Engine · Mapa de Latinoamérica
          </p>
        </div>

        {errorMsg ? (
          <div className="w-full gd-inset rounded p-4 text-sm text-[#f28b82]">
            {errorMsg}
          </div>
        ) : (
          <div className="w-full space-y-2.5">
            <div className="w-full h-3.5 gd-inset rounded overflow-hidden p-0.5">
              <div
                className="h-full bg-[#478cbf] rounded-sm transition-all duration-200 ease-out"
                style={{ width: `${stage.pct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[#9aa7b8] font-mono-tabular">
              <span className="truncate">{stage.label}</span>
              <span className="shrink-0 ml-3 text-[#e6edf5]">{stage.pct}%</span>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

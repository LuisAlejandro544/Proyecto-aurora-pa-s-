/**
 * Componente raíz de Soberanía Latam.
 * Coordina la máquina de estados de pantallas (Carga -> Título -> Selector de Países -> Juego),
 * el ciclo de vida de la instancia Rust WebAssembly + Lua (`CampaignRuntime`),
 * los modales (Pausa, Eventos, Consola Lua, Victoria/Derrota) y el soporte `?autostart=1`.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BootScreen } from './components/BootScreen';
import { TitleScreen } from './components/TitleScreen';
import { CountrySelectScreen } from './components/CountrySelectScreen';
import { GameplayScreen } from './components/GameplayScreen';
import { EventModal, LuaConsoleModal, OutcomeModal, PauseModal } from './components/Modals';
import { PROJECTED_COUNTRIES } from './game/latamData';
import { CampaignRuntime, getDefaultLuaRules } from './game/wasmBridge';
import type { CountryActionId, GameSnapshot, ScreenMode } from './game/types';
import { gameAudio } from './game/audio';

export default function App() {
  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [screen, setScreen] = useState<ScreenMode>('boot');
  const [chosenStartCountry, setChosenStartCountry] = useState<string>('BRA');
  const [selectedMapCountry, setSelectedMapCountry] = useState<string>('BRA');
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [paused, setPaused] = useState(false);
  const [luaModalOpen, setLuaModalOpen] = useState(false);
  const [customLuaScript, setCustomLuaScript] = useState<string>(() => getDefaultLuaRules());
  const [muted, setMuted] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; isError: boolean } | null>(null);

  const runtimeRef = useRef<CampaignRuntime | null>(null);

  // Sincronizar estado visible en document.body.dataset.state para accesibilidad y verificación
  useEffect(() => {
    if (screen === 'boot') {
      document.body.dataset.state = 'booting';
    } else if (screen === 'title') {
      document.body.dataset.state = 'title';
    } else if (screen === 'country_select') {
      document.body.dataset.state = 'country_select';
    } else if (snapshot && snapshot.outcome !== 'playing') {
      document.body.dataset.state = 'gameover';
    } else if (paused) {
      document.body.dataset.state = 'paused';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [paused, screen, snapshot]);

  // Limpiar instancia WASM al desmontar
  useEffect(() => {
    return () => {
      runtimeRef.current?.dispose();
      runtimeRef.current = null;
    };
  }, []);

  const showFeedback = useCallback((text: string, isError: boolean) => {
    setFeedbackMsg({ text, isError });
    window.setTimeout(() => {
      setFeedbackMsg((curr) => (curr?.text === text ? null : curr));
    }, 2800);
  }, []);

  const startCampaign = useCallback(
    async (countryId: string) => {
      try {
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        runtimeRef.current?.dispose();
        const rt = await CampaignRuntime.create(countryId, customLuaScript);
        runtimeRef.current = rt;
        setChosenStartCountry(countryId);
        setSelectedMapCountry(countryId);
        setSnapshot(rt.getSnapshot());
        setPaused(false);
        setScreen('playing');
      } catch (err) {
        showFeedback(err instanceof Error ? err.message : 'No se pudo iniciar la campaña', true);
      }
    },
    [customLuaScript, showFeedback],
  );

  const handleBootComplete = useCallback(() => {
    if (autostart) {
      void startCampaign('BRA');
    } else {
      setScreen('title');
    }
  }, [autostart, startCampaign]);

  const handlePerformAction = useCallback(
    (targetId: string, actionId: CountryActionId) => {
      const rt = runtimeRef.current;
      if (!rt) return;
      try {
        const next = rt.performAction(targetId, actionId);
        setSnapshot(next);
        gameAudio.playAction(
          actionId === 'invest_economy' || actionId === 'civic_program' || actionId === 'reinforce_defense'
            ? 'economy'
            : 'diplomacy',
        );
        if (next.outcome === 'victory') {
          gameAudio.playVictory();
        }
        showFeedback(next.logs[0] ?? 'Acción ejecutada en WASM', false);
      } catch (err) {
        gameAudio.playAction('error');
        showFeedback(err instanceof Error ? err.message : String(err), true);
      }
    },
    [showFeedback],
  );

  const handleAdvanceTurn = useCallback(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    try {
      const next = rt.advanceTurn();
      setSnapshot(next);
      gameAudio.playTurnAdvance();
      if (next.outcome === 'victory') {
        gameAudio.playVictory();
      }
    } catch (err) {
      gameAudio.playAction('error');
      showFeedback(err instanceof Error ? err.message : String(err), true);
    }
  }, [showFeedback]);

  const handleResolveEvent = useCallback(
    (choiceIdx: number) => {
      const rt = runtimeRef.current;
      if (!rt) return;
      try {
        const next = rt.resolveEvent(choiceIdx);
        setSnapshot(next);
        if (next.outcome === 'victory') {
          gameAudio.playVictory();
        }
        showFeedback(next.logs[0] ?? 'Evento resuelto', false);
      } catch (err) {
        showFeedback(err instanceof Error ? err.message : String(err), true);
      }
    },
    [showFeedback],
  );

  const handleApplyLuaScript = useCallback(
    (script: string) => {
      setCustomLuaScript(script);
      const rt = runtimeRef.current;
      if (!rt) {
        return { ok: true, message: 'Script guardado; se aplicará al iniciar la campaña.' };
      }
      try {
        const next = rt.loadLuaRules(script);
        setSnapshot(next);
        return { ok: true, message: 'Script Lua compilado y recargado en WebAssembly.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : String(err) };
      }
    },
    [],
  );

  const handleEvalLua = useCallback((expr: string) => {
    const rt = runtimeRef.current;
    if (!rt) return 'Inicia una campaña para evaluar expresiones en vivo.';
    try {
      return rt.evalLuaExpression(expr);
    } catch (err) {
      return err instanceof Error ? err.message : String(err);
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      gameAudio.setMuted(next);
      return next;
    });
  }, []);

  const chosenCountryName =
    PROJECTED_COUNTRIES.find((c) => c.id === chosenStartCountry)?.name ?? 'Brasil';

  return (
    <div className="w-screen h-screen overflow-hidden relative bg-[#13171e]">
      {screen === 'boot' && (
        <BootScreen autostart={autostart} onComplete={handleBootComplete} />
      )}

      {screen === 'title' && (
        <TitleScreen
          selectedCountryName={chosenCountryName}
          onQuickStart={() => void startCampaign(chosenStartCountry)}
          onOpenSelector={() => setScreen('country_select')}
          onOpenLuaModal={() => setLuaModalOpen(true)}
        />
      )}

      {screen === 'country_select' && (
        <CountrySelectScreen
          selectedId={chosenStartCountry}
          onSelect={(id) => setChosenStartCountry(id)}
          onBack={() => setScreen('title')}
          onConfirmStart={(id) => void startCampaign(id)}
        />
      )}

      {screen === 'playing' && snapshot && (
        <GameplayScreen
          snapshot={snapshot}
          selectedCountryId={selectedMapCountry}
          feedbackMsg={feedbackMsg}
          muted={muted}
          onSelectCountry={setSelectedMapCountry}
          onPerformAction={handlePerformAction}
          onAdvanceTurn={handleAdvanceTurn}
          onOpenLuaModal={() => setLuaModalOpen(true)}
          onOpenPause={() => setPaused(true)}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'playing' && paused && (
        <PauseModal
          onResume={() => setPaused(false)}
          onRestart={() => void startCampaign(chosenStartCountry)}
          onChangeCountry={() => {
            setPaused(false);
            setScreen('country_select');
          }}
          onTitle={() => {
            setPaused(false);
            setScreen('title');
          }}
        />
      )}

      {screen === 'playing' && snapshot?.active_event && !paused && snapshot.outcome === 'playing' && (
        <EventModal event={snapshot.active_event} onChoose={handleResolveEvent} />
      )}

      {screen === 'playing' && snapshot && snapshot.outcome !== 'playing' && (
        <OutcomeModal
          snapshot={snapshot}
          onPlayAgain={() => void startCampaign(chosenStartCountry)}
          onSelectCountry={() => setScreen('country_select')}
        />
      )}

      {luaModalOpen && (
        <LuaConsoleModal
          initialScript={runtimeRef.current ? runtimeRef.current.getLuaScript() : customLuaScript}
          onApplyScript={handleApplyLuaScript}
          onEvalExpression={runtimeRef.current ? handleEvalLua : undefined}
          onClose={() => setLuaModalOpen(false)}
        />
      )}
    </div>
  );
}

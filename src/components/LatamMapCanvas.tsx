/**
 * Lienzo interactivo Canvas2D del mapa de Latinoamérica.
 *
 * Propósito del archivo:
 * - Renderizar los 20 países de Latinoamérica con cuadrícula cartográfica, fronteras,
 *   enlaces diplomáticos entre aliados/vecinos y marcadores de capitales.
 * - Soportar arrastre (pan), rueda de zoom y botones de enfoque regional sin bloquear React.
 * - Detectar hover y clic mediante `hitTestCountry` en coordenadas del mapa.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Compass, Minus, Plus, RotateCcw } from 'lucide-react';
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  PROJECTED_COUNTRIES,
  hitTestCountry,
} from '../game/latamData';
import type { CountryState, DiplomaticStatus, ProjectedCountry } from '../game/types';
import { gameAudio } from '../game/audio';

interface CameraState {
  scale: number;
  offsetX: number;
  offsetY: number;
}

interface LatamMapCanvasProps {
  mode: 'selector' | 'playing';
  selectedId: string;
  playerId?: string;
  countriesState?: CountryState[];
  onSelectCountry: (id: string) => void;
}

const STATUS_COLORS: Record<DiplomaticStatus, { fill: string; hover: string; stroke: string; label: string }> = {
  owned: { fill: '#356c99', hover: '#4483b8', stroke: '#7ec0f5', label: 'Propio' },
  ally: { fill: '#28724c', hover: '#338f60', stroke: '#6ae0a1', label: 'Aliado' },
  neutral: { fill: '#333d4d', hover: '#425066', stroke: '#5d6e87', label: 'Neutral' },
  rival: { fill: '#7a3533', hover: '#96423f', stroke: '#e07b77', label: 'Rival' },
};

const REGION_PRESETS: Array<{ label: string; centerX: number; centerY: number; zoomMultiplier: number }> = [
  { label: 'Todo', centerX: MAP_WIDTH * 0.52, centerY: MAP_HEIGHT * 0.5, zoomMultiplier: 1.0 },
  { label: 'Centro/Caribe', centerX: 315, centerY: 225, zoomMultiplier: 2.05 },
  { label: 'Andina', centerX: 525, centerY: 475, zoomMultiplier: 1.75 },
  { label: 'Cono Sur', centerX: 605, centerY: 715, zoomMultiplier: 1.55 },
];

export function LatamMapCanvas({
  mode,
  selectedId,
  playerId,
  countriesState,
  onSelectCountry,
}: LatamMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [viewport, setViewport] = useState({ width: 800, height: 600 });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);

  const cameraRef = useRef<CameraState>({ scale: 0.55, offsetX: 160, offsetY: 16 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number; moved: boolean }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    moved: false,
  });

  const computeFitCamera = useCallback(
    (w: number, h: number, centerX = MAP_WIDTH * 0.49, centerY = MAP_HEIGHT * 0.5, zoomMult = 1.0): CameraState => {
      const baseScale = Math.min((w - 56) / MAP_WIDTH, (h - 56) / MAP_HEIGHT);
      const scale = Math.max(0.32, Math.min(2.6, baseScale * zoomMult));
      return {
        scale,
        offsetX: w / 2 - centerX * scale,
        offsetY: h / 2 - centerY * scale,
      };
    },
    [],
  );

  // Mantener tamaño exacto del lienzo con ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewport((prev) => {
          const next = { width: Math.round(rect.width), height: Math.round(rect.height) };
          if (prev.width === 800 && prev.height === 600) {
            cameraRef.current = computeFitCamera(next.width, next.height);
          }
          return next;
        });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [computeFitCamera]);

  const drawMap = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const { width, height } = viewport;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Fondo oceánico profundo
    ctx.fillStyle = '#121923';
    ctx.fillRect(0, 0, width, height);

    const cam = cameraRef.current;
    ctx.save();
    ctx.translate(cam.offsetX, cam.offsetY);
    ctx.scale(cam.scale, cam.scale);

    // Retícula cartográfica sutil
    ctx.strokeStyle = 'rgba(71, 140, 191, 0.11)';
    ctx.lineWidth = 1 / cam.scale;
    for (let gx = 0; gx <= MAP_WIDTH; gx += 110) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, MAP_HEIGHT);
      ctx.stroke();
    }
    for (let gy = 0; gy <= MAP_HEIGHT; gy += 110) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(MAP_WIDTH, gy);
      ctx.stroke();
    }

    const stateMap = new Map<string, CountryState>();
    if (countriesState) {
      for (const cs of countriesState) stateMap.set(cs.id, cs);
    }

    // Arcos diplomáticos desde el país del jugador hacia aliados o vecinos del seleccionado
    const selectedCountry = PROJECTED_COUNTRIES.find((c) => c.id === selectedId);
    if (mode === 'playing' && playerId) {
      const playerProj = PROJECTED_COUNTRIES.find((c) => c.id === playerId);
      if (playerProj) {
        for (const c of PROJECTED_COUNTRIES) {
          const st = stateMap.get(c.id);
          if (st && (st.status === 'ally' || (st.status === 'owned' && c.id !== playerId))) {
            ctx.beginPath();
            ctx.moveTo(playerProj.capitalPoint[0], playerProj.capitalPoint[1]);
            const mx = (playerProj.capitalPoint[0] + c.capitalPoint[0]) / 2;
            const my = (playerProj.capitalPoint[1] + c.capitalPoint[1]) / 2 - 28;
            ctx.quadraticCurveTo(mx, my, c.capitalPoint[0], c.capitalPoint[1]);
            ctx.strokeStyle =
              st.status === 'owned' ? 'rgba(126, 192, 245, 0.45)' : 'rgba(106, 224, 161, 0.35)';
            ctx.lineWidth = 2 / cam.scale;
            ctx.setLineDash([6 / cam.scale, 5 / cam.scale]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      }
    } else if (mode === 'selector' && selectedCountry) {
      for (const nId of selectedCountry.neighbors) {
        const nb = PROJECTED_COUNTRIES.find((c) => c.id === nId);
        if (!nb) continue;
        ctx.beginPath();
        ctx.moveTo(selectedCountry.capitalPoint[0], selectedCountry.capitalPoint[1]);
        ctx.lineTo(nb.capitalPoint[0], nb.capitalPoint[1]);
        ctx.strokeStyle = 'rgba(224, 164, 59, 0.4)';
        ctx.lineWidth = 1.8 / cam.scale;
        ctx.setLineDash([5 / cam.scale, 4 / cam.scale]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Dibujar polígonos nacionales
    const drawPoly = (poly: Array<[number, number]>) => {
      if (poly.length === 0) return;
      ctx.beginPath();
      ctx.moveTo(poly[0][0], poly[0][1]);
      for (let i = 1; i < poly.length; i++) {
        ctx.lineTo(poly[i][0], poly[i][1]);
      }
      ctx.closePath();
    };

    for (const country of PROJECTED_COUNTRIES) {
      const isSelected = country.id === selectedId;
      const isHovered = country.id === hoveredId;
      const st = stateMap.get(country.id);

      let fill = '#333d4d';
      let stroke = '#5a6a82';

      if (mode === 'playing' && st) {
        const palette = STATUS_COLORS[st.status];
        fill = isHovered || isSelected ? palette.hover : palette.fill;
        stroke = palette.stroke;
      } else {
        if (isSelected) {
          fill = '#3b79a8';
          stroke = '#8cd0ff';
        } else if (isHovered) {
          fill = '#435166';
          stroke = '#8aa0bd';
        }
      }

      drawPoly(country.points);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = (isSelected ? 3.2 : isHovered ? 2.2 : 1.2) / cam.scale;
      ctx.strokeStyle = isSelected ? '#f4c563' : stroke;
      ctx.stroke();

      for (const extra of country.extraPoints) {
        drawPoly(extra);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Dibujar capitales y etiquetas limpias sin solapamiento excesivo
    for (const country of PROJECTED_COUNTRIES) {
      const isSelected = country.id === selectedId;
      const isHovered = country.id === hoveredId;
      const [cx, cy] = country.capitalPoint;

      if (isSelected) {
        ctx.beginPath();
        ctx.arc(cx, cy, 9 / cam.scale, 0, Math.PI * 2);
        ctx.strokeStyle = '#f4c563';
        ctx.lineWidth = 2 / cam.scale;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(cx, cy, (isSelected ? 4.4 : 3) / cam.scale, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#f4c563' : '#e6edf5';
      ctx.fill();

      const majorIds = new Set(['MEX', 'COL', 'VEN', 'PER', 'BRA', 'BOL', 'ARG', 'CHL', 'CUB']);
      if (isSelected || isHovered || cam.scale >= 1.05 || majorIds.has(country.id)) {
        const [lx, ly] = country.centroid;
        const fontSize = Math.max(9.5, Math.min(13, 11 / cam.scale));
        ctx.font = `${isSelected ? '700' : '600'} ${fontSize}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3 / cam.scale;
        ctx.strokeStyle = 'rgba(13, 18, 26, 0.92)';
        ctx.strokeText(country.id, lx, ly);
        ctx.fillStyle = isSelected ? '#f8dca0' : '#dbe5f0';
        ctx.fillText(country.id, lx, ly);
      }
    }

    ctx.restore();
    ctx.restore();
  }, [countriesState, hoveredId, mode, playerId, selectedId, viewport]);

  useEffect(() => {
    drawMap();
  }, [drawMap]);

  const screenToMap = (clientX: number, clientY: number): [number, number] | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cam = cameraRef.current;
    return [(sx - cam.offsetX) / cam.scale, (sy - cam.offsetY) / cam.scale];
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: cameraRef.current.offsetX,
      origY: cameraRef.current.offsetY,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;

    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 4) {
        dragRef.current.moved = true;
      }
      cameraRef.current = {
        ...cameraRef.current,
        offsetX: dragRef.current.origX + dx,
        offsetY: dragRef.current.origY + dy,
      };
      drawMap();
      return;
    }

    const pt = screenToMap(e.clientX, e.clientY);
    if (!pt) return;
    const hit = hitTestCountry(pt[0], pt[1]);
    setHoveredId(hit?.id ?? null);
    setTooltipPos(hit ? { x: relX, y: relY } : null);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!wasMoved) {
      const pt = screenToMap(e.clientX, e.clientY);
      if (!pt) return;
      const hit = hitTestCountry(pt[0], pt[1]);
      if (hit) {
        gameAudio.playClick();
        onSelectCountry(hit.id);
      }
    }
  };

  const applyZoom = (factor: number) => {
    const cam = cameraRef.current;
    const nextScale = Math.max(0.32, Math.min(2.8, cam.scale * factor));
    const cx = viewport.width / 2;
    const cy = viewport.height / 2;
    const mapX = (cx - cam.offsetX) / cam.scale;
    const mapY = (cy - cam.offsetY) / cam.scale;
    cameraRef.current = {
      scale: nextScale,
      offsetX: cx - mapX * nextScale,
      offsetY: cy - mapY * nextScale,
    };
    drawMap();
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    applyZoom(factor);
  };

  const hoveredProj: ProjectedCountry | undefined = hoveredId
    ? PROJECTED_COUNTRIES.find((c) => c.id === hoveredId)
    : undefined;
  const hoveredState = hoveredId ? countriesState?.find((c) => c.id === hoveredId) : undefined;

  return (
    <div
      ref={containerRef}
      data-testid="latam-map-container"
      className="relative w-full h-full overflow-hidden bg-[#121923] select-none"
    >
      <canvas
        ref={canvasRef}
        data-testid="latam-map-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          dragRef.current.active = false;
          setHoveredId(null);
          setTooltipPos(null);
        }}
        onWheel={handleWheel}
        className="block w-full h-full cursor-grab active:cursor-grabbing touch-none"
      />

      {/* Controles de cámara y enfoque rápido en esquina inferior izquierda */}
      <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-1.5">
        <div className="gd-panel rounded flex items-center p-1 gap-1">
          <button
            type="button"
            onClick={() => applyZoom(1.22)}
            aria-label="Acercar mapa"
            className="gd-btn rounded p-1.5 text-[#e6edf5] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => applyZoom(0.82)}
            aria-label="Alejar mapa"
            className="gd-btn rounded p-1.5 text-[#e6edf5] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              cameraRef.current = computeFitCamera(viewport.width, viewport.height);
              drawMap();
            }}
            aria-label="Centrar mapa completo"
            className="gd-btn rounded p-1.5 text-[#e6edf5] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="gd-panel rounded flex items-center p-1 gap-1">
          <Compass className="w-3.5 h-3.5 text-[#5ca4df] mx-1.5 shrink-0" aria-hidden="true" />
          {REGION_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                cameraRef.current = computeFitCamera(
                  viewport.width,
                  viewport.height,
                  preset.centerX,
                  preset.centerY,
                  preset.zoomMultiplier,
                );
                drawMap();
              }}
              className="px-2 py-1 rounded text-[11px] font-medium text-[#c5d1e0] hover:bg-[#343e4f] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tooltip flotante no bloqueante al pasar el cursor por un país */}
      {hoveredProj && tooltipPos && (
        <div
          className="pointer-events-none absolute z-30 gd-panel rounded px-3 py-2 text-xs shadow-lg max-w-[210px]"
          style={{
            left: Math.min(viewport.width - 190, Math.max(12, tooltipPos.x + 14)),
            top: Math.min(viewport.height - 80, Math.max(12, tooltipPos.y + 14)),
          }}
        >
          <div className="font-semibold text-white">{hoveredProj.name}</div>
          <div className="text-[11px] text-[#9aa7b8] flex items-center gap-1.5 mt-0.5">
            <span>{hoveredProj.capital}</span>
            {hoveredState && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#5ca4df]">{STATUS_COLORS[hoveredState.status].label}</span>
              </>
            )}
          </div>
          {hoveredState && (
            <div className="font-mono-tabular text-[11px] text-[#c7d2e0] mt-1">
              Econ {hoveredState.economy} · Def {hoveredState.defense} · Rel {hoveredState.relation}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

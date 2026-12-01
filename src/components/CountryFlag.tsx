/**
 * Componente SVG reutilizable que dibuja la bandera emblemática de cada uno
 * de los 20 países de Latinoamérica en formato compacto y nítido.
 */

import type { FlagPattern } from '../game/types';

interface CountryFlagProps {
  flag: FlagPattern;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CountryFlag({ flag, name, size = 'md' }: CountryFlagProps) {
  const dims =
    size === 'sm'
      ? 'w-7 h-5'
      : size === 'lg'
        ? 'w-14 h-9'
        : 'w-10 h-7';

  return (
    <svg
      viewBox="0 0 36 24"
      className={`${dims} shrink-0 rounded-[3px] border border-white/15 shadow-sm`}
      role="img"
      aria-label={`Bandera de ${name}`}
    >
      {flag.layout === 'horizontal' &&
        flag.colors.map((color, idx) => {
          const h = 24 / flag.colors.length;
          return <rect key={idx} x={0} y={idx * h} width={36} height={h + 0.2} fill={color} />;
        })}

      {flag.layout === 'vertical' &&
        flag.colors.map((color, idx) => {
          const w = 36 / flag.colors.length;
          return <rect key={idx} x={idx * w} y={0} width={w + 0.2} height={24} fill={color} />;
        })}

      {flag.layout === 'cuba' && (
        <>
          <rect x={0} y={0} width={36} height={4.8} fill="#1d4ed8" />
          <rect x={0} y={4.8} width={36} height={4.8} fill="#f8fafc" />
          <rect x={0} y={9.6} width={36} height={4.8} fill="#1d4ed8" />
          <rect x={0} y={14.4} width={36} height={4.8} fill="#f8fafc" />
          <rect x={0} y={19.2} width={36} height={4.8} fill="#1d4ed8" />
          <polygon points="0,0 16,12 0,24" fill="#dc2626" />
          <circle cx={5.5} cy={12} r={2.2} fill="#f8fafc" />
        </>
      )}

      {flag.layout === 'chile' && (
        <>
          <rect x={0} y={0} width={36} height={12} fill="#f8fafc" />
          <rect x={0} y={12} width={36} height={12} fill="#dc2626" />
          <rect x={0} y={0} width={14} height={12} fill="#1d4ed8" />
          <circle cx={7} cy={6} r={2.3} fill="#f8fafc" />
        </>
      )}

      {flag.layout === 'brazil' && (
        <>
          <rect x={0} y={0} width={36} height={24} fill="#15803d" />
          <polygon points="18,3 32,12 18,21 4,12" fill="#eab308" />
          <circle cx={18} cy={12} r={4.5} fill="#1e3a8a" />
        </>
      )}

      {flag.accent && flag.layout !== 'brazil' && (
        <circle cx={18} cy={12} r={2.3} fill={flag.accent} opacity={0.92} />
      )}
    </svg>
  );
}

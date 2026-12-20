import React, { useId } from 'react';
import { ItemRarity } from '../shared/gameData';

interface RarityEmblemProps {
  rarity: ItemRarity;
  size?: number;
  showLabel?: boolean;
}

export const RARITY_COLORS: Record<
  ItemRarity,
  { bg: string; border: string; text: string; fill: string }
> = {
  Zwykły: {
    bg: 'bg-slate-100',
    border: 'border-slate-400',
    text: 'text-slate-700',
    fill: '#64748b',
  },
  Rzadki: {
    bg: 'bg-sky-50',
    border: 'border-sky-500',
    text: 'text-sky-800',
    fill: '#0284c7',
  },
  'Bardzo Rzadki': {
    bg: 'bg-indigo-50',
    border: 'border-indigo-600',
    text: 'text-indigo-800',
    fill: '#4f46e5',
  },
  Epicki: {
    bg: 'bg-fuchsia-50',
    border: 'border-fuchsia-600',
    text: 'text-fuchsia-800',
    fill: '#c026d3',
  },
  Mityczny: {
    bg: 'bg-rose-50',
    border: 'border-rose-600',
    text: 'text-rose-800',
    fill: '#e11d48',
  },
  Legendarny: {
    bg: 'bg-amber-50',
    border: 'border-amber-500',
    text: 'text-amber-800',
    fill: '#d97706',
  },
  Hiperskin: {
    bg: 'bg-cyan-50',
    border: 'border-cyan-500',
    text: 'text-violet-900',
    fill: '#7c3aed',
  },
};

const INK = '#0f172a';

export const RarityEmblem: React.FC<RarityEmblemProps> = ({
  rarity,
  size = 20,
  showLabel = true,
}) => {
  const palette = RARITY_COLORS[rarity] || RARITY_COLORS['Zwykły'];
  const uid = useId();

  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold ${palette.text}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        className="shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${uid}-g`} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            {rarity === 'Zwykły' && (
              <>
                <stop offset="0%" stopColor="#f8fafc" />
                <stop offset="100%" stopColor="#94a3b8" />
              </>
            )}
            {rarity === 'Rzadki' && (
              <>
                <stop offset="0%" stopColor="#e0f2fe" />
                <stop offset="50%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#0369a1" />
              </>
            )}
            {rarity === 'Bardzo Rzadki' && (
              <>
                <stop offset="0%" stopColor="#e0e7ff" />
                <stop offset="50%" stopColor="#818cf8" />
                <stop offset="100%" stopColor="#3730a3" />
              </>
            )}
            {rarity === 'Epicki' && (
              <>
                <stop offset="0%" stopColor="#fae8ff" />
                <stop offset="48%" stopColor="#e879f9" />
                <stop offset="100%" stopColor="#86198f" />
              </>
            )}
            {rarity === 'Mityczny' && (
              <>
                <stop offset="0%" stopColor="#ffe4e6" />
                <stop offset="48%" stopColor="#fb7185" />
                <stop offset="100%" stopColor="#be123c" />
              </>
            )}
            {rarity === 'Legendarny' && (
              <>
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="45%" stopColor="#facc15" />
                <stop offset="100%" stopColor="#b45309" />
              </>
            )}
            {rarity === 'Hiperskin' && (
              <>
                <stop offset="0%" stopColor="#22d3ee" />
                <stop offset="50%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#f43f5e" />
              </>
            )}
          </linearGradient>
        </defs>

        {rarity === 'Zwykły' && (
          <g>
            <circle cx="12" cy="12" r="8.2" fill={`url(#${uid}-g)`} stroke={INK} strokeWidth="2" />
            <circle cx="12" cy="12" r="4.6" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
            <path d="M7.6 8.8A5.4 5.4 0 0 1 13.4 6.2" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
          </g>
        )}
        {rarity === 'Rzadki' && (
          <g>
            <polygon points="12,2.2 21.2,12 12,21.8 2.8,12" fill={`url(#${uid}-g)`} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <polygon points="12,2.8 16.5,12 12,12 7.5,12" fill="#ffffff" opacity="0.35" />
            <polygon points="12,7 16,12 12,17 8,12" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1" opacity="0.85" />
          </g>
        )}
        {rarity === 'Bardzo Rzadki' && (
          <g>
            <polygon points="12,2 20.5,6.8 20.5,17.2 12,22 3.5,17.2 3.5,6.8" fill={`url(#${uid}-g)`} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <polygon points="12,2.6 20,7.1 12,11.6 4,7.1" fill="#ffffff" opacity="0.3" />
            <polygon points="12,6.6 16.6,9.3 16.6,14.7 12,17.4 7.4,14.7 7.4,9.3" fill="#e0e7ff" stroke="#4338ca" strokeWidth="1" opacity="0.88" />
          </g>
        )}
        {rarity === 'Epicki' && (
          <g>
            <polygon
              points="12,1.8 15,8.2 22,9.1 16.8,13.9 18.2,21.1 12,17.5 5.8,21.1 7.2,13.9 2,9.1 9,8.2"
              fill={`url(#${uid}-g)`}
              stroke={INK}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <polygon points="12,6.2 13.7,10 17.6,10.5 14.6,13.1 15.4,16.8 12,14.8 8.6,16.8 9.4,13.1 6.4,10.5 10.3,10" fill="#fdf4ff" opacity="0.82" />
            <circle cx="11" cy="9.2" r="1.2" fill="#ffffff" />
          </g>
        )}
        {rarity === 'Mityczny' && (
          <g>
            <polygon
              points="12,1.6 19.8,6.2 21.6,14.4 16.4,21.6 7.6,21.6 2.4,14.4 4.2,6.2"
              fill={`url(#${uid}-g)`}
              stroke={INK}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <polygon points="12,2.2 19.2,6.5 12,10.8 4.8,6.5" fill="#ffffff" opacity="0.34" />
            <polygon points="12,6 16.5,12 12,18 7.5,12" fill="#fff1f2" stroke="#9f1239" strokeWidth="1.2" />
            <circle cx="11.2" cy="10.2" r="1.3" fill="#ffffff" />
          </g>
        )}
        {rarity === 'Legendarny' && (
          <g>
            <polygon
              points="12,1.2 14.7,7 21.2,6.3 17.7,12 21.2,17.7 14.7,17 12,22.8 9.3,17 2.8,17.7 6.3,12 2.8,6.3 9.3,7"
              fill={`url(#${uid}-g)`}
              stroke={INK}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <polygon points="12,5.6 14.1,9.9 18.4,12 14.1,14.1 12,18.4 9.9,14.1 5.6,12 9.9,9.9" fill="#fef9c3" stroke="#b45309" strokeWidth="1" />
            <circle cx="12" cy="12" r="2.2" fill="#ffffff" />
          </g>
        )}
        {rarity === 'Hiperskin' && (
          <g>
            <polygon
              points="12,1 15.8,7.2 23,12 15.8,16.8 12,23 8.2,16.8 1,12 8.2,7.2"
              fill={`url(#${uid}-g)`}
              stroke={INK}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <polygon points="12,1.8 15.3,7.5 12,12 8.7,7.5" fill="#ffffff" opacity="0.38" />
            <polygon points="12,5.6 15.1,12 12,18.4 8.9,12" fill="#ffffff" stroke="#6d28d9" strokeWidth="1" />
            <circle cx="12" cy="12" r="1.8" fill="#67e8f9" />
          </g>
        )}
      </svg>
      {showLabel && <span className="text-xs whitespace-nowrap">{rarity}</span>}
    </span>
  );
};

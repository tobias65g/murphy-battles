import React, { useId } from 'react';

export const SpinningCoinIcon: React.FC<{ size?: number; spinning?: boolean }> = ({
  size = 18,
  spinning = true,
}) => {
  const uid = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`shrink-0 ${spinning ? 'anim-coin-spin' : ''}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-rim`} x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="48%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <radialGradient id={`${uid}-face`} cx="36%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="55%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#eab308" />
        </radialGradient>
      </defs>
      <circle cx="12" cy="12" r="10" fill={`url(#${uid}-rim)`} stroke="#0f172a" strokeWidth="2" />
      <circle cx="12" cy="12" r="7.1" fill={`url(#${uid}-face)`} stroke="#b45309" strokeWidth="1.4" />
      <path d="M6.8 8.2A6.2 6.2 0 0 1 13.8 5.4" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
      <path
        d="M12 7.2L13.3 10.2L16.5 10.6L14 12.7L14.7 15.9L12 14.3L9.3 15.9L10 12.7L7.5 10.6L10.7 10.2L12 7.2Z"
        fill="#fef9c3"
        stroke="#92400e"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const CoinBurstOverlay: React.FC<{ amount: number | null }> = ({ amount }) => {
  if (!amount) return null;
  return (
    <div className="fixed top-20 right-6 z-50 pointer-events-none flex items-center gap-1.5 bg-amber-100 border-2 border-amber-600 px-3.5 py-2 rounded-xl shadow-md anim-coin-pop">
      <SpinningCoinIcon size={20} />
      <span className="font-mono-nums font-extrabold text-sm text-amber-900">
        +{amount} monet
      </span>
    </div>
  );
};

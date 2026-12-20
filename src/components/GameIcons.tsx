import React, { useId } from 'react';

export interface GameIconProps {
  className?: string;
  size?: number;
}

const INK = '#0f172a';

export const IconSword: React.FC<GameIconProps> = ({ className = '', size = 20 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-b`} x1="20" y1="4" x2="8" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id={`${uid}-h`} x1="5" y1="13" x2="11" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <path d="M19.8 3.6L20.4 8.2L11.2 17.4L6.6 12.8L15.8 3.6H19.8Z" fill={`url(#${uid}-b)`} stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M18.6 5.2L9.8 14" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
      <path d="M5.2 11.4L12.6 18.8L10.8 20.6L3.4 13.2L5.2 11.4Z" fill={`url(#${uid}-h)`} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M6.4 17.6L3.6 20.4" stroke="#92400e" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M6.4 17.6L3.6 20.4" stroke={INK} strokeWidth="4.2" strokeLinecap="round" opacity="0.35" />
      <circle cx="3.8" cy="20.2" r="2" fill="#facc15" stroke={INK} strokeWidth="1.6" />
      <path d="M15.2 2.2L15.7 3.6L17.1 4.1L15.7 4.6L15.2 6L14.7 4.6L13.3 4.1L14.7 3.6L15.2 2.2Z" fill="#fef08a" />
    </svg>
  );
};

export const IconBolt: React.FC<GameIconProps> = ({ className = '', size = 20 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-g`} x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="45%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>
      </defs>
      <path d="M13.8 2.2L4.6 13H11L9.6 21.8L19.4 10.6H12.8L13.8 2.2Z" fill={`url(#${uid}-g)`} stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M12.1 5.5L7.6 11.1H11.4" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
    </svg>
  );
};

export const IconSupernova: React.FC<GameIconProps> = ({ className = '', size = 20 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-c`} cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="35%" stopColor="#fde047" />
          <stop offset="75%" stopColor="#ec4899" />
          <stop offset="100%" stopColor="#7c3aed" />
        </radialGradient>
      </defs>
      <path d="M12 1.8L14.4 8.2L20.8 5.2L17.4 11L22.4 14.4L15.6 15.2L16.2 21.8L11.4 17.2L6.2 20.8L8.2 14.6L2.2 12.6L8.2 9.8L6.6 3.6L11.4 7.6L12 1.8Z" fill={`url(#${uid}-c)`} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.7" fill="#fef9c3" stroke={INK} strokeWidth="1.2" />
      <circle cx="11.2" cy="11.2" r="0.9" fill="#ffffff" />
    </svg>
  );
};

export const IconDash: React.FC<GameIconProps> = ({ className = '', size = 20 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-d`} x1="2" y1="12" x2="22" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#67e8f9" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>
      <path d="M2.5 8H9.5M1.8 12H8M3.5 16H10.5" stroke="#22d3ee" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M8.8 5.2L15.6 12L8.8 18.8H13.4L20.2 12L13.4 5.2H8.8Z" fill={`url(#${uid}-d)`} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12.2 7.2L17 12" stroke="#e0f2fe" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
};

export const IconJump: React.FC<GameIconProps> = ({ className = '', size = 20 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-j`} x1="12" y1="2" x2="12" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#bbf7d0" />
          <stop offset="50%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#0d9488" />
        </linearGradient>
      </defs>
      <path d="M12 3.2L19.6 11.4H14.8V16.6H9.2V11.4H4.4L12 3.2Z" fill={`url(#${uid}-j)`} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8.4 9.6L12 5.7L15.6 9.6" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
      <path d="M6.5 19.6H17.5" stroke="#34d399" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M9.5 22H14.5" stroke="#6ee7b7" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
};

export const IconCrown: React.FC<GameIconProps> = ({ className = '', size = 20 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-cr`} x1="12" y1="3" x2="12" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <path d="M3 8.2L7.4 11.8L12 4.6L16.6 11.8L21 8.2L19 18.8H5L3 8.2Z" fill={`url(#${uid}-cr)`} stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
      <rect x="4.8" y="16.2" width="14.4" height="2.8" rx="1.2" fill="#b45309" stroke={INK} strokeWidth="1.4" />
      <circle cx="12" cy="13" r="1.7" fill="#ef4444" stroke={INK} strokeWidth="1" />
      <circle cx="7.8" cy="13.8" r="1.15" fill="#38bdf8" stroke={INK} strokeWidth="0.9" />
      <circle cx="16.2" cy="13.8" r="1.15" fill="#38bdf8" stroke={INK} strokeWidth="0.9" />
      <circle cx="12" cy="4.4" r="1.4" fill="#fef9c3" stroke={INK} strokeWidth="1.1" />
      <circle cx="3.1" cy="7.8" r="1.2" fill="#fef9c3" stroke={INK} strokeWidth="1" />
      <circle cx="20.9" cy="7.8" r="1.2" fill="#fef9c3" stroke={INK} strokeWidth="1" />
    </svg>
  );
};

export const IconLunchbox: React.FC<GameIconProps> = ({ className = '', size = 20 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-lid`} x1="12" y1="6" x2="12" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>
        <linearGradient id={`${uid}-box`} x1="12" y1="11" x2="12" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#e11d48" />
        </linearGradient>
      </defs>
      <path d="M8.5 7V5.6C8.5 4.4 9.5 3.5 10.7 3.5H13.3C14.5 3.5 15.5 4.4 15.5 5.6V7" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
      <rect x="2.8" y="10.8" width="18.4" height="9.6" rx="2.6" fill={`url(#${uid}-box)`} stroke={INK} strokeWidth="1.9" />
      <path d="M2.6 10.6C2.6 8.3 4.4 6.6 6.8 6.6H17.2C19.6 6.6 21.4 8.3 21.4 10.6V12H2.6V10.6Z" fill={`url(#${uid}-lid)`} stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
      <rect x="9.6" y="10" width="4.8" height="4.4" rx="1.2" fill="#fef08a" stroke={INK} strokeWidth="1.6" />
      <path d="M5.4 8.8H10.2" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
      <circle cx="19.2" cy="4.2" r="1.4" fill="#fef08a" />
    </svg>
  );
};

export const IconFighters: React.FC<GameIconProps> = ({ className = '', size = 20 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-s`} x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="60%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
      </defs>
      <path d="M12 2.4L19.8 5.6V11.8C19.8 16.4 16.5 19.9 12 21.8C7.5 19.9 4.2 16.4 4.2 11.8V5.6L12 2.4Z" fill={`url(#${uid}-s)`} stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M12 6.4L13.6 10.1L17.5 10.5L14.5 13L15.4 16.8L12 14.8L8.6 16.8L9.5 13L6.5 10.5L10.4 10.1L12 6.4Z" fill="#fde047" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
};

export const IconMap: React.FC<GameIconProps> = ({ className = '', size = 20 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-m`} x1="3" y1="5" x2="21" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="100%" stopColor="#86efac" />
        </linearGradient>
      </defs>
      <path d="M2.8 6.4L8.8 4L15.2 6.4L21.2 4V17.6L15.2 20L8.8 17.6L2.8 20V6.4Z" fill={`url(#${uid}-m)`} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8.8 4V17.6M15.2 6.4V20" stroke={INK} strokeWidth="1.3" strokeOpacity="0.45" />
      <path d="M5.4 14.4C7.2 11.4 10.2 11.2 12 13C13.6 14.6 15.8 14.2 17.4 11.6" stroke="#ea580c" strokeWidth="1.6" strokeDasharray="2.2 1.8" strokeLinecap="round" />
      <circle cx="17.8" cy="9.6" r="2.1" fill="#ef4444" stroke={INK} strokeWidth="1.2" />
    </svg>
  );
};

export const IconFriends: React.FC<GameIconProps> = ({ className = '', size = 20 }) => {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="16.2" cy="8.4" r="3" fill="#a78bfa" stroke={INK} strokeWidth="1.7" />
      <path d="M13 18.8C13 15.9 14.6 14 16.8 14C19.2 14 21 15.8 21 18.8V19.8H13V18.8Z" fill="#8b5cf6" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <circle cx="8.8" cy="7.6" r="3.6" fill="#38bdf8" stroke={INK} strokeWidth="1.8" />
      <path d="M3 19.6C3 16 5.6 13.6 8.8 13.6C12 13.6 14.6 16 14.6 19.6V20.4H3V19.6Z" fill="#0ea5e9" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="7.7" cy="6.6" r="0.9" fill="#e0f2fe" />
    </svg>
  );
};

export const IconQuests: React.FC<GameIconProps> = ({ className = '', size = 20 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-q`} x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
      </defs>
      <rect x="4.6" y="3.2" width="14.8" height="17.8" rx="2.6" fill={`url(#${uid}-q)`} stroke={INK} strokeWidth="1.9" />
      <rect x="8.2" y="1.8" width="7.6" height="3.4" rx="1.2" fill="#f97316" stroke={INK} strokeWidth="1.5" />
      <path d="M7.6 9.6L9.1 11.1L11.8 8.2" stroke="#16a34a" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13.6 9.8H16.4M7.8 14.2H16.4M7.8 17.4H13.4" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
};

export const IconPass: React.FC<GameIconProps> = ({ className = '', size = 20 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-p`} x1="2" y1="5" x2="22" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f472b6" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
      </defs>
      <path d="M2.6 8.2C2.6 6.8 3.7 5.8 5 5.8H19C20.3 5.8 21.4 6.8 21.4 8.2V10C20.2 10 19.3 10.9 19.3 12C19.3 13.1 20.2 14 21.4 14V15.8C21.4 17.2 20.3 18.2 19 18.2H5C3.7 18.2 2.6 17.2 2.6 15.8V14C3.8 14 4.7 13.1 4.7 12C4.7 10.9 3.8 10 2.6 10V8.2Z" fill={`url(#${uid}-p)`} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 8L13.2 10.6L16 11L14 12.9L14.5 15.6L12 14.3L9.5 15.6L10 12.9L8 11L10.8 10.6L12 8Z" fill="#fde047" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  );
};

export const IconPlay: React.FC<GameIconProps> = ({ className = '', size = 20 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-pl`} x1="6" y1="3" x2="18" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#22c55e" />
        </linearGradient>
      </defs>
      <path d="M6.4 4.6C6.4 3.5 7.6 2.8 8.6 3.4L19.4 10.2C20.3 10.8 20.3 12.2 19.4 12.8L8.6 19.6C7.6 20.2 6.4 19.5 6.4 18.4V4.6Z" fill={`url(#${uid}-pl)`} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M9 7.2L15.4 11.4" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
};

export const IconStand: React.FC<GameIconProps> = ({ className = '', size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="5.5" r="2.8" fill="#38bdf8" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 9.4V15.4M8.2 11.6H15.8M10 21L12 15.4L14 21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconWalk: React.FC<GameIconProps> = ({ className = '', size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="13" cy="5" r="2.6" fill="#22c55e" stroke="currentColor" strokeWidth="1.8" />
    <path d="M9.6 11.8L12.6 9.4L15.8 12.2M12.6 9.4L11.4 14.8L8.2 20.6M11.4 14.8L15 17.2L16.2 20.6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconRun: React.FC<GameIconProps> = ({ className = '', size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M2.5 9.5H6.2M2 13.5H5.2" stroke="#f97316" strokeWidth="2" strokeLinecap="round" />
    <circle cx="15" cy="4.8" r="2.5" fill="#fb923c" stroke="currentColor" strokeWidth="1.8" />
    <path d="M9 11L12.8 8.8L16.4 10.6L19.4 9M13.2 9.4L11.2 14.2L7.2 18.2M11.2 14.2L15.6 15.8L18.2 20.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconGlobe: React.FC<GameIconProps> = ({ className = '', size = 20 }) => {
  const uid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-gl`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#0284c7" />
        </radialGradient>
      </defs>
      <circle cx="12" cy="12" r="9" fill={`url(#${uid}-gl)`} stroke={INK} strokeWidth="1.9" />
      <path d="M6.5 7.5C8 8.5 8.5 10.5 7.2 12C6 13.5 7 16 9 16.5C10.5 16.8 11 15 12 14.5C13.5 13.8 16 15.5 17.8 14C19 13 19.2 10 17.5 8C16 6.2 14 7.5 12.8 6.8C11.5 6 11.2 4.2 9.5 4.5" fill="#4ade80" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
      <ellipse cx="9" cy="8.2" rx="2.2" ry="1.1" transform="rotate(-30 9 8.2)" fill="#ffffff" opacity="0.55" />
    </svg>
  );
};

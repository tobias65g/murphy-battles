import React from 'react';
import { SkinAccessory } from '../shared/gameData';
import { ProjectileAddonKind, SkinThemeSpec } from '../shared/skinThemes';

/** Builds unique-ID SVG gradients & procedural surface patterns matching a skin's theme. */
export const SkinDefs: React.FC<{
  uid: string;
  theme: SkinThemeSpec;
  fill: string;
  isThemed: boolean;
}> = ({ uid, theme, fill, isThemed }) => {
  if (!isThemed) return null;

  const { pattern, gradTop, gradBot, primaryColor, secondaryColor, glowColor, darkColor } = theme;
  const isEdgePattern =
    pattern === 'flames' || pattern === 'caramel-drip' || pattern === 'citrus-glow';

  return (
    <defs>
      <linearGradient id={`bg-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={gradTop || fill} />
        <stop offset="58%" stopColor={fill} />
        <stop offset="100%" stopColor={gradBot || darkColor} />
      </linearGradient>

      <linearGradient id={`rb-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ef4444" />
        <stop offset="20%" stopColor="#f97316" />
        <stop offset="40%" stopColor="#facc15" />
        <stop offset="60%" stopColor="#22c55e" />
        <stop offset="80%" stopColor="#38bdf8" />
        <stop offset="100%" stopColor="#a855f7" />
      </linearGradient>

      <linearGradient id={`pr-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#06b6d4" />
        <stop offset="35%" stopColor="#8b5cf6" />
        <stop offset="70%" stopColor="#ec4899" />
        <stop offset="100%" stopColor="#facc15" />
      </linearGradient>

      <radialGradient id={`aura-${uid}`} cx="50%" cy="54%" r="54%">
        <stop offset="0%" stopColor={secondaryColor} stopOpacity="0.68" />
        <stop offset="36%" stopColor={glowColor} stopOpacity="0.48" />
        <stop offset="72%" stopColor={primaryColor} stopOpacity="0.2" />
        <stop offset="100%" stopColor={primaryColor} stopOpacity="0" />
      </radialGradient>

      <linearGradient id={`slash-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={secondaryColor} stopOpacity="0.98" />
        <stop offset="55%" stopColor={glowColor} stopOpacity="0.95" />
        <stop offset="100%" stopColor={primaryColor} stopOpacity="0.2" />
      </linearGradient>

      {pattern !== 'none' && pattern !== 'rainbow' && (
        <pattern
          id={`pat-${uid}`}
          patternUnits="objectBoundingBox"
          width="1"
          height="1"
          viewBox="0 0 100 100"
          preserveAspectRatio={isEdgePattern ? 'none' : 'xMidYMid slice'}
        >
          <rect
            x="0"
            y="0"
            width="100"
            height="100"
            fill={pattern === 'prism' ? `url(#pr-${uid})` : `url(#bg-${uid})`}
          />

          {pattern === 'flames' && (
            <g>
              <path
                d="M-4 102 L-4 58 Q6 36 16 56 Q24 22 36 52 Q48 16 60 50 Q72 24 82 54 Q92 34 104 58 L104 102 Z"
                fill={glowColor}
                opacity="0.92"
              />
              <path
                d="M-2 102 L-2 72 Q10 50 20 70 Q32 38 44 68 Q56 32 68 68 Q80 48 90 70 Q98 58 104 72 L104 102 Z"
                fill="#fb923c"
                opacity="0.95"
              />
              <path
                d="M2 102 L2 84 Q16 66 28 84 Q42 58 54 84 Q66 60 78 84 Q90 70 102 84 L102 102 Z"
                fill={secondaryColor}
                opacity="0.94"
              />
              <circle cx="20" cy="30" r="2.8" fill={secondaryColor} opacity="0.85" />
              <circle cx="78" cy="24" r="2.4" fill={secondaryColor} opacity="0.8" />
              <circle cx="52" cy="18" r="2" fill="#ffffff" opacity="0.8" />
            </g>
          )}

          {pattern === 'lava-cracks' && (
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path
                d="M8 14 L30 34 L22 58 L44 82 M58 6 L48 36 L74 54 L64 92 M88 20 L74 54 L94 74 M30 34 L48 36"
                stroke={glowColor}
                strokeWidth="6.5"
                opacity="0.92"
              />
              <path
                d="M8 14 L30 34 L22 58 L44 82 M58 6 L48 36 L74 54 L64 92 M88 20 L74 54 L94 74 M30 34 L48 36"
                stroke={secondaryColor}
                strokeWidth="2.4"
                opacity="0.98"
              />
            </g>
          )}

          {pattern === 'frost-facets' && (
            <g>
              <polygon points="0,0 52,0 26,44" fill="#ffffff" opacity="0.34" />
              <polygon points="52,0 100,0 76,38" fill={secondaryColor} opacity="0.32" />
              <polygon points="26,44 76,38 50,78" fill="#ffffff" opacity="0.24" />
              <polygon points="0,42 26,44 18,100 0,100" fill={darkColor} opacity="0.26" />
              <polygon points="76,38 100,48 100,100 50,78" fill={darkColor} opacity="0.24" />
              <path
                d="M0 0 L26 44 L76 38 L100 0 M26 44 L50 78 L76 38 M26 44 L18 100 M50 78 L100 100"
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.6"
                opacity="0.72"
              />
            </g>
          )}

          {pattern === 'circuits' && (
            <g stroke={glowColor} strokeWidth="2.4" fill="none" opacity="0.88" strokeLinecap="round">
              <path d="M12 0 V24 L28 40 V68 M88 0 V20 L72 36 V62 L84 74 M0 52 H20 M100 48 H80 M44 100 V76 L58 62 V28" />
              <circle cx="28" cy="40" r="3.4" fill={secondaryColor} stroke="none" />
              <circle cx="28" cy="68" r="3" fill={glowColor} stroke="none" />
              <circle cx="72" cy="36" r="3.4" fill={secondaryColor} stroke="none" />
              <circle cx="58" cy="28" r="3.2" fill={secondaryColor} stroke="none" />
              <circle cx="84" cy="74" r="2.8" fill={glowColor} stroke="none" />
            </g>
          )}

          {pattern === 'stars' && (
            <g>
              <circle cx="28" cy="28" r="22" fill={glowColor} opacity="0.24" />
              <circle cx="74" cy="70" r="24" fill={primaryColor} opacity="0.28" />
              <polygon points="22,20 24,25 29,27 24,29 22,34 20,29 15,27 20,25" fill="#ffffff" />
              <polygon points="74,26 75.5,30 79.5,31.5 75.5,33 74,37 72.5,33 68.5,31.5 72.5,30" fill={secondaryColor} />
              <polygon points="48,70 50,75 55,77 50,79 48,84 46,79 41,77 46,75" fill="#ffffff" />
              <polygon points="82,66 83.2,69 86.2,70.2 83.2,71.4 82,74.4 80.8,71.4 77.8,70.2 80.8,69" fill={glowColor} />
              <circle cx="50" cy="18" r="2" fill="#ffffff" opacity="0.9" />
              <circle cx="18" cy="66" r="1.8" fill={secondaryColor} opacity="0.9" />
              <circle cx="64" cy="52" r="1.6" fill="#ffffff" opacity="0.85" />
              <circle cx="32" cy="86" r="1.8" fill={glowColor} opacity="0.85" />
            </g>
          )}

          {pattern === 'sparkles' && (
            <g>
              <polygon points="-10,36 42,-10 64,-10 -10,58" fill="#ffffff" opacity="0.32" />
              <polygon points="18,110 110,18 110,34 34,110" fill={secondaryColor} opacity="0.28" />
              <polygon points="28,24 30,30 36,32 30,34 28,40 26,34 20,32 26,30" fill="#ffffff" opacity="0.92" />
              <polygon points="72,62 74,67 79,69 74,71 72,76 70,71 65,69 70,67" fill="#ffffff" opacity="0.88" />
              <polygon points="70,22 71.4,26 75.4,27.4 71.4,28.8 70,32.8 68.6,28.8 64.6,27.4 68.6,26" fill={secondaryColor} />
              <circle cx="24" cy="74" r="2.2" fill="#ffffff" opacity="0.85" />
            </g>
          )}

          {pattern === 'bubbles' && (
            <g>
              {[
                [22, 26, 9],
                [72, 22, 7],
                [48, 54, 11],
                [26, 78, 8],
                [78, 72, 10],
              ].map(([cx, cy, r], i) => (
                <g key={i}>
                  <circle cx={cx} cy={cy} r={r} fill={glowColor} fillOpacity="0.48" stroke={secondaryColor} strokeWidth="2" />
                  <circle cx={cx - r * 0.34} cy={cy - r * 0.34} r={r * 0.28} fill="#ffffff" opacity="0.9" />
                </g>
              ))}
            </g>
          )}

          {pattern === 'stripes' && (
            <g opacity="0.34">
              <polygon points="-20,18 18,-20 34,-20 -20,34" fill={darkColor} />
              <polygon points="-20,54 54,-20 70,-20 -20,70" fill={secondaryColor} />
              <polygon points="-20,90 90,-20 106,-20 -20,106" fill={darkColor} />
              <polygon points="10,112 112,10 112,26 26,112" fill={secondaryColor} />
              <polygon points="46,112 112,46 112,62 62,112" fill={darkColor} />
            </g>
          )}

          {pattern === 'petals' && (
            <g>
              <path d="M22 18 Q32 10 34 24 Q22 30 22 18 Z" fill={secondaryColor} opacity="0.85" />
              <path d="M74 22 Q86 16 84 30 Q72 32 74 22 Z" fill="#ffffff" opacity="0.8" />
              <path d="M46 48 Q58 40 58 54 Q46 58 46 48 Z" fill={secondaryColor} opacity="0.72" />
              <path d="M24 72 Q36 66 34 80 Q22 82 24 72 Z" fill="#ffffff" opacity="0.78" />
              <path d="M72 74 Q84 68 82 82 Q70 84 72 74 Z" fill={secondaryColor} opacity="0.85" />
            </g>
          )}

          {pattern === 'caramel-drip' && (
            <g>
              <path
                d="M0 0 H100 V34 Q90 48 82 32 Q74 20 66 44 Q58 58 50 34 Q42 18 32 46 Q24 56 16 32 Q8 22 0 38 Z"
                fill={primaryColor}
                stroke={darkColor}
                strokeWidth="2"
              />
              <circle cx="32" cy="40" r="3.2" fill="#ffffff" opacity="0.55" />
              <circle cx="66" cy="38" r="3" fill="#ffffff" opacity="0.55" />
              <circle cx="84" cy="24" r="2.6" fill="#ffffff" opacity="0.5" />
            </g>
          )}

          {pattern === 'guac-chunks' && (
            <g>
              <circle cx="24" cy="30" r="5.5" fill="#15803d" opacity="0.55" />
              <circle cx="72" cy="66" r="6.5" fill="#15803d" opacity="0.5" />
              <rect x="64" y="24" width="10" height="8" rx="2" fill="#ef4444" transform="rotate(-14 69 28)" />
              <rect x="20" y="64" width="10" height="8" rx="2" fill="#ef4444" transform="rotate(18 25 68)" />
              <circle cx="50" cy="76" r="4.5" fill="#fde047" />
              <circle cx="42" cy="24" r="3.6" fill="#fefce8" opacity="0.92" />
              <circle cx="78" cy="48" r="3.4" fill="#fefce8" opacity="0.88" />
              <path d="M52 44 L59 48 M34 52 L28 56" stroke="#14532d" strokeWidth="3" strokeLinecap="round" />
            </g>
          )}

          {pattern === 'brushed-metal' && (
            <g>
              <polygon points="-10,22 36,-10 58,-10 -10,44" fill="#ffffff" opacity="0.4" />
              <polygon points="30,110 110,30 110,46 46,110" fill="#ffffff" opacity="0.24" />
              <path
                d="M0 14 H100 M0 28 H100 M0 44 H100 M0 60 H100 M0 74 H100 M0 88 H100"
                stroke="#ffffff"
                strokeWidth="1.3"
                opacity="0.26"
              />
            </g>
          )}

          {pattern === 'obsidian-shards' && (
            <g>
              <polygon points="0,0 44,12 18,52 0,34" fill="#020617" opacity="0.55" />
              <polygon points="44,12 100,0 82,48 52,38" fill="#1e1b4b" opacity="0.45" />
              <polygon points="18,52 52,38 66,86 14,100" fill="#020617" opacity="0.48" />
              <path
                d="M44 12 L18 52 L52 38 L82 48 M52 38 L66 86 L100 72"
                fill="none"
                stroke={glowColor}
                strokeWidth="2.1"
                opacity="0.88"
              />
            </g>
          )}

          {pattern === 'chalk-dust' && (
            <g stroke="#ffffff" strokeLinecap="round" opacity="0.42">
              <path d="M12 20 L34 14 M58 26 L86 18 M16 54 L44 48 M56 64 L88 56 M20 84 L54 78" strokeWidth="3" strokeDasharray="6 4" />
              <circle cx="28" cy="36" r="2.2" fill="#ffffff" stroke="none" />
              <circle cx="72" cy="40" r="2" fill="#ffffff" stroke="none" />
              <circle cx="48" cy="90" r="2.4" fill="#ffffff" stroke="none" />
            </g>
          )}

          {pattern === 'prism' && (
            <g>
              <polygon points="0,0 56,0 24,48" fill="#ffffff" opacity="0.28" />
              <polygon points="56,0 100,0 80,54 24,48" fill="#fef08a" opacity="0.22" />
              <polygon points="24,48 80,54 54,100 0,100" fill="#06b6d4" opacity="0.24" />
              <path
                d="M0 0 L24 48 L56 0 M24 48 L80 54 L54 100 M24 48 L54 100"
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.8"
                opacity="0.72"
              />
            </g>
          )}

          {pattern === 'energy-veins' && (
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 0 L34 28 L20 50 L44 80 L36 100 M80 4 L62 34 L76 56 L58 92" stroke={glowColor} strokeWidth="5.5" opacity="0.9" />
              <path d="M18 0 L34 28 L20 50 L44 80 L36 100 M80 4 L62 34 L76 56 L58 92" stroke="#ffffff" strokeWidth="2" />
            </g>
          )}

          {pattern === 'candy-dots' && (
            <g>
              <circle cx="22" cy="24" r="5" fill="#fef08a" />
              <circle cx="74" cy="26" r="4.5" fill="#ffffff" />
              <circle cx="48" cy="54" r="5" fill={secondaryColor} />
              <circle cx="26" cy="76" r="4.5" fill="#ffffff" />
              <circle cx="76" cy="76" r="5" fill="#38bdf8" />
              <rect x="44" y="18" width="12" height="4" rx="2" fill="#f472b6" transform="rotate(-24 50 20)" />
              <rect x="64" y="50" width="12" height="4" rx="2" fill="#a78bfa" transform="rotate(28 70 52)" />
            </g>
          )}

          {pattern === 'citrus-glow' && (
            <g>
              <circle cx="50" cy="50" r="42" fill={secondaryColor} opacity="0.22" />
              <path
                d="M50 8 V92 M8 50 H92 M20 20 L80 80 M80 20 L20 80"
                stroke="#ffffff"
                strokeWidth="2.2"
                opacity="0.34"
              />
              <circle cx="50" cy="50" r="8" fill="#ffffff" opacity="0.45" />
            </g>
          )}

          {pattern === 'emerald-hex' && (
            <g fill="none" stroke={glowColor} strokeWidth="2" opacity="0.72">
              <polygon points="32,14 48,22 48,40 32,48 16,40 16,22" />
              <polygon points="68,14 84,22 84,40 68,48 52,40 52,22" />
              <polygon points="50,48 66,56 66,74 50,82 34,74 34,56" />
              <polygon points="18,62 34,70 34,88 18,96 2,88 2,70" />
              <polygon points="82,62 98,70 98,88 82,96 66,88 66,70" />
            </g>
          )}
        </pattern>
      )}
    </defs>
  );
};

/** Flickering flame tuft replacing leaves on flame/magma/salsa fruit/carrot skins. */
export const FlameWick2D: React.FC<{
  x: number;
  y: number;
  theme: SkinThemeSpec;
  scale?: number;
}> = ({ x, y, theme, scale = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <g className="anim-flame-flicker">
      <path
        d="M-8 2 Q-11 -9 -2 -12 Q1 -20 5 -11 Q12 -8 8 2 Z"
        fill="#dc2626"
        stroke={theme.outlineColor}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M-5 2 Q-6 -6 0 -9 Q3 -14 5 -6 Q8 -4 5 2 Z" fill={theme.glowColor || '#f97316'} stroke="none" />
      <path d="M-2.5 2 Q-2.5 -4 1 -6 Q4 -3 2.5 2 Z" fill="#fef08a" stroke="none" />
    </g>
  </g>
);

/** Back-layer animated aura wrapping behind the fighter silhouette. */
export const SkinAuraBack: React.FC<{
  theme: SkinThemeSpec;
  uid: string;
  compact?: boolean;
}> = ({ theme, uid, compact = false }) => {
  const { aura, primaryColor, secondaryColor, glowColor, darkColor } = theme;
  if (aura === 'none') return null;

  return (
    <g stroke="none">
      {/* Lush layered atmospheric energy glow + delicate dual inner halo */}
      <g className="anim-aura-breathe">
        <circle cx="56" cy="56" r={compact ? 49 : 56} fill={`url(#aura-${uid})`} />
        <ellipse cx="56" cy="96" rx={compact ? 35 : 43} ry={compact ? 10 : 13} fill={`url(#aura-${uid})`} opacity="0.98" />
        <ellipse cx="56" cy="96" rx={compact ? 24 : 31} ry={compact ? 6 : 8} fill={secondaryColor} opacity="0.44" />
      </g>
      <circle
        cx="56"
        cy="56"
        r={compact ? 40 : 46}
        fill="none"
        stroke={glowColor}
        strokeWidth={compact ? 1.2 : 1.6}
        strokeDasharray="11 7"
        opacity="0.46"
        className="anim-orbit-spin"
      />
      <circle
        cx="56"
        cy="56"
        r={compact ? 33 : 38}
        fill="none"
        stroke={secondaryColor}
        strokeWidth={compact ? 0.9 : 1.15}
        strokeDasharray="5 9"
        opacity="0.34"
        style={{ transformOrigin: '56px 56px', animationDirection: 'reverse' }}
        className="anim-orbit-spin"
      />

      {aura === 'fire-ring' && (
        <g>
          {/* Outer roaring crimson blaze tongues */}
          <g className="anim-flame-flicker">
            <path
              d="M16 95 Q4 76 16 56 Q6 42 20 30 Q14 14 30 22 Q34 6 46 16 Q54 -2 62 14 Q74 4 79 20 Q96 12 91 29 Q106 42 96 58 Q108 77 94 95 Q76 105 56 105 Q34 105 16 95 Z"
              fill="#b91c1c"
              opacity="0.9"
            />
          </g>
          {/* Tall swirling mid flame licks */}
          <g className="anim-flame-flicker-b">
            <path
              d="M22 93 Q11 72 23 50 Q16 34 31 28 Q30 12 44 21 Q52 3 59 18 Q68 5 75 21 Q89 14 84 31 Q98 40 88 58 Q99 75 88 93 Q72 101 56 101 Q39 101 22 93 Z"
              fill="#f97316"
              opacity="0.95"
            />
          </g>
          {/* Hot golden inner flames */}
          <g className="anim-flame-flicker">
            <path
              d="M30 90 Q21 73 31 55 Q27 42 39 36 Q42 22 51 28 Q56 12 62 27 Q71 21 74 36 Q86 42 81 56 Q91 74 82 90 Q69 97 56 97 Q43 97 30 90 Z"
              fill="#fde047"
              opacity="0.86"
            />
          </g>
          {/* White-hot core glow + crisp ember rays */}
          <ellipse cx="56" cy="78" rx="23" ry="19" fill="#fef9c3" opacity="0.58" className="anim-aura-breathe" />
          <g className="anim-orbit-spin" opacity="0.62">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <polygon key={deg} points="56,6 58.2,22 56,30 53.8,22" fill="#fef08a" transform={`rotate(${deg} 56 56)`} />
            ))}
          </g>
        </g>
      )}

      {aura === 'ember-crown' && (
        <g>
          <g className="anim-flame-flicker">
            <path d="M22 94 Q10 68 25 46 Q20 28 34 38 Q26 62 38 88 Z" fill="#dc2626" opacity="0.88" />
            <path d="M90 94 Q102 68 87 46 Q92 28 78 38 Q86 62 74 88 Z" fill="#dc2626" opacity="0.88" />
          </g>
          <g className="anim-flame-flicker-b" opacity="0.92">
            <path d="M26 92 Q17 69 29 50 Q24 68 37 87 Z" fill="#fb923c" />
            <path d="M86 92 Q95 69 83 50 Q88 68 75 87 Z" fill="#fb923c" />
            <path d="M36 93 Q24 52 56 8 Q88 52 76 93 Q56 79 36 93 Z" fill={glowColor || '#f97316'} opacity="0.52" />
            <path d="M42 90 Q35 60 56 24 Q77 60 70 90 Z" fill="#fef08a" opacity="0.46" />
          </g>
          <g className="anim-orbit-spin" opacity="0.9">
            <path d="M20 44 C28 16, 62 8, 88 22 C64 14, 36 22, 26 48 Z" fill="#fde047" />
            <path d="M92 70 C84 98, 50 106, 24 92 C48 100, 76 92, 86 66 Z" fill="#f97316" />
          </g>
        </g>
      )}

      {aura === 'angel-wings' && (
        <g>
          <g className="anim-orbit-spin" opacity="0.48">
            {[0, 30, 60, 90, 120, 150].map((deg) => (
              <polygon key={deg} points="56,6 59,56 53,56" fill={secondaryColor || '#fef9c3'} transform={`rotate(${deg} 56 56)`} />
            ))}
          </g>
          <g className="anim-wing-flap-l">
            <path
              d="M34 54 C12 31, -2 36, 1 52 C3 58, 12 60, 7 67 C12 73, 22 73, 34 68 Z"
              fill="#ffffff"
              stroke={secondaryColor || '#fde68a'}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M26 56 L9 49 M26 62 L12 62" stroke={secondaryColor || '#eab308'} strokeWidth="1.7" strokeLinecap="round" />
          </g>
          <g className="anim-wing-flap-r">
            <path
              d="M78 54 C100 31, 114 36, 111 52 C109 58, 100 60, 105 67 C100 73, 90 73, 78 68 Z"
              fill="#ffffff"
              stroke={secondaryColor || '#fde68a'}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M86 56 L103 49 M86 62 L100 62" stroke={secondaryColor || '#eab308'} strokeWidth="1.7" strokeLinecap="round" />
          </g>
        </g>
      )}

      {aura === 'rainbow-arc' && (
        <g fill="none" strokeLinecap="round" opacity="0.92">
          <path d="M 10 76 A 46 46 0 0 1 102 76" stroke="#ffffff" strokeWidth="20" opacity="0.22" />
          {[
            ['#ef4444', 44],
            ['#f97316', 40.5],
            ['#facc15', 37],
            ['#22c55e', 33.5],
            ['#38bdf8', 30],
            ['#a855f7', 26.5],
          ].map(([col, rad]) => (
            <path
              key={col as string}
              d={`M ${56 - (rad as number)} 74 A ${rad} ${rad} 0 0 1 ${56 + (rad as number)} 74`}
              stroke={col as string}
              strokeWidth="3.8"
            />
          ))}
        </g>
      )}

      {aura === 'frost-crystals' && (
        <g>
          <g className="anim-orbit-spin" opacity="0.72">
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <polygon key={deg} points="56,7 61,28 56,56 51,28" fill="#bae6fd" opacity="0.55" transform={`rotate(${deg} 56 56)`} />
            ))}
          </g>
          <g className="anim-orbit-spin-rev" opacity="0.86">
            {[30, 90, 150, 210, 270, 330].map((deg) => (
              <polygon key={deg} points="56,14 59,30 56,44 53,30" fill="#ffffff" transform={`rotate(${deg} 56 56)`} />
            ))}
          </g>
          <circle cx="56" cy="56" r="34" fill="none" stroke="#e0f2fe" strokeWidth="1.6" strokeDasharray="6 6" opacity="0.65" className="anim-orbit-spin" />
        </g>
      )}

      {aura === 'cyber-ring' && (
        <g>
          <g className="anim-orbit-spin" fill="none">
            <path d="M24 30 L56 11 L88 30" stroke={glowColor} strokeWidth="3.4" strokeLinecap="round" opacity="0.9" />
            <path d="M88 82 L56 101 L24 82" stroke={glowColor} strokeWidth="3.4" strokeLinecap="round" opacity="0.9" />
            <path d="M18 42 L18 70 M94 42 L94 70" stroke={secondaryColor} strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
          </g>
          <g className="anim-orbit-spin-rev" opacity="0.65">
            <path d="M28 24 C46 10, 74 12, 90 28 C72 18, 48 16, 32 28 Z" fill={secondaryColor} />
            <path d="M84 88 C66 102, 38 100, 22 84 C40 94, 64 96, 80 84 Z" fill={glowColor} />
          </g>
        </g>
      )}

      {aura === 'gold-halo' && (
        <g>
          <g className="anim-orbit-spin" opacity="0.58">
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg, idx) => (
              <polygon
                key={deg}
                points={idx % 2 === 0 ? '56,4 60,40 56,56 52,40' : '56,14 58.5,42 56,56 53.5,42'}
                fill={idx % 2 === 0 ? '#facc15' : '#fef9c3'}
                transform={`rotate(${deg} 56 56)`}
              />
            ))}
          </g>
          <g className="anim-orbit-spin-rev" opacity="0.88">
            <path d="M20 48 C26 20, 58 8, 86 22 C60 14, 34 24, 26 52 Z" fill="#fef08a" />
            <path d="M92 64 C86 92, 54 104, 26 90 C52 98, 78 88, 86 60 Z" fill="#facc15" />
          </g>
          <circle cx="56" cy="56" r="35" fill="none" stroke="#fef08a" strokeWidth="1.8" strokeDasharray="9 5" opacity="0.68" className="anim-orbit-spin" />
        </g>
      )}

      {aura === 'hyper-prism' && (
        <g>
          <g className="anim-orbit-spin" opacity="0.62">
            {[0, 40, 80, 120, 160, 200, 240, 280, 320].map((deg) => (
              <polygon key={deg} points="56,3 61,36 56,56 51,36" fill={`url(#pr-${uid})`} transform={`rotate(${deg} 56 56)`} />
            ))}
          </g>
          <g className="anim-orbit-spin-fast" opacity="0.92">
            <path d="M16 52 C20 20, 56 6, 88 22 C60 13, 30 26, 24 56 Z" fill={`url(#pr-${uid})`} />
            <path d="M96 60 C92 92, 56 106, 24 90 C52 99, 82 86, 88 56 Z" fill={`url(#pr-${uid})`} />
          </g>
          <g className="anim-orbit-spin-rev" opacity="0.78">
            <path d="M26 22 C54 8, 88 24, 96 54 C84 30, 56 16, 30 28 Z" fill="#ffffff" />
            <path d="M86 90 C58 104, 24 88, 16 58 C28 82, 56 96, 82 84 Z" fill={secondaryColor} />
          </g>
          <polygon points="56,10 96,56 56,102 16,56" fill="none" stroke={`url(#pr-${uid})`} strokeWidth="1.7" opacity="0.65" className="anim-orbit-spin-fast" />
        </g>
      )}

      {aura === 'shadow-wisps' && (
        <g>
          <g className="anim-flame-flicker" opacity="0.74">
            <path d="M24 94 Q10 68 22 44 Q18 28 34 22 Q44 10 56 18 Q68 10 78 22 Q94 28 90 44 Q102 68 88 94 Q72 100 56 100 Q40 100 24 94 Z" fill={darkColor} />
          </g>
          <g className="anim-orbit-spin" opacity="0.86">
            <path d="M18 60 C16 30, 44 10, 76 16 C48 16, 26 36, 26 64 Z" fill={glowColor} />
            <path d="M94 52 C96 82, 68 102, 36 96 C64 96, 86 76, 86 48 Z" fill={glowColor} />
          </g>
        </g>
      )}

      {aura === 'void-vortex' && (
        <g>
          <g className="anim-orbit-spin-fast" opacity="0.84">
            {[0, 120, 240].map((deg) => (
              <path
                key={deg}
                d="M56 10 C82 10, 102 32, 98 58 C94 36, 76 20, 56 20 C38 20, 26 34, 26 50 C20 28, 34 10, 56 10 Z"
                fill={glowColor}
                transform={`rotate(${deg} 56 56)`}
              />
            ))}
          </g>
          <g className="anim-orbit-spin-rev" opacity="0.76">
            {[60, 180, 300].map((deg) => (
              <path
                key={deg}
                d="M56 18 C74 18, 90 34, 88 54 C82 38, 69 26, 56 26 Z"
                fill={secondaryColor}
                transform={`rotate(${deg} 56 56)`}
              />
            ))}
          </g>
          <circle cx="56" cy="56" r="32" fill="#0f0728" opacity="0.32" />
          <circle cx="56" cy="56" r="36" fill="none" stroke={secondaryColor} strokeWidth="1.5" strokeDasharray="8 6" opacity="0.62" className="anim-orbit-spin-fast" />
        </g>
      )}

      {aura === 'star-orbit' && (
        <g>
          <g className="anim-orbit-spin" opacity="0.52">
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <polygon key={deg} points="56,7 59,24 56,34 53,24" fill={secondaryColor || '#fef08a'} transform={`rotate(${deg} 56 56)`} />
            ))}
          </g>
          <g transform="rotate(-20 56 60)" opacity="0.9">
            <path d="M10 60 C18 42, 64 38, 102 56 C68 46, 26 50, 14 63 Z" fill={glowColor} />
            <path d="M102 60 C94 78, 48 82, 10 64 C44 74, 86 70, 98 57 Z" fill={secondaryColor} />
          </g>
        </g>
      )}

      {aura === 'spark-bolts' && (
        <g className="anim-orbit-spin-fast" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20,46 14,36 24,28 22,18 36,20 46,12" stroke={glowColor} strokeWidth="2.8" opacity="0.92" />
          <polyline points="92,66 98,76 88,84 90,94 76,92 66,100" stroke={glowColor} strokeWidth="2.8" opacity="0.92" />
          <polyline points="68,12 78,18 88,16 90,28 98,38 92,48" stroke={secondaryColor || '#fef08a'} strokeWidth="2.2" opacity="0.86" />
          <polyline points="44,100 34,94 24,96 22,84 14,74 20,64" stroke={secondaryColor || '#fef08a'} strokeWidth="2.2" opacity="0.86" />
        </g>
      )}

      {aura === 'crystal-shards' && (
        <g className="anim-orbit-spin" opacity="0.72">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => (
            <polygon
              key={deg}
              points="56,6 62,22 56,34 50,22"
              fill={idx % 2 === 0 ? glowColor : secondaryColor}
              transform={`rotate(${deg} 56 56)`}
            />
          ))}
        </g>
      )}

      {aura === 'viking-rune' && (
        <g>
          <g className="anim-orbit-spin" opacity="0.84">
            <path d="M18 46 C24 18, 58 8, 86 22 C60 15, 34 25, 26 50 Z" fill={primaryColor} />
            <path d="M94 66 C88 94, 54 104, 26 90 C52 97, 78 87, 86 62 Z" fill={glowColor} />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <polygon key={deg} points="56,7 60,18 56,22 52,18" fill={secondaryColor} transform={`rotate(${deg} 56 56)`} />
            ))}
          </g>
        </g>
      )}
    </g>
  );
};

/** Front-layer orbiting/rising animated aura accents over the fighter edge. */
export const SkinAuraFront: React.FC<{
  theme: SkinThemeSpec;
  compact?: boolean;
}> = ({ theme, compact = false }) => {
  const { aura, primaryColor, secondaryColor, glowColor, darkColor } = theme;
  if (aura === 'none') return null;

  return (
    <g stroke="none">
      {aura === 'fire-ring' && (
        <g>
          {/* Red-crimson licking flames framing the feet */}
          <path
            d="M20 97 Q12 80 24 68 Q22 83 32 76 Q34 62 42 82 Q48 70 54 88 Q59 68 65 82 Q73 60 77 78 Q86 84 87 68 Q99 80 91 97 Q73 104 56 104 Q38 104 20 97 Z"
            fill="#dc2626"
            opacity="0.86"
            className="anim-flame-flicker"
          />
          <path
            d="M27 97 Q22 83 32 75 Q34 86 40 80 Q45 71 50 88 Q56 73 63 88 Q68 71 73 80 Q79 86 81 75 Q90 83 85 97 Q71 102 56 102 Q41 102 27 97 Z"
            fill="#f97316"
            opacity="0.94"
            className="anim-flame-flicker-b"
          />
          <path
            d="M34 98 Q36 85 44 89 Q50 78 56 91 Q62 78 68 89 Q76 85 78 98 Z"
            fill="#fef08a"
            opacity="0.92"
            className="anim-flame-flicker"
          />
          <path
            d="M42 98 Q46 89 56 94 Q66 89 70 98 Z"
            fill="#ffffff"
            opacity="0.72"
            className="anim-flame-flicker-b"
          />
          {!compact && (
            <>
              <circle cx="20" cy="72" r="2.9" fill="#fef08a" className="anim-ember-rise" />
              <circle cx="90" cy="66" r="2.6" fill="#fb923c" className="anim-ember-rise" style={{ animationDelay: '-0.3s' }} />
              <circle cx="32" cy="52" r="2.2" fill="#ffffff" className="anim-ember-rise" style={{ animationDelay: '-0.65s' }} />
              <circle cx="79" cy="46" r="2.5" fill="#fde047" className="anim-ember-rise" style={{ animationDelay: '-0.95s' }} />
              <circle cx="48" cy="36" r="1.9" fill="#fb923c" className="anim-ember-rise" style={{ animationDelay: '-1.2s' }} />
              <circle cx="66" cy="58" r="2.0" fill="#fef9c3" className="anim-ember-rise" style={{ animationDelay: '-0.5s' }} />
            </>
          )}
        </g>
      )}

      {aura === 'ember-crown' && !compact && (
        <g>
          <path
            d="M28 96 Q24 85 33 80 Q35 88 41 86 Q45 92 38 97 Z"
            fill="#f97316"
            opacity="0.76"
            className="anim-flame-flicker"
          />
          <path
            d="M84 96 Q88 85 79 80 Q77 88 71 86 Q67 92 74 97 Z"
            fill="#f97316"
            opacity="0.76"
            className="anim-flame-flicker-b"
          />
          <circle cx="24" cy="64" r="2.7" fill={secondaryColor || '#fef08a'} className="anim-ember-rise" />
          <circle cx="86" cy="58" r="2.6" fill="#fb923c" className="anim-ember-rise" style={{ animationDelay: '-0.4s' }} />
          <circle cx="56" cy="40" r="2.4" fill="#fef08a" className="anim-ember-rise" style={{ animationDelay: '-0.8s' }} />
          <circle cx="38" cy="48" r="1.9" fill="#ffffff" className="anim-ember-rise" style={{ animationDelay: '-1.1s' }} />
        </g>
      )}

      {aura === 'frost-crystals' && !compact && (
        <g className="anim-orbit-spin">
          <polygon points="56,9 60,16 56,23 52,16" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.2" />
          <polygon points="100,56 93,60 86,56 93,52" fill="#ffffff" stroke="#0284c7" strokeWidth="1.2" />
          <polygon points="56,103 60,96 56,89 52,96" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.2" />
          <polygon points="12,56 19,60 26,56 19,52" fill="#ffffff" stroke="#0284c7" strokeWidth="1.2" />
        </g>
      )}

      {aura === 'hyper-prism' && !compact && (
        <g className="anim-orbit-spin-fast">
          <polygon points="56,8 61,15 56,22 51,15" fill="#06b6d4" stroke="#ffffff" strokeWidth="1.2" />
          <polygon points="101,56 94,61 87,56 94,51" fill="#ec4899" stroke="#ffffff" strokeWidth="1.2" />
          <polygon points="56,104 61,97 56,90 51,97" fill="#facc15" stroke="#ffffff" strokeWidth="1.2" />
          <polygon points="11,56 18,61 25,56 18,51" fill="#a855f7" stroke="#ffffff" strokeWidth="1.2" />
        </g>
      )}

      {aura === 'crystal-shards' && !compact && (
        <g className="anim-orbit-spin">
          <polygon points="56,10 60,18 56,24 52,18" fill={secondaryColor} stroke={primaryColor} strokeWidth="1.1" />
          <polygon points="99,56 91,60 85,56 91,52" fill={glowColor} stroke={primaryColor} strokeWidth="1.1" />
          <polygon points="13,56 21,60 27,56 21,52" fill={secondaryColor} stroke={primaryColor} strokeWidth="1.1" />
        </g>
      )}

      {aura === 'toxic-bubbles' && !compact && (
        <g>
          {[
            [22, 76, 4.5, '0s'],
            [86, 72, 4, '-0.35s'],
            [30, 56, 3.2, '-0.7s'],
            [82, 50, 3.8, '-1s'],
          ].map(([cx, cy, r, delay], i) => (
            <g key={i} className="anim-ember-rise" style={{ animationDelay: delay as string }}>
              <circle cx={cx as number} cy={cy as number} r={r as number} fill={glowColor} stroke={darkColor} strokeWidth="1.3" />
              <circle cx={(cx as number) - 1.4} cy={(cy as number) - 1.4} r="1.2" fill="#ffffff" />
            </g>
          ))}
        </g>
      )}

      {aura === 'sakura-orbit' && !compact && (
        <g className="anim-orbit-spin">
          <path d="M56 11 Q63 8 62 17 Q54 19 56 11 Z" fill="#fbcfe8" stroke="#ec4899" strokeWidth="1" />
          <path d="M97 56 Q100 63 91 62 Q89 54 97 56 Z" fill="#f9a8d4" stroke="#ec4899" strokeWidth="1" />
          <path d="M56 99 Q49 102 50 93 Q58 91 56 99 Z" fill="#fbcfe8" stroke="#ec4899" strokeWidth="1" />
          <path d="M15 56 Q12 49 21 50 Q23 58 15 56 Z" fill="#f9a8d4" stroke="#ec4899" strokeWidth="1" />
        </g>
      )}

      {aura === 'leaf-orbit' && !compact && (
        <g className="anim-orbit-spin">
          <path d="M56 11 Q65 9 63 18 Q54 19 56 11 Z" fill={glowColor} stroke={darkColor} strokeWidth="1.1" />
          <path d="M96 58 Q99 67 90 64 Q89 55 96 58 Z" fill={secondaryColor} stroke={darkColor} strokeWidth="1.1" />
          <path d="M16 56 Q13 47 22 50 Q23 59 16 56 Z" fill={glowColor} stroke={darkColor} strokeWidth="1.1" />
        </g>
      )}

      {(aura === 'gold-halo' || aura === 'angel-wings' || aura === 'rainbow-arc' || aura === 'star-orbit') && !compact && (
        <g>
          <polygon points="18,28 20,33 25,35 20,37 18,42 16,37 11,35 16,33" fill="#fef08a" className="anim-spark-twinkle" />
          <polygon points="94,30 96,35 101,37 96,39 94,44 92,39 87,37 92,35" fill="#ffffff" className="anim-spark-twinkle" style={{ animationDelay: '-0.5s' }} />
          <polygon points="22,80 23.5,84 27.5,85.5 23.5,87 22,91 20.5,87 16.5,85.5 20.5,84" fill={secondaryColor} className="anim-spark-twinkle" style={{ animationDelay: '-0.85s' }} />
        </g>
      )}

      {aura === 'spark-bolts' && !compact && (
        <g stroke={darkColor} strokeWidth="1" strokeLinejoin="round">
          <polygon points="20,26 14,38 20,38 15,50 26,35 20,35" fill={glowColor} className="anim-spark-twinkle" />
          <polygon points="94,28 88,40 94,40 89,52 100,37 94,37" fill="#fef08a" className="anim-spark-twinkle" style={{ animationDelay: '-0.4s' }} />
        </g>
      )}

      {(aura === 'cyber-ring' || aura === 'viking-rune') && !compact && (
        <g className="anim-orbit-spin">
          <rect x="52.5" y="10.5" width="7" height="7" rx="1.2" fill={secondaryColor} stroke={glowColor} strokeWidth="1.2" transform="rotate(45 56 14)" />
          <rect x="52.5" y="94.5" width="7" height="7" rx="1.2" fill={glowColor} stroke={secondaryColor} strokeWidth="1.2" transform="rotate(45 56 98)" />
        </g>
      )}

      {(aura === 'shadow-wisps' || aura === 'void-vortex') && !compact && (
        <g>
          <path d="M22 76 Q14 64 24 54 Q20 66 28 74 Z" fill={glowColor} opacity="0.82" className="anim-ember-rise" />
          <path d="M90 72 Q98 60 88 50 Q92 62 84 70 Z" fill={secondaryColor} opacity="0.82" className="anim-ember-rise" style={{ animationDelay: '-0.55s' }} />
        </g>
      )}

      {/* Crisp universal twinkling micro-sparkles framing every themed skin */}
      <g opacity={compact ? 0.72 : 0.92}>
        <polygon points="15,24 16.6,28 20.6,29.6 16.6,31.2 15,35.2 13.4,31.2 9.4,29.6 13.4,28" fill="#ffffff" className="anim-spark-twinkle" />
        <polygon points="97,22 98.4,25.5 102,27 98.4,28.5 97,32 95.6,28.5 92,27 95.6,25.5" fill={secondaryColor || '#fef08a'} className="anim-spark-twinkle" style={{ animationDelay: '-0.38s' }} />
        <circle cx="88" cy="84" r="2.1" fill={glowColor} className="anim-spark-twinkle" style={{ animationDelay: '-0.72s' }} />
      </g>
    </g>
  );
};

function renderCustomSkinProp2D(
  skinId: string | undefined,
  theme: SkinThemeSpec,
  inkColor: string,
  topY: number
): { node: React.ReactNode; replacesHat: boolean } | null {
  if (!skinId) return null;
  switch (skinId) {
    case 'admiros-chef':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2.1" strokeLinejoin="round">
            <path d={`M38 ${topY + 4} C28 ${topY - 2}, 30 ${topY - 16}, 43 ${topY - 15} C46 ${topY - 25}, 66 ${topY - 25}, 69 ${topY - 15} C82 ${topY - 16}, 84 ${topY - 2}, 74 ${topY + 4} Z`} fill="#f8fafc" />
            <rect x="38" y={topY + 1} width="36" height="7" rx="2" fill="#e2e8f0" />
            <line x1="48" y1={topY - 10} x2="49" y2={topY} stroke="#cbd5e1" strokeWidth="1.6" />
            <line x1="64" y1={topY - 10} x2="63" y2={topY} stroke="#cbd5e1" strokeWidth="1.6" />
          </g>
        ),
      };
    case 'admiros-wizard':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2.1" strokeLinejoin="round">
            <ellipse cx="56" cy={topY + 6} rx="28" ry="6" fill="#312e81" />
            <path d={`M38 ${topY + 5} L58 ${topY - 24} L74 ${topY + 5} Z`} fill="#3730a3" />
            <path d={`M40 ${topY + 2} Q56 ${topY + 6} 72 ${topY + 2}`} fill="none" stroke="#facc15" strokeWidth="3.8" />
            <circle cx="52" cy={topY - 7} r="2.2" fill="#fde047" stroke="none" />
            <circle cx="62" cy={topY - 12} r="1.6" fill="#fde047" stroke="none" />
          </g>
        ),
      };
    case 'admiros-santa':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2.1" strokeLinejoin="round">
            <path d={`M36 ${topY + 5} Q50 ${topY - 22} 79 ${topY - 11} L72 ${topY + 5} Z`} fill="#dc2626" />
            <rect x="34" y={topY + 2} width="44" height="8" rx="4" fill="#ffffff" />
            <circle cx="80" cy={topY - 10} r="5.5" fill="#ffffff" />
          </g>
        ),
      };
    case 'admiros-lumber':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2.1" strokeLinejoin="round">
            <circle cx="56" cy={topY - 15} r="5.2" fill="#b91c1c" />
            <path d={`M35 ${topY + 7} C35 ${topY - 13}, 77 ${topY - 13}, 77 ${topY + 7} Z`} fill="#dc2626" />
            <line x1="45" y1={topY - 7} x2="45" y2={topY + 4} stroke="#1e293b" strokeWidth="3" />
            <line x1="67" y1={topY - 7} x2="67" y2={topY + 4} stroke="#1e293b" strokeWidth="3" />
            <rect x="33" y={topY + 3} width="46" height="7" rx="3" fill="#1e293b" />
          </g>
        ),
      };
    case 'admiros-referee':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2.1" strokeLinejoin="round">
            <path d={`M35 ${topY + 7} C35 ${topY - 11}, 77 ${topY - 11}, 77 ${topY + 7} Z`} fill="#0f172a" />
            <path d={`M53 ${topY - 10} L59 ${topY - 10} L59 ${topY + 7} L53 ${topY + 7} Z`} fill="#f8fafc" stroke="none" />
            <path d={`M38 ${topY + 6} Q62 ${topY + 2} 84 ${topY + 10} Q62 ${topY + 11} 38 ${topY + 8} Z`} fill="#1e293b" />
          </g>
        ),
      };
    case 'kregielon-pirate':
    case 'klucz-pirate': {
      const trim = skinId === 'klucz-pirate' ? '#38bdf8' : '#facc15';
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2.1" strokeLinejoin="round">
            <path d={`M24 ${topY + 5} Q38 ${topY - 18} 56 ${topY - 19} Q74 ${topY - 18} 88 ${topY + 5} Q56 ${topY + 11} 24 ${topY + 5} Z`} fill="#0f172a" />
            <path d={`M28 ${topY + 4} Q56 ${topY + 9} 84 ${topY + 4}`} fill="none" stroke={trim} strokeWidth="2.8" />
            <circle cx="56" cy={topY - 5} r="4.2" fill="#f8fafc" stroke={inkColor} strokeWidth="1.4" />
            <path d={`M50 ${topY + 1} L62 ${topY - 7} M62 ${topY + 1} L50 ${topY - 7}`} stroke="#f8fafc" strokeWidth="1.8" />
            {skinId === 'kregielon-pirate' && (
              <g>
                <line x1="30" y1={topY + 20} x2="80" y2={topY + 34} stroke="#0f172a" strokeWidth="2.6" />
                <ellipse cx="42" cy={topY + 30} rx="7.5" ry="6.2" fill="#0f172a" stroke={inkColor} strokeWidth="1.8" />
              </g>
            )}
          </g>
        ),
      };
    }
    case 'kregielon-moss':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2" strokeLinejoin="round">
            <path d={`M38 ${topY + 6} Q46 ${topY - 1} 54 ${topY + 4} Q62 ${topY - 2} 72 ${topY + 6} Z`} fill="#16a34a" />
            <rect x="57" y={topY - 8} width="8" height="13" rx="3" fill="#fef3c7" transform={`rotate(10 61 ${topY - 2})`} />
            <path d={`M47 ${topY - 5} C47 ${topY - 21}, 76 ${topY - 21}, 76 ${topY - 5} Z`} fill="#dc2626" transform={`rotate(10 61 ${topY - 10})`} />
            <circle cx="56" cy={topY - 12} r="2.2" fill="#fef9c3" stroke="none" />
            <circle cx="65" cy={topY - 14} r="2" fill="#fef9c3" stroke="none" />
            <circle cx="69" cy={topY - 8} r="1.7" fill="#fef9c3" stroke="none" />
          </g>
        ),
      };
    case 'murphy-o-pineapple':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2" strokeLinejoin="round">
            <path d={`M52 ${topY + 6} L34 ${topY - 8} L48 ${topY + 1} L42 ${topY - 18} L53 ${topY - 3} L56 ${topY - 23} L59 ${topY - 3} L70 ${topY - 18} L64 ${topY + 1} L78 ${topY - 8} L60 ${topY + 6} Z`} fill="#22c55e" />
            <path d={`M53 ${topY + 4} L56 ${topY - 15} L59 ${topY + 4}`} fill="none" stroke="#15803d" strokeWidth="1.6" />
          </g>
        ),
      };
    case 'murphy-o-glacier':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2" strokeLinejoin="round">
            <polygon points={`32,${topY + 6} 35,${topY - 12} 45,${topY - 1} 56,${topY - 22} 67,${topY - 1} 77,${topY - 12} 80,${topY + 6}`} fill="#bae6fd" />
            <polygon points={`46,${topY + 5} 56,${topY - 16} 66,${topY + 5}`} fill="#f0f9ff" stroke="none" opacity="0.75" />
            <rect x="32" y={topY + 2} width="48" height="5" rx="2" fill="#0284c7" />
          </g>
        ),
      };
    case 'murphy-o-obsidian':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2" strokeLinejoin="round">
            <polygon points={`32,${topY + 6} 34,${topY - 13} 45,${topY - 2} 56,${topY - 21} 67,${topY - 2} 78,${topY - 13} 80,${topY + 6}`} fill="#18181b" />
            <polygon points={`56,${topY - 11} 61,${topY - 3} 56,${topY + 4} 51,${topY - 3}`} fill="#f43f5e" />
            <rect x="32" y={topY + 2} width="48" height="4.8" rx="1.5" fill="#4c0519" />
          </g>
        ),
      };
    case 'murphy-o-shogun':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2.1" strokeLinejoin="round">
            {/* Iconic golden sweeping kabuto kuwagata horns */}
            <path d={`M48 ${topY - 2} L24 ${topY - 22} L31 ${topY - 26} L53 ${topY - 7} Z`} fill="#facc15" />
            <path d={`M64 ${topY - 2} L88 ${topY - 22} L81 ${topY - 26} L59 ${topY - 7} Z`} fill="#facc15" />
            {/* Side neck guards */}
            <path d={`M32 ${topY + 4} L24 ${topY + 18} L36 ${topY + 16} Z`} fill="#18181b" />
            <path d={`M80 ${topY + 4} L88 ${topY + 18} L76 ${topY + 16} Z`} fill="#18181b" />
            {/* Crimson lacquer dome */}
            <path d={`M32 ${topY + 6} C32 ${topY - 13}, 80 ${topY - 13}, 80 ${topY + 6} Z`} fill="#991b1b" />
            <rect x="30" y={topY + 3} width="52" height="5.5" rx="2" fill="#18181b" />
            <circle cx="56" cy={topY - 4} r="5.2" fill="#fef08a" />
          </g>
        ),
      };
    case 'murphy-o-hyper':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="1.9" strokeLinejoin="round">
            {[0, 36, 72, 108, 144, 180].map((deg) => (
              <polygon key={deg} points={`56,${topY - 22} 59,${topY - 2} 53,${topY - 2}`} fill="#facc15" transform={`rotate(${deg - 90} 56 ${topY + 2})`} />
            ))}
            <rect x="34" y={topY + 1} width="44" height="5.5" rx="2.5" fill="#f97316" />
            <polygon points={`56,${topY - 18} 60,${topY - 8} 56,${topY} 52,${topY - 8}`} fill="#fef9c3" />
          </g>
        ),
      };
    case 'murphy-o-hyper-nova':
      return {
        replacesHat: true,
        node: (
          <g className="anim-float-soft" stroke={inkColor} strokeWidth="1.9" strokeLinejoin="round">
            <ellipse cx="56" cy={topY - 5} rx="27" ry="7" fill="none" stroke="#22d3ee" strokeWidth="3.2" transform={`rotate(-10 56 ${topY - 5})`} />
            <ellipse cx="56" cy={topY - 6} rx="22" ry="5.5" fill="none" stroke="#f0abfc" strokeWidth="2.4" transform={`rotate(12 56 ${topY - 6})`} />
            <polygon points={`56,${topY - 25} 62,${topY - 11} 56,${topY + 1} 50,${topY - 11}`} fill="#22d3ee" />
            <polygon points={`33,${topY - 10} 37,${topY - 4} 33,${topY + 2} 29,${topY - 4}`} fill="#f0abfc" />
            <polygon points={`79,${topY - 10} 83,${topY - 4} 79,${topY + 2} 75,${topY - 4}`} fill="#f0abfc" />
          </g>
        ),
      };
    case 'murphy-o-coconut':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" transform={`rotate(18 62 ${topY})`}>
            <line x1="62" y1={topY + 6} x2="62" y2={topY - 18} stroke="#b45309" strokeWidth="2.6" />
            <path d={`M44 ${topY - 12} Q62 ${topY - 28} 80 ${topY - 12} Z`} fill="#fb7185" />
            <path d={`M53 ${topY - 12} L62 ${topY - 22} L71 ${topY - 12} Z`} fill="#fef08a" stroke="none" />
          </g>
        ),
      };
    case 'murphy-o-tiger':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2.1" strokeLinejoin="round">
            <path d={`M34 ${topY + 10} L30 ${topY - 7} L46 ${topY + 2} Z`} fill="#f97316" />
            <path d={`M35 ${topY + 7} L33 ${topY - 2} L42 ${topY + 3} Z`} fill="#fef3c7" stroke="none" />
            <path d={`M78 ${topY + 10} L82 ${topY - 7} L66 ${topY + 2} Z`} fill="#f97316" />
            <path d={`M77 ${topY + 7} L79 ${topY - 2} L70 ${topY + 3} Z`} fill="#fef3c7" stroke="none" />
          </g>
        ),
      };
    case 'murphy-jr-bee':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2.1" strokeLinecap="round">
            <ellipse cx="32" cy={topY + 20} rx="10" ry="6" fill="#e0f2fe" fillOpacity="0.82" transform={`rotate(-26 32 ${topY + 20})`} />
            <ellipse cx="80" cy={topY + 20} rx="10" ry="6" fill="#e0f2fe" fillOpacity="0.82" transform={`rotate(26 80 ${topY + 20})`} />
            <path d={`M48 ${topY + 4} Q44 ${topY - 12} 37 ${topY - 15}`} fill="none" />
            <path d={`M64 ${topY + 4} Q68 ${topY - 12} 75 ${topY - 15}`} fill="none" />
            <circle cx="36" cy={topY - 15} r="3.6" fill="#facc15" />
            <circle cx="76" cy={topY - 15} r="3.6" fill="#facc15" />
          </g>
        ),
      };
    case 'murphy-jr-ghost':
      return {
        replacesHat: true,
        node: (
          <path d={`M48 ${topY + 6} Q54 ${topY - 18} 69 ${topY - 11} Q59 ${topY - 7} 61 ${topY + 6} Z`} fill="#f8fafc" stroke={inkColor} strokeWidth="2.1" strokeLinejoin="round" />
        ),
      };
    case 'claytom-hazard':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2.1" strokeLinejoin="round">
            <polygon points={`41,${topY + 5} 56,${topY - 21} 71,${topY + 5}`} fill="#f97316" />
            <polygon points={`47,${topY - 5} 51,${topY - 12} 61,${topY - 12} 65,${topY - 5}`} fill="#f8fafc" stroke="none" />
            <rect x="35" y={topY + 4} width="42" height="5" rx="2" fill="#ea580c" />
          </g>
        ),
      };
    case 'claytom-steel':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2" strokeLinejoin="round">
            <polygon points={`56,${topY + 4} 31,${topY - 14} 36,${topY - 18} 56,${topY - 2} 76,${topY - 18} 81,${topY - 14}`} fill="#facc15" />
            <polygon points={`56,${topY - 4} 61,${topY + 3} 56,${topY + 9} 51,${topY + 3}`} fill="#ef4444" />
          </g>
        ),
      };
    case 'carlos-potion':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2">
            <polygon points={`48,${topY + 6} 45,${topY - 8} 67,${topY - 8} 64,${topY + 6}`} fill="#b45309" strokeLinejoin="round" />
            <circle cx="48" cy={topY - 16} r="3.4" fill={theme.glowColor || '#a855f7'} fillOpacity="0.82" />
            <circle cx="62" cy={topY - 21} r="4.2" fill={theme.glowColor || '#a855f7'} fillOpacity="0.78" />
          </g>
        ),
      };
    case 'doublemark-watermelon':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2.1" strokeLinejoin="round">
            <path d={`M36 ${topY + 4} A20 20 0 0 1 76 ${topY + 4} Z`} fill="#16a34a" />
            <path d={`M39.5 ${topY + 3} A16.5 16.5 0 0 1 72.5 ${topY + 3} Z`} fill="#dcfce7" stroke="none" />
            <path d={`M42 ${topY + 2} A14 14 0 0 1 70 ${topY + 2} Z`} fill="#f43f5e" stroke="none" />
            <circle cx="49" cy={topY - 4} r="1.4" fill="#0f172a" stroke="none" />
            <circle cx="56" cy={topY - 7} r="1.4" fill="#0f172a" stroke="none" />
            <circle cx="63" cy={topY - 4} r="1.4" fill="#0f172a" stroke="none" />
          </g>
        ),
      };
    case 'woren-caramel':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2" strokeLinejoin="round">
            <rect x="52.5" y={topY - 20} width="7" height="24" rx="2" fill="#fde68a" transform={`rotate(4 56 ${topY - 8})`} />
            <ellipse cx="56" cy={topY + 5} rx="12" ry="4" fill="#d97706" />
          </g>
        ),
      };
    case 'marchew-guacamole':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2.1" strokeLinejoin="round" transform={`rotate(14 58 ${topY})`}>
            <polygon points={`42,${topY + 6} 74,${topY + 6} 59,${topY - 19}`} fill="#facc15" />
            <circle cx="55" cy={topY - 4} r="1.5" fill="#b45309" stroke="none" />
            <circle cx="62" cy={topY} r="1.4" fill="#b45309" stroke="none" />
          </g>
        ),
      };
    case 'circle-vampire':
      return {
        replacesHat: false,
        node: (
          <g stroke={inkColor} strokeWidth="2" strokeLinejoin="round">
            <path d={`M44 ${topY + 4} L24 ${topY - 12} L30 ${topY + 2} L26 ${topY + 10} L38 ${topY + 6} Z`} fill="#18181b" />
            <path d={`M68 ${topY + 4} L88 ${topY - 12} L82 ${topY + 2} L86 ${topY + 10} L74 ${topY + 6} Z`} fill="#18181b" />
            <polygon points={`56,${topY - 4} 61,${topY + 4} 56,${topY + 11} 51,${topY + 4}`} fill="#b91c1c" />
          </g>
        ),
      };
    case 'circle-brass':
    case 'circle-copper': {
      const col = skinId === 'circle-copper' ? '#ea580c' : '#eab308';
      return {
        replacesHat: false,
        node: (
          <g stroke={inkColor} strokeWidth="1.9">
            <circle cx="44" cy={topY - 4} r="8" fill={col} strokeDasharray="3.5 2" />
            <circle cx="44" cy={topY - 4} r="3" fill="#0f172a" />
            <circle cx="66" cy={topY - 8} r="6.5" fill={col} strokeDasharray="3 2" />
            <circle cx="66" cy={topY - 8} r="2.4" fill="#0f172a" />
          </g>
        ),
      };
    }
    case 'takis-dragon':
      return {
        replacesHat: false,
        node: (
          <g stroke={inkColor} strokeWidth="2.1" strokeLinejoin="round">
            <path d={`M44 ${topY + 5} Q30 ${topY - 4} 31 ${topY - 21} Q39 ${topY - 9} 49 ${topY} Z`} fill="#b91c1c" />
            <path d={`M68 ${topY + 5} Q82 ${topY - 4} 81 ${topY - 21} Q73 ${topY - 9} 63 ${topY} Z`} fill="#b91c1c" />
          </g>
        ),
      };
    case 'ekierka-origami':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2" strokeLinejoin="round">
            <polygon points={`36,${topY + 6} 76,${topY + 6} 56,${topY - 14}`} fill="#f8fafc" />
            <path d={`M56 ${topY - 6} L36 ${topY - 19} L41 ${topY - 22} L56 ${topY - 11} L71 ${topY - 22} L76 ${topY - 19} Z`} fill={theme.glowColor || '#ef4444'} />
          </g>
        ),
      };
    case 'liner-blueprint':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2" strokeLinejoin="round">
            <rect x="34" y={topY + 1} width="44" height="6" rx="2.5" fill="#f8fafc" />
            <path d={`M36 ${topY + 6} Q56 ${topY + 16} 76 ${topY + 6} Z`} fill="#1d4ed8" />
          </g>
        ),
      };
    case 'klucz-dyrektor':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2" strokeLinejoin="round">
            <rect x="42" y={topY} width="28" height="7" rx="1.5" fill="#0f172a" />
            <polygon points={`30,${topY - 2} 56,${topY - 11} 82,${topY - 2} 56,${topY + 6}`} fill="#1e293b" />
            <line x1="78" y1={topY - 1} x2="80" y2={topY + 12} stroke="#facc15" strokeWidth="2.4" />
            <circle cx="80" cy={topY + 13} r="2.6" fill="#facc15" />
          </g>
        ),
      };
    case 'klucz-mateo':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2.1" strokeLinejoin="round">
            {/* Backwards snapback brim peeking out to the side */}
            <path d={`M72 ${topY + 1} Q88 ${topY + 1} 90 ${topY + 7} L70 ${topY + 8} Z`} fill="#34d399" />
            <path d={`M34 ${topY + 7} C34 ${topY - 13}, 78 ${topY - 13}, 78 ${topY + 7} Z`} fill="#4f46e5" />
            <rect x="33" y={topY + 3} width="46" height="5" rx="2.5" fill="#34d399" />
            <circle cx="56" cy={topY - 13} r="2.8" fill="#facc15" />
            <polygon points={`56,${topY - 10} 58,${topY - 5} 63,${topY - 4} 59,${topY} 60,${topY + 4} 56,${topY + 2} 52,${topY + 4} 53,${topY} 49,${topY - 4} 54,${topY - 5}`} fill="#facc15" strokeWidth="1.2" />
          </g>
        ),
      };
    case 'doublemark-hyper-omni':
      return {
        replacesHat: true,
        node: (
          <g className="anim-float-soft" stroke={inkColor} strokeWidth="1.9" strokeLinejoin="round">
            <ellipse cx="56" cy={topY - 4} rx="27" ry="6" fill="none" stroke="#fef08a" strokeWidth="2.6" />
            <polygon points={`36,${topY - 16} 41,${topY - 4} 36,${topY + 5} 31,${topY - 4}`} fill="#22d3ee" />
            <polygon points={`76,${topY - 16} 81,${topY - 4} 76,${topY + 5} 71,${topY - 4}`} fill="#e879f9" />
            <polygon points={`56,${topY - 24} 62,${topY - 10} 56,${topY + 2} 50,${topY - 10}`} fill="#fef08a" />
          </g>
        ),
      };
    case 'takis-hyper-supernova':
      return {
        replacesHat: false,
        node: (
          <g stroke={inkColor} strokeWidth="2" strokeLinejoin="round">
            <path d={`M44 ${topY + 4} Q30 ${topY - 4} 29 ${topY - 22} Q39 ${topY - 10} 49 ${topY - 1} Z`} fill="#facc15" />
            <path d={`M68 ${topY + 4} Q82 ${topY - 4} 83 ${topY - 22} Q73 ${topY - 10} 63 ${topY - 1} Z`} fill="#facc15" />
            <polygon points={`56,${topY - 24} 61,${topY - 14} 56,${topY - 5} 51,${topY - 14}`} fill="#e879f9" />
          </g>
        ),
      };
    case 'murphy-jr-hyper':
      return {
        replacesHat: true,
        node: (
          <g className="anim-float-soft" stroke={inkColor} strokeWidth="1.9" strokeLinejoin="round">
            {/* Astralna Burza: orbiting storm ring + crackling twin lightning horns + levitating astral crystal */}
            <ellipse cx="56" cy={topY - 3} rx="27" ry="6.5" fill="none" stroke="#818cf8" strokeWidth="2.5" strokeDasharray="7 4" />
            <path d={`M32 ${topY + 4} L22 ${topY - 12} L31 ${topY - 7} L28 ${topY - 22} L41 ${topY - 2} Z`} fill="#22d3ee" />
            <path d={`M80 ${topY + 4} L90 ${topY - 12} L81 ${topY - 7} L84 ${topY - 22} L71 ${topY - 2} Z`} fill="#22d3ee" />
            <polygon points={`56,${topY - 27} 63,${topY - 12} 56,${topY + 1} 49,${topY - 12}`} fill="#312e81" />
            <polygon points={`56,${topY - 23} 60,${topY - 12} 56,${topY - 3} 52,${topY - 12}`} fill="#67e8f9" stroke="none" />
          </g>
        ),
      };
    case 'doublemark-royal':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="1.9" strokeLinejoin="round">
            {/* Reworked Królewski Duet: imperial crimson velvet cushion + double arched 24K gold crown + ruby/emerald/sapphire jewels */}
            <path d={`M36 ${topY + 4} Q36 ${topY - 16} 56 ${topY - 16} Q76 ${topY - 16} 76 ${topY + 4} Z`} fill="#9f1239" />
            <path d={`M34 ${topY + 6} L37 ${topY - 8} L47 ${topY - 1} L56 ${topY - 14} L65 ${topY - 1} L75 ${topY - 8} L78 ${topY + 6} Z`} fill="#facc15" />
            <path d={`M39 ${topY - 4} Q56 ${topY - 23} 73 ${topY - 4}`} fill="none" stroke="#facc15" strokeWidth="3.2" />
            <rect x="33" y={topY + 2} width="46" height="6" rx="2.5" fill="#fde047" />
            {/* Center ruby + emerald & sapphire side jewels */}
            <polygon points={`56,${topY - 8} 60,${topY - 2} 56,${topY + 4} 52,${topY - 2}`} fill="#ef4444" strokeWidth="1.2" />
            <circle cx="43" cy={topY + 5} r="2.2" fill="#10b981" stroke="#0f172a" strokeWidth="0.9" />
            <circle cx="69" cy={topY + 5} r="2.2" fill="#3b82f6" stroke="#0f172a" strokeWidth="0.9" />
            {/* Gold orb & cross finial */}
            <circle cx="56" cy={topY - 19} r="3" fill="#facc15" />
            <path d={`M56 ${topY - 22} V${topY - 27} M53.5 ${topY - 24.5} H58.5`} stroke="#facc15" strokeWidth="2.1" strokeLinecap="round" />
          </g>
        ),
      };
    case 'doublemark-hyper':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2" strokeLinejoin="round">
            {/* Midnight-cobalt imperial crown with burnished gold trim & cyan lightning bolts */}
            <path d={`M35 ${topY + 6} L38 ${topY - 10} L47 ${topY - 2} L56 ${topY - 18} L65 ${topY - 2} L74 ${topY - 10} L77 ${topY + 6} Z`} fill="#1e3a8a" />
            <rect x="34" y={topY + 2} width="44" height="5.5" rx="2" fill="#facc15" />
            <polygon points={`56,${topY - 14} 60,${topY - 5} 56,${topY + 1} 52,${topY - 5}`} fill="#38bdf8" strokeWidth="1.3" />
            <path d={`M29 ${topY - 6} L33 ${topY - 15} L31 ${topY - 9} L35 ${topY - 9} Z`} fill="#38bdf8" strokeWidth="1.2" />
            <path d={`M83 ${topY - 6} L79 ${topY - 15} L81 ${topY - 9} L77 ${topY - 9} Z`} fill="#38bdf8" strokeWidth="1.2" />
          </g>
        ),
      };
    case 'mysi-crimson':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2.1" strokeLinejoin="round">
            <polygon points={`18,${topY + 7} 56,${topY - 16} 94,${topY + 7}`} fill="#f59e0b" />
            <path d={`M34 ${topY + 1} Q56 ${topY + 6} 78 ${topY + 1}`} fill="none" stroke="#be123c" strokeWidth="4.2" />
            <circle cx="56" cy={topY - 16} r="3.4" fill="#be123c" />
          </g>
        ),
      };
    case 'mysi-lotus':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="1.9" strokeLinejoin="round">
            <path d={`M44 ${topY + 5} Q28 ${topY - 6} 40 ${topY - 11} Q48 ${topY - 4} 52 ${topY + 5} Z`} fill="#f5d0fe" />
            <path d={`M68 ${topY + 5} Q84 ${topY - 6} 72 ${topY - 11} Q64 ${topY - 4} 60 ${topY + 5} Z`} fill="#f5d0fe" />
            <path d={`M48 ${topY + 5} Q44 ${topY - 14} 56 ${topY - 19} Q68 ${topY - 14} 64 ${topY + 5} Z`} fill="#ffffff" />
            <circle cx="56" cy={topY + 2} r="4.5" fill="#facc15" />
          </g>
        ),
      };
    case 'mysi-kitsune':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="1.9" strokeLinejoin="round" transform={`rotate(14 64 ${topY - 4})`}>
            <polygon points={`50,${topY - 6} 53,${topY - 19} 60,${topY - 10}`} fill="#fffbeb" />
            <polygon points={`78,${topY - 6} 75,${topY - 19} 68,${topY - 10}`} fill="#fffbeb" />
            <ellipse cx="64" cy={topY - 2} rx="13" ry="9" fill="#fffbeb" />
            <path d={`M55 ${topY - 3} L61 ${topY - 1} M73 ${topY - 3} L67 ${topY - 1}`} stroke="#ef4444" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="64" cy={topY - 7} r="2" fill="#facc15" stroke="none" />
          </g>
        ),
      };
    case 'mysi-emerald':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2" strokeLinejoin="round">
            <rect x="33" y={topY + 2} width="46" height="6" rx="2.5" fill="#10b981" />
            <path d={`M44 ${topY + 3} Q31 ${topY - 12} 48 ${topY - 17} Q51 ${topY - 7} 48 ${topY + 3} Z`} fill="#34d399" />
            <path d={`M68 ${topY + 3} Q81 ${topY - 12} 64 ${topY - 17} Q61 ${topY - 7} 64 ${topY + 3} Z`} fill="#059669" />
            <circle cx="56" cy={topY + 5} r="3.4" fill="#fef08a" />
          </g>
        ),
      };
    case 'mysi-magma':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="1.9" strokeLinejoin="round">
            <g className="anim-flame-flicker">
              <path d={`M36 ${topY + 6} Q30 ${topY - 10} 42 ${topY - 6} Q48 ${topY - 22} 56 ${topY - 10} Q64 ${topY - 24} 70 ${topY - 6} Q82 ${topY - 10} 76 ${topY + 6} Z`} fill="#dc2626" />
              <path d={`M42 ${topY + 5} Q45 ${topY - 8} 51 ${topY - 3} Q56 ${topY - 17} 61 ${topY - 3} Q67 ${topY - 8} 70 ${topY + 5} Z`} fill="#f97316" stroke="none" />
              <path d={`M48 ${topY + 5} Q56 ${topY - 11} 64 ${topY + 5} Z`} fill="#fef08a" stroke="none" />
            </g>
            <rect x="36" y={topY + 2} width="40" height="5" rx="2" fill="#7f1d1d" />
          </g>
        ),
      };
    case 'mysi-amethyst':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="1.9" strokeLinejoin="round">
            <rect x="35" y={topY + 2} width="42" height="5.5" rx="2" fill="#7e22ce" />
            <polygon points={`42,${topY + 2} 36,${topY - 13} 48,${topY - 2}`} fill="#e879f9" />
            <polygon points={`56,${topY + 2} 56,${topY - 20} 63,${topY - 3} 49,${topY - 3}`} fill="#f3e8ff" />
            <polygon points={`70,${topY + 2} 76,${topY - 13} 64,${topY - 2}`} fill="#c084fc" />
            <circle cx="56" cy={topY + 5} r="2.6" fill="#f472b6" />
          </g>
        ),
      };
    case 'mysi-jade-dragon':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="1.9" strokeLinejoin="round">
            <path d={`M42 ${topY + 5} Q26 ${topY - 4} 29 ${topY - 22} Q38 ${topY - 10} 47 ${topY + 1} Z`} fill="#facc15" />
            <path d={`M70 ${topY + 5} Q86 ${topY - 4} 83 ${topY - 22} Q74 ${topY - 10} 65 ${topY + 1} Z`} fill="#facc15" />
            <path d={`M45 ${topY + 4} Q56 ${topY - 12} 67 ${topY + 4} Z`} fill="#14b8a6" />
            <circle cx="56" cy={topY - 3} r="3.8" fill="#fef08a" />
          </g>
        ),
      };
    case 'mysi-gold-ronin':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="2" strokeLinejoin="round">
            <path d={`M24 ${topY + 7} Q56 ${topY - 15} 88 ${topY + 7} Z`} fill="#fbbf24" />
            <path d={`M41 ${topY - 1} Q31 ${topY - 16} 47 ${topY - 9} Z`} fill="#fef08a" />
            <path d={`M71 ${topY - 1} Q81 ${topY - 16} 65 ${topY - 9} Z`} fill="#fef08a" />
            <polygon points={`56,${topY - 18} 61,${topY - 8} 56,${topY} 51,${topY - 8}`} fill="#f59e0b" />
          </g>
        ),
      };
    case 'mysi-nova-hyper':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="1.9" strokeLinejoin="round">
            <polygon points={`34,${topY + 5} 24,${topY - 14} 42,${topY - 5} 56,${topY - 24} 70,${topY - 5} 88,${topY - 14} 78,${topY + 5}`} fill="#fde047" />
            <polygon points={`46,${topY + 4} 56,${topY - 15} 66,${topY + 4}`} fill="#f43f5e" />
            <circle cx="56" cy={topY - 4} r="3.5" fill="#ffffff" />
          </g>
        ),
      };
    case 'mysi-hyper':
      return {
        replacesHat: true,
        node: (
          <g stroke={inkColor} strokeWidth="1.9" strokeLinejoin="round">
            <polygon points={`42,${topY + 5} 30,${topY - 16} 41,${topY - 11} 37,${topY - 22} 50,${topY - 1}`} fill="#facc15" />
            <polygon points={`70,${topY + 5} 82,${topY - 16} 71,${topY - 11} 75,${topY - 22} 62,${topY - 1}`} fill="#facc15" />
            <polygon points={`56,${topY - 10} 61,${topY - 2} 56,${topY + 5} 51,${topY - 2}`} fill="#fef08a" />
          </g>
        ),
      };
    default:
      return null;
  }
}

/** Upgraded themed 2D accessories (Viking helmet, bespoke per-skin hats, 3-tier flame crown, cyber visor, halo, etc.). */
export const AccessoryOverlay: React.FC<{
  skinId?: string;
  accessory: SkinAccessory;
  accentColor: string;
  inkColor: string;
  theme: SkinThemeSpec;
  topY?: number;
  skipGlasses?: boolean;
  skipHeadband?: boolean;
  isMoving?: boolean;
  isAttacking?: boolean;
}> = ({
  skinId,
  accessory,
  accentColor,
  inkColor,
  theme,
  topY = 14,
  skipGlasses = false,
  skipHeadband = false,
  isMoving = false,
  isAttacking = false,
}) => {
  if (theme.isViking) {
    return (
      <g stroke={inkColor} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
        {/* Curved Viking horns */}
        <path d={`M36 ${topY + 6} C22 ${topY + 2}, 16 ${topY - 12}, 22 ${topY - 22} C26 ${topY - 12}, 32 ${topY - 6}, 40 ${topY - 1} Z`} fill="#fef3c7" />
        <path d={`M76 ${topY + 6} C90 ${topY + 2}, 96 ${topY - 12}, 90 ${topY - 22} C86 ${topY - 12}, 80 ${topY - 6}, 72 ${topY - 1} Z`} fill="#fef3c7" />
        {/* Steel dome */}
        <path d={`M35 ${topY + 8} C35 ${topY - 11}, 77 ${topY - 11}, 77 ${topY + 8} Z`} fill="#94a3b8" />
        <path d={`M44 ${topY + 2} Q50 ${topY - 6} 62 ${topY - 5}`} fill="none" stroke="#f1f5f9" strokeWidth="2" />
        {/* Gold brow band & nose guard */}
        <rect x="33" y={topY + 5} width="46" height="6" rx="2" fill="#facc15" />
        <rect x="53.5" y={topY + 10} width="5" height="9" rx="1.5" fill="#facc15" />
        <circle cx="40" cy={topY + 8} r="1.2" fill="#78350f" stroke="none" />
        <circle cx="72" cy={topY + 8} r="1.2" fill="#78350f" stroke="none" />
      </g>
    );
  }

  const customProp = renderCustomSkinProp2D(skinId, theme, inkColor, topY);
  const skipGenericHat = Boolean(
    customProp?.replacesHat && (accessory === 'crown' || accessory === 'halo' || accessory === 'flames')
  );
  if (customProp && (accessory === 'none' || skipGenericHat)) {
    return <>{customProp.node}</>;
  }

  if (accessory === 'none') return null;

  const wrap = (el: React.ReactNode) =>
    customProp ? (
      <g>
        {el}
        {customProp.node}
      </g>
    ) : (
      <>{el}</>
    );

  if (accessory === 'crown') {
    const isHyper = theme.archetype === 'hyper';
    const isFrost = theme.archetype === 'frost';
    const crownFill = isHyper ? '#f0abfc' : isFrost ? '#bae6fd' : '#facc15';
    return wrap(
      <g>
        <path
          d={`M39 ${topY + 3} C42 ${topY - 12}, 70 ${topY - 12}, 73 ${topY + 3} Z`}
          fill={isHyper ? '#6b21a8' : isFrost ? '#0284c7' : '#991b1b'}
          stroke={inkColor}
          strokeWidth="1.6"
        />
        <path
          d={`M33 ${topY + 6} L37 ${topY - 12} L47 ${topY - 2} L56 ${topY - 18} L65 ${topY - 2} L75 ${topY - 12} L79 ${topY + 6} Z`}
          fill={crownFill}
          stroke={inkColor}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <circle cx="37" cy={topY - 13} r="2.2" fill="#fef9c3" stroke={inkColor} strokeWidth="1.3" />
        <circle cx="56" cy={topY - 19} r="2.8" fill="#fef9c3" stroke={inkColor} strokeWidth="1.4" />
        <circle cx="75" cy={topY - 13} r="2.2" fill="#fef9c3" stroke={inkColor} strokeWidth="1.3" />
        <rect x="33" y={topY + 1} width="46" height="5.2" rx="1.6" fill={isHyper ? '#a855f7' : isFrost ? '#38bdf8' : '#eab308'} stroke={inkColor} strokeWidth="1.7" />
        <polygon points={`56,${topY - 7} 59.5,${topY - 2.5} 56,${topY + 1.5} 52.5,${topY - 2.5}`} fill={isHyper ? '#06b6d4' : '#ef4444'} stroke="none" />
        <circle cx="43.5" cy={topY - 1.5} r="1.9" fill={isHyper ? '#facc15' : '#10b981'} stroke="none" />
        <circle cx="68.5" cy={topY - 1.5} r="1.9" fill={isHyper ? '#facc15' : '#38bdf8'} stroke="none" />
      </g>
    );
  }

  if (accessory === 'halo') {
    const haloCol = theme.archetype === 'angel' || theme.archetype === 'gold' ? '#facc15' : theme.glowColor || '#eab308';
    return wrap(
      <g className="anim-float-soft">
        <ellipse cx="56" cy={topY - 7} rx="22" ry="6.2" fill="none" stroke={haloCol} strokeWidth="6.5" opacity="0.34" />
        <ellipse cx="56" cy={topY - 7} rx="21" ry="5.6" fill="none" stroke={haloCol} strokeWidth="3.8" />
        <ellipse cx="56" cy={topY - 7} rx="21" ry="5.6" fill="none" stroke="#fef9c3" strokeWidth="1.5" />
      </g>
    );
  }

  if (accessory === 'headband' && !skipHeadband) {
    const bandCol = theme.headbandColor || '#dc2626';
    return wrap(
      <g>
        <path
          d={`M31 ${topY + 14} Q56 ${topY + 19} 81 ${topY + 14}`}
          fill="none"
          stroke={bandCol}
          strokeWidth="5.4"
          strokeLinecap="round"
        />
        <rect x="49" y={topY + 12} width="14" height="6" rx="1.6" fill="#e2e8f0" stroke={inkColor} strokeWidth="1.5" />
        <circle cx="56" cy={topY + 15} r="1.4" fill={bandCol} stroke="none" />
        <g className={isMoving || isAttacking ? 'anim-ribbon-flutter' : undefined}>
          <path
            d={`M80 ${topY + 14} L96 ${topY + 8} M80 ${topY + 15.5} L95 ${topY + 22}`}
            stroke={bandCol}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </g>
      </g>
    );
  }

  if (accessory === 'glasses' && !skipGlasses) {
    const lensCol = theme.archetype === 'classic' ? '#0f172a' : theme.darkColor || '#0f172a';
    return wrap(
      <g>
        <rect x="36.5" y={topY + 18.5} width="16.5" height="9.5" rx="2.5" fill={lensCol} stroke={inkColor} strokeWidth="2.1" />
        <rect x="59" y={topY + 18.5} width="16.5" height="9.5" rx="2.5" fill={lensCol} stroke={inkColor} strokeWidth="2.1" />
        <line x1="39.5" y1={topY + 25.5} x2="46.5" y2={topY + 20.5} stroke={theme.glowColor || '#ffffff'} strokeWidth="1.6" strokeLinecap="round" opacity="0.82" />
        <line x1="62" y1={topY + 25.5} x2="69" y2={topY + 20.5} stroke={theme.glowColor || '#ffffff'} strokeWidth="1.6" strokeLinecap="round" opacity="0.82" />
        <line x1="53" y1={topY + 23} x2="59" y2={topY + 23} stroke={inkColor} strokeWidth="2.6" />
      </g>
    );
  }

  if (accessory === 'cyber') {
    const visorCol = theme.glowColor || accentColor || '#22d3ee';
    return wrap(
      <g>
        <rect x="33.5" y={topY + 16} width="45" height="12.5" rx="3.5" fill="#0f172a" stroke={inkColor} strokeWidth="2.2" />
        <rect x="36" y={topY + 18.5} width="40" height="7.5" rx="2" fill={visorCol} fillOpacity="0.68" stroke="none" />
        <line x1="38.5" y1={topY + 22.2} x2="73.5" y2={topY + 22.2} stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        {/* Side micro-antenna */}
        <line x1="78.5" y1={topY + 18} x2="84" y2={topY + 9} stroke={inkColor} strokeWidth="2" strokeLinecap="round" />
        <circle cx="84.5" cy={topY + 8.5} r="2.2" fill={visorCol} stroke={inkColor} strokeWidth="1.1" />
      </g>
    );
  }

  if (accessory === 'flames') {
    return wrap(
      <g>
        <g className="anim-flame-flicker">
          <path
            d={`M29 ${topY + 10} Q22 ${topY - 9} 36 ${topY - 3} Q40 ${topY - 21} 50 ${topY - 7} Q56 ${topY - 26} 62 ${topY - 7} Q72 ${topY - 20} 76 ${topY - 3} Q90 ${topY - 9} 83 ${topY + 10} Q68 ${topY + 14} 56 ${topY + 12} Q44 ${topY + 14} 29 ${topY + 10} Z`}
            fill="#dc2626"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>
        <g className="anim-flame-flicker-b">
          <path
            d={`M35 ${topY + 10} Q32 ${topY - 3} 42 ${topY + 1} Q47 ${topY - 13} 54 ${topY - 2} Q58 ${topY - 16} 64 ${topY - 2} Q71 ${topY - 12} 74 ${topY + 1} Q82 ${topY - 2} 77 ${topY + 10} Z`}
            fill={theme.glowColor || '#f97316'}
            stroke="none"
          />
        </g>
        <path
          d={`M43 ${topY + 10} Q44 ${topY + 1} 51 ${topY + 4} Q56 ${topY - 7} 61 ${topY + 4} Q68 ${topY + 1} 69 ${topY + 10} Z`}
          fill="#fef08a"
          stroke="none"
        />
      </g>
    );
  }

  if (accessory === 'spark') {
    const sCol = theme.glowColor || accentColor;
    return wrap(
      <g stroke="none">
        <polygon points={`22,${topY + 2} 24,${topY + 8} 30,${topY + 10} 24,${topY + 12} 22,${topY + 18} 20,${topY + 12} 14,${topY + 10} 20,${topY + 8}`} fill={sCol} className="anim-spark-twinkle" />
        <polygon points={`90,${topY + 4} 92,${topY + 9.5} 97.5,${topY + 11.5} 92,${topY + 13.5} 90,${topY + 19} 88,${topY + 13.5} 82.5,${topY + 11.5} 88,${topY + 9.5}`} fill={theme.secondaryColor || '#fef08a'} className="anim-spark-twinkle" style={{ animationDelay: '-0.48s' }} />
      </g>
    );
  }

  return customProp ? <>{customProp.node}</> : null;
};

/** Back-layer animated run/dash stage VFX: scrolling notebook runway, speed lines & dash afterimage arc. */
export const StageRunVfxBack: React.FC<{
  theme: SkinThemeSpec;
  isThemed: boolean;
  mode?: 'walk' | 'run' | 'dash';
}> = ({ theme, isThemed, mode = 'run' }) => {
  const lineCol = isThemed ? theme.glowColor : mode === 'dash' ? '#0284c7' : '#64748b';
  const tickCol = isThemed ? theme.trailColor : '#94a3b8';
  const coreCol = isThemed ? theme.secondaryColor : '#38bdf8';
  const isWalk = mode === 'walk';
  const isDash = mode === 'dash';
  return (
    <g strokeLinecap="round">
      <line x1="-68" y1="106" x2="178" y2="106" stroke={tickCol} strokeWidth="2" opacity={isWalk ? '0.28' : isDash ? '0.52' : '0.42'} />
      <g
        className="anim-ground-scroll"
        stroke={tickCol}
        strokeWidth={isDash ? '3' : '2.4'}
        opacity={isWalk ? '0.45' : isDash ? '0.82' : '0.68'}
        style={isWalk ? { animationDuration: '0.78s' } : isDash ? { animationDuration: '0.16s' } : undefined}
      >
        {[-72, -36, 0, 36, 72, 108, 144, 180].map((gx) => (
          <line key={gx} x1={gx} y1="106" x2={gx + (isWalk ? 10 : isDash ? 24 : 16)} y2="106" />
        ))}
      </g>
      {isDash && (
        <g className="anim-dash-ghost">
          <ellipse cx="42" cy="58" rx="22" ry="30" fill={lineCol} opacity="0.28" />
          <ellipse cx="26" cy="58" rx="14" ry="22" fill={coreCol} opacity="0.24" />
          <path d="M58 26 Q32 58 58 90" fill="none" stroke={coreCol} strokeWidth="4" opacity="0.72" />
          <ellipse cx="14" cy="58" rx="8" ry="28" fill="none" stroke={lineCol} strokeWidth="2.8" opacity="0.65" />
        </g>
      )}
      {!isWalk && (
        <>
          <line x1="88" y1="20" x2={isDash ? '164' : '138'} y2="20" stroke={lineCol} strokeWidth={isDash ? '3.4' : '2.6'} className={isDash ? 'anim-dash-streak' : 'anim-speed-line'} />
          <line x1="104" y1="44" x2={isDash ? '184' : '162'} y2="44" stroke={isDash ? coreCol : lineCol} strokeWidth={isDash ? '4.2' : '3.2'} className={isDash ? 'anim-dash-streak' : 'anim-speed-line'} style={{ animationDelay: '-0.12s' }} />
          <line x1="86" y1="68" x2={isDash ? '168' : '140'} y2="68" stroke={lineCol} strokeWidth={isDash ? '3.2' : '2.4'} className={isDash ? 'anim-dash-streak' : 'anim-speed-line'} style={{ animationDelay: '-0.24s' }} />
          <line x1="96" y1="88" x2={isDash ? '176' : '150'} y2="88" stroke={isDash ? coreCol : lineCol} strokeWidth={isDash ? '2.8' : '2.2'} className={isDash ? 'anim-dash-streak' : 'anim-speed-line'} style={{ animationDelay: '-0.06s' }} />
          {isDash && (
            <line x1="78" y1="56" x2="178" y2="56" stroke="#ffffff" strokeWidth="2.6" opacity="0.88" className="anim-dash-streak" style={{ animationDelay: '-0.18s' }} />
          )}
        </>
      )}
    </g>
  );
};

/** Front-layer animated foot puffs kicking up during walk/run/dash preview (themed per skin!). */
export const StageRunVfxFront: React.FC<{
  theme: SkinThemeSpec;
  isThemed: boolean;
  mode?: 'walk' | 'run' | 'dash';
}> = ({ theme, isThemed, mode = 'run' }) => {
  const isFire = isThemed && (theme.archetype === 'flame' || theme.archetype === 'magma' || theme.archetype === 'salsa');
  const isFrost = isThemed && theme.archetype === 'frost';
  const isStar = isThemed && (theme.archetype === 'galaxy' || theme.archetype === 'gold' || theme.archetype === 'angel' || theme.archetype === 'rainbow' || theme.archetype === 'hyper');
  const isSakura = isThemed && theme.archetype === 'sakura';
  const puffCol = isThemed ? theme.trailColor : mode === 'dash' ? '#bae6fd' : '#cbd5e1';

  const delays =
    mode === 'walk'
      ? ['0s', '-0.32s']
      : mode === 'dash'
        ? ['0s', '-0.09s', '-0.18s', '-0.27s']
        : ['0s', '-0.14s', '-0.28s'];
  return (
    <g stroke="none">
      {mode === 'dash' && (
        <path
          d="M78 26 Q98 58 78 90"
          fill="none"
          stroke={isThemed ? theme.secondaryColor : '#e0f2fe'}
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0.72"
          className="anim-dash-ghost"
        />
      )}
      {delays.map((delay, i) => (
        <g
          key={i}
          className="anim-dust-puff"
          style={{
            animationDelay: delay,
            animationDuration: mode === 'dash' ? '0.32s' : undefined,
          }}
        >
          {isFire ? (
            <path
              d={`M${30 - i * 4} ${102 - i * 2} Q${22 - i * 4} ${92 - i * 2} ${32 - i * 4} ${88 - i * 2} Q${38 - i * 4} ${94 - i * 2} ${30 - i * 4} ${102 - i * 2} Z`}
              fill={i === 1 ? '#fde047' : theme.glowColor || '#f97316'}
            />
          ) : isFrost ? (
            <polygon
              points={`${30 - i * 4},${91 - i * 2} ${35 - i * 4},${97 - i * 2} ${30 - i * 4},${103 - i * 2} ${25 - i * 4},${97 - i * 2}`}
              fill={i === 1 ? '#ffffff' : '#bae6fd'}
              stroke="#0284c7"
              strokeWidth="1"
            />
          ) : isStar ? (
            <polygon
              points={`${30 - i * 4},${91 - i * 2} ${32 - i * 4},${95 - i * 2} ${36 - i * 4},${97 - i * 2} ${32 - i * 4},${99 - i * 2} ${30 - i * 4},${103 - i * 2} ${28 - i * 4},${99 - i * 2} ${24 - i * 4},${97 - i * 2} ${28 - i * 4},${95 - i * 2}`}
              fill={i === 1 ? '#fef08a' : theme.glowColor}
            />
          ) : isSakura ? (
            <path
              d={`M${28 - i * 4} ${95 - i * 2} Q${36 - i * 4} ${90 - i * 2} ${34 - i * 4} ${100 - i * 2} Q${26 - i * 4} ${102 - i * 2} ${28 - i * 4} ${95 - i * 2} Z`}
              fill={i === 1 ? '#fbcfe8' : '#f472b6'}
            />
          ) : (
            <circle cx={30 - i * 4} cy={98 - i * 2} r={(mode === 'dash' ? 6.2 : 5) - i * 0.8} fill={puffCol} opacity="0.88" />
          )}
        </g>
      ))}
    </g>
  );
};

function renderAddonBadge(addon: ProjectileAddonKind, theme: SkinThemeSpec) {
  if (addon === 'none') return null;
  if (addon === 'flame' || addon === 'chili') {
    return (
      <path
        d="M-12 -10 Q-22 -4 -18 0 Q-22 6 -12 10 Q-6 14 2 8 Q-4 0 2 -8 Q-6 -14 -12 -10 Z"
        fill={addon === 'chili' ? '#ef4444' : theme.glowColor || '#f97316'}
        opacity="0.92"
      />
    );
  }
  if (addon === 'ice' || addon === 'crystal') {
    return (
      <g fill={addon === 'ice' ? '#e0f2fe' : theme.secondaryColor} stroke={theme.outlineColor} strokeWidth="1.2">
        <polygon points="0,-16 4,-10 0,-6 -4,-10" />
        <polygon points="0,16 4,10 0,6 -4,10" />
      </g>
    );
  }
  if (addon === 'sakura') {
    return (
      <g fill="#fbcfe8" stroke="#ec4899" strokeWidth="1">
        <path d="M-8 -11 Q-1 -15 -2 -7 Q-10 -6 -8 -11 Z" />
        <path d="M-8 11 Q-1 15 -2 7 Q-10 6 -8 11 Z" />
      </g>
    );
  }
  if (addon === 'bolt' || addon === 'cyber') {
    return (
      <polyline
        points="-14,-10 -6,-6 -10,0 -2,4 -12,10"
        fill="none"
        stroke={theme.secondaryColor || '#fef08a'}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }
  if (addon === 'star' || addon === 'gold' || addon === 'angel') {
    return (
      <polygon
        points="-10,-12 -8,-8 -4,-6 -8,-4 -10,0 -12,-4 -16,-6 -12,-8"
        fill="#fef08a"
      />
    );
  }
  if (addon === 'hyper' || addon === 'rainbow') {
    return (
      <circle cx="0" cy="0" r="14" fill="none" stroke={theme.glowColor} strokeWidth="2.4" strokeDasharray="6 4" />
    );
  }
  if (addon === 'toxic') {
    return (
      <g fill={theme.glowColor} stroke={theme.darkColor} strokeWidth="1">
        <circle cx="-11" cy="-9" r="3.4" />
        <circle cx="-9" cy="10" r="2.8" />
      </g>
    );
  }
  if (addon === 'shadow' || addon === 'rune') {
    return (
      <circle cx="0" cy="0" r="13.5" fill="none" stroke={addon === 'shadow' ? theme.darkColor : theme.glowColor} strokeWidth="2.2" strokeDasharray="5 5" />
    );
  }
  return null;
}

/** Looping 2D attack VFX for the collection showcase: slash arc, themed fighter projectile & impact burst. */
export const StageAttackVfx: React.FC<{
  fighterId: string;
  skinId: string;
  theme: SkinThemeSpec;
  isThemed: boolean;
  accent: string;
  secondary: string;
  ink: string;
  uid: string;
}> = ({ fighterId, skinId, theme, isThemed, accent, secondary, ink, uid }) => {
  const glow = isThemed ? theme.glowColor : accent;
  const core = isThemed ? theme.secondaryColor : '#fef08a';
  const dark = isThemed ? theme.darkColor : '#1e1b4b';
  const prim = isThemed ? theme.primaryColor : accent;
  const isFireProj = isThemed && (theme.projAddon === 'flame' || theme.projAddon === 'chili');

  if (fighterId === 'doublemark') {
    const leftBeam = isThemed ? prim : '#a855f7';
    const rightBeam = isThemed ? glow : '#06b6d4';
    return (
      <g>
        <g transform="translate(86 58)">
          <g className="anim-vfx-beam">
            <rect x="0" y="-17" width="126" height="34" rx="10" fill={dark} opacity="0.72" />
            <rect x="0" y="-12" width="126" height="9" rx="4" fill={leftBeam} />
            <rect x="0" y="3" width="126" height="9" rx="4" fill={rightBeam} />
            <rect x="0" y="-3.5" width="126" height="7" rx="3" fill="#ffffff" />
            <polygon points="-2,-18 6,-6 18,0 6,6 -2,18 -6,6 -16,0 -6,-6" fill={core} />
          </g>
        </g>
      </g>
    );
  }

  return (
    <g>
      {/* Crescent melee strike slash right in front of the fighter */}
      <g transform="translate(76 58)">
        <g className="anim-vfx-slash">
          <path
            d="M-6 -32 C20 -26, 30 -8, 30 0 C30 8, 20 26, -6 32 C10 18, 14 8, 14 0 C14 -8, 10 -18, -6 -32 Z"
            fill={isThemed ? `url(#slash-${uid})` : glow}
            stroke={ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M2 -22 C16 -14, 21 -5, 21 0 C21 5, 16 14, 2 22 C10 12, 13 5, 13 0 C13 -5, 10 -12, 2 -22 Z"
            fill="#ffffff"
            opacity="0.78"
          />
        </g>
      </g>

      {/* Flying fighter- & skin-themed projectile */}
      <g transform="translate(88 58)">
        <g className="anim-vfx-proj">
          {/* Speed trail */}
          <path d="M-36 -5 L-4 -10 L-4 10 L-36 5 L-24 0 Z" fill={glow} opacity="0.62" />
          <path d="M-24 -2.5 L-2 -5 L-2 5 L-24 2.5 Z" fill={core} opacity="0.88" />

          {isThemed && renderAddonBadge(theme.projAddon, theme)}

          {(fighterId === 'woren' || fighterId === 'circle-master') && (
            <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
              <rect x="-14" y="-5" width="24" height="10" rx="1.5" fill={isThemed ? theme.weaponColor : fighterId === 'woren' ? '#facc15' : secondary} />
              <polygon points="10,-5 22,0 10,5" fill="#fde68a" />
              <polygon points="17,-2.2 22,0 17,2.2" fill={ink} stroke="none" />
              <rect x="-18" y="-5" width="5" height="10" rx="1.5" fill="#fb7185" />
            </g>
          )}

          {fighterId === 'liner' && (
            <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
              <rect x="-16" y="-6" width="34" height="12" rx="2" fill={prim} />
              <path d="M-10 -6 V-1 M-4 -6 V-3 M2 -6 V-1 M8 -6 V-3 M14 -6 V-1" strokeWidth="1.6" />
            </g>
          )}

          {fighterId === 'sensei-ekierka' && (
            <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
              <polygon points="-11,-11 16,10 -11,10" fill={prim} />
              <polygon points="-6,-4 6,6 -6,6" fill="#ffffff" fillOpacity="0.8" />
            </g>
          )}

          {fighterId === 'mysi-ninja' && (
            <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
              <polygon points="0,-14 4,-4 14,0 4,4 0,14 -4,4 -14,0 -4,-4" fill={isThemed ? glow : '#e0f2fe'} />
              <circle cx="0" cy="0" r="2.8" fill={prim} />
            </g>
          )}

          {fighterId === 'takis' && (
            <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
              <rect x="-15" y="-5.5" width="30" height="11" rx="4" fill={prim} />
              <circle cx="-6" cy="-1" r="1.4" fill={core} stroke="none" />
              <circle cx="4" cy="2" r="1.5" fill="#ffffff" stroke="none" />
              <circle cx="10" cy="-2" r="1.3" fill={core} stroke="none" />
            </g>
          )}

          {fighterId === 'klucz' && (
            <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
              <circle cx="-11" cy="0" r="7" fill={isThemed ? theme.weaponColor : '#facc15'} />
              <circle cx="-11" cy="0" r="2.4" fill="#ffffff" stroke="none" />
              <rect x="-5" y="-3" width="18" height="6" rx="1.5" fill={isThemed ? theme.weaponColor : '#facc15'} />
              <path d="M5 3 V9 H10 V6 H13 V9" fill={secondary} />
            </g>
          )}

          {fighterId === 'marchewkowy-kolor' && (
            <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
              <path d="M-12 -6 L-20 -10 M-12 0 L-22 0 M-12 6 L-20 10" stroke={theme.flameWick ? '#f97316' : '#16a34a'} strokeWidth="2.8" strokeLinecap="round" />
              <polygon points="-12,-7 18,0 -12,7" fill={skinId === 'marchew-guacamole' ? '#65a30d' : isThemed ? prim : '#f97316'} />
              {skinId === 'marchew-guacamole' && (
                <>
                  <circle cx="-5" cy="-1" r="1.8" fill="#ef4444" stroke="none" />
                  <circle cx="3" cy="1" r="1.6" fill="#fde047" stroke="none" />
                </>
              )}
            </g>
          )}

          {fighterId === 'admiros' && (
            <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
              <polygon points="0,-13 13,0 0,13 -13,0" fill={glow} />
              <polygon points="0,-6.5 6.5,0 0,6.5 -6.5,0" fill={core} stroke="none" />
            </g>
          )}

          {(fighterId === 'murphy-jr' ||
            fighterId === 'murphy-o' ||
            fighterId === 'kregielon' ||
            fighterId === 'carlos' ||
            fighterId === 'claytom') && (
            <g>
              {isFireProj ? (
                <g stroke={ink} strokeWidth="1.8" strokeLinejoin="round">
                  <path d="M-18 0 Q-10 -15 8 -9 Q18 -4 20 0 Q18 4 8 9 Q-10 15 -18 0 Z" fill="#dc2626" />
                  <path d="M-10 0 Q-4 -10 8 -5 Q14 -2 15 0 Q14 2 8 5 Q-4 10 -10 0 Z" fill={glow} stroke="none" />
                  <circle cx="6" cy="0" r="5" fill="#fef08a" stroke="none" />
                </g>
              ) : (
                <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
                  <path d="M-14 0 Q-6 -12 8 -8 Q16 -4 16 0 Q16 4 8 8 Q-6 12 -14 0 Z" fill={glow} />
                  <circle cx="5" cy="0" r="5.2" fill={core} stroke="none" />
                  <circle cx="7" cy="-2" r="2" fill="#ffffff" stroke="none" />
                </g>
              )}
            </g>
          )}
        </g>
      </g>

      {/* Timed impact starburst flash + expanding shockwave ring at the end of the runway */}
      <g transform="translate(198 58)">
        <g className="anim-vfx-shockwave">
          <circle cx="0" cy="0" r="18" fill="none" stroke={glow} strokeWidth="4.2" opacity="0.88" />
          <circle cx="0" cy="0" r="12" fill="none" stroke={core} strokeWidth="2" opacity="0.92" />
        </g>
        <g className="anim-vfx-impact" stroke={ink} strokeWidth="1.4" strokeLinejoin="round">
          <polygon
            points="0,-24 6,-7 22,-12 10,0 22,12 6,7 0,24 -6,7 -22,12 -10,0 -22,-12 -6,-7"
            fill={glow}
          />
          <polygon
            points="0,-13 3.5,-3.5 13,0 3.5,3.5 0,13 -3.5,3.5 -13,0 -3.5,-3.5"
            fill={core}
            stroke="none"
          />
          <circle cx="0" cy="0" r="4" fill="#ffffff" stroke="none" />
        </g>
      </g>
    </g>
  );
};

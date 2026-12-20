import React, { useId } from 'react';
import { getSkinForFighter } from '../shared/gameData';
import { SkinThemeSpec, getSkinTheme, isNonDefaultTheme } from '../shared/skinThemes';
import {
  AccessoryOverlay,
  FlameWick2D,
  SkinAuraBack,
  SkinAuraFront,
  SkinDefs,
  StageAttackVfx,
  StageRunVfxBack,
  StageRunVfxFront,
} from './SkinFx2D';

export type FighterAnimMotion = 'idle' | 'walk' | 'run' | 'jump' | 'dash';

interface FighterSpriteProps {
  fighterId: string;
  skinId?: string;
  size?: number;
  facing?: 1 | -1;
  motion?: FighterAnimMotion;
  isAttacking?: boolean;
  attackLoop?: boolean;
  showStageVfx?: boolean;
  isHit?: boolean;
  isShielded?: boolean;
  isSpinning?: boolean;
  isCountering?: boolean;
  isStunned?: boolean;
  className?: string;
}

function getUniqueMotionClass(
  fighterId: string,
  motion: FighterAnimMotion,
  theme: SkinThemeSpec
): string {
  if (motion === 'jump') return '';
  if (motion === 'dash') return 'anim-dash-burst';
  const isHover = theme.anim.hoverY > 0.08;
  if (motion === 'idle') return isHover ? 'anim-idle-hover' : 'anim-idle';

  const isRun = motion === 'run';
  if (isRun) {
    if (isHover) return 'anim-run-float';
    if (theme.attackStyle === 'frost-glide') return 'anim-run-glide';
    if (theme.attackStyle === 'heavy-magma') return 'anim-run-stomp';
    if (theme.attackStyle === 'slime-bounce') return 'anim-run-squish';
    if (theme.attackStyle === 'spark-zip' || theme.attackStyle === 'shadow-flick') return 'anim-run-patter';
  }

  const prefix = isRun ? 'anim-run-' : 'anim-walk-';
  switch (fighterId) {
    case 'woren':
    case 'doublemark':
    case 'takis':
    case 'klucz':
    case 'marchewkowy-kolor':
      return `${prefix}hop`;
    case 'murphy-o':
    case 'claytom':
      return `${prefix}stomp`;
    case 'murphy-jr':
    case 'circle-master':
    case 'mysi-ninja':
      return `${prefix}patter`;
    case 'carlos':
      return `${prefix}squish`;
    case 'liner':
    case 'sensei-ekierka':
    case 'admiros':
      return `${prefix}glide`;
    case 'kregielon':
      return `${prefix}rock`;
    default:
      return `${prefix}hop`;
  }
}

function getUniqueAttackClass(fighterId: string, theme: SkinThemeSpec): string {
  switch (theme.attackStyle) {
    case 'blaze':
      return 'anim-atk-blaze';
    case 'sakura-whirl':
    case 'martial-spin':
    case 'hyper-overdrive':
      return 'anim-atk-spin';
    case 'shadow-flick':
    case 'frost-glide':
    case 'spark-zip':
      return 'anim-atk-lunge';
    case 'heavy-magma':
      return 'anim-atk-slam';
    case 'cyber-snap':
      return 'anim-atk-cyber';
    case 'cosmic-float':
      return 'anim-atk-float';
    default:
      break;
  }
  switch (fighterId) {
    case 'sensei-ekierka':
    case 'circle-master':
    case 'klucz':
      return 'anim-atk-spin';
    case 'marchewkowy-kolor':
    case 'takis':
      return 'anim-atk-drill';
    case 'mysi-ninja':
    case 'liner':
      return 'anim-atk-lunge';
    case 'kregielon':
    case 'murphy-o':
    case 'claytom':
    case 'woren':
      return 'anim-atk-slam';
    case 'carlos':
      return 'anim-atk-squeeze';
    case 'doublemark':
      return 'anim-atk-twin';
    case 'admiros':
      return 'anim-atk-float';
    case 'murphy-jr':
      return 'anim-atk-blaze';
    default:
      return 'anim-atk-default';
  }
}

function getUniqueAttackTransform(fighterId: string): string {
  switch (fighterId) {
    case 'woren':
      return 'translateX(12px) translateY(-4px) rotate(9deg) scale(1.09)';
    case 'murphy-o':
      return 'translateX(14px) translateY(-2px) scaleX(1.13) scaleY(0.92)';
    case 'murphy-jr':
      return 'translateX(12px) translateY(-6px) rotate(11deg) scale(1.1)';
    case 'carlos':
      return 'translateX(11px) scaleX(1.18) scaleY(0.86)';
    case 'claytom':
      return 'translateX(14px) translateY(3px) rotate(7deg) scaleX(1.19) scaleY(0.88)';
    case 'liner':
      return 'translateX(16px) rotate(6deg) scaleX(1.12) scaleY(0.93)';
    case 'sensei-ekierka':
      return 'translateX(13px) rotate(-8deg) scale(1.09)';
    case 'doublemark':
      return 'translateX(12px) translateY(-2px) scale(1.11)';
    case 'circle-master':
      return 'translateX(12px) rotate(10deg) scale(1.07)';
    case 'kregielon':
      return 'translateX(13px) scaleX(1.18) scaleY(0.92)';
    case 'admiros':
      return 'translateX(11px) translateY(-5px) rotate(5deg) scale(1.08)';
    case 'takis':
      return 'translateX(15px) translateY(-2px) rotate(9deg) scale(1.1)';
    case 'klucz':
      return 'translateX(13px) rotate(10deg) scale(1.09)';
    case 'marchewkowy-kolor':
      return 'translateX(14px) translateY(-4px) rotate(8deg) scale(1.09)';
    case 'mysi-ninja':
      return 'translateX(18px) translateY(-3px) rotate(8deg) scaleX(1.16) scaleY(0.89)';
    default:
      return 'translateX(8px)';
  }
}

export const FighterSprite: React.FC<FighterSpriteProps> = ({
  fighterId,
  skinId = 'default',
  size = 112,
  facing = 1,
  motion = 'idle',
  isAttacking = false,
  attackLoop = false,
  showStageVfx = false,
  isHit = false,
  isShielded = false,
  isSpinning = false,
  isCountering = false,
  isStunned = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const skin = getSkinForFighter(fighterId, skinId);
  const theme = getSkinTheme(fighterId, skin.id);
  const isThemed = isNonDefaultTheme(theme);
  const isCompact = size <= 54;

  const ink = isHit ? '#dc2626' : skin.inkColor;
  const fill = isHit ? '#fee2e2' : skin.fillColor;
  const accent = skin.accentColor;
  const secondary = skin.secondaryColor || '#fef3c7';

  const bodyFill = isHit
    ? '#fee2e2'
    : !isThemed
      ? fill
      : theme.pattern === 'rainbow'
        ? `url(#rb-${uid})`
        : theme.pattern !== 'none'
          ? `url(#pat-${uid})`
          : `url(#bg-${uid})`;

  const isMoving = motion === 'walk' || motion === 'run' || motion === 'dash';
  const isLoopAttack = isAttacking && attackLoop;
  const bodyMotionClass = isSpinning
    ? 'anim-spin'
    : isLoopAttack
      ? getUniqueAttackClass(fighterId, theme)
      : getUniqueMotionClass(fighterId, motion, theme);

  const shadowClass = isLoopAttack
    ? 'anim-shadow-attack'
    : motion === 'dash'
      ? 'anim-shadow-dash'
      : isMoving
        ? 'anim-shadow-run'
        : 'anim-shadow-idle';

  const outerTransform = [
    `scaleX(${facing})`,
    motion === 'jump' ? 'scaleY(1.08) scaleX(0.94) translateY(-5px)' : '',
    isAttacking && !attackLoop ? getUniqueAttackTransform(fighterId) : '',
    isHit ? 'translateX(-6px) rotate(-10deg)' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const worenEyeFill = skin.id === 'default' ? '#ffedd5' : secondary;
  const admirosBeard =
    skin.id === 'admiros-santa'
      ? { main: '#f8fafc', dark: '#94a3b8', streak: '#cbd5e1' }
      : skin.id === 'admiros-referee'
        ? { main: '#334155', dark: '#0f172a', streak: '#64748b' }
        : skin.id === 'admiros-chef'
          ? { main: '#6b2f1a', dark: '#3b1509', streak: '#9a3412' }
          : skin.id === 'admiros-lumber'
            ? { main: '#b45309', dark: '#451a03', streak: '#ea580c' }
            : skin.id === 'admiros-wizard'
              ? { main: '#cbd5e1', dark: '#475569', streak: '#93c5fd' }
              : skin.id === 'admiros-viking'
                ? { main: '#ca8a04', dark: '#422006', streak: '#fde047' }
                : skin.id === 'admiros-hyper'
                  ? { main: '#4c1d95', dark: '#2e1065', streak: '#f472b6' }
                  : { main: '#78350f', dark: '#451a03', streak: '#92400e' };

  const bodyFilter =
    isThemed && showStageVfx && !isHit
      ? `drop-shadow(0 0 6px ${theme.glowColor}66) drop-shadow(0 2.5px 2px rgba(15, 23, 42, 0.22))`
      : 'drop-shadow(0 2.5px 2px rgba(15, 23, 42, 0.2))';

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${motion === 'walk' ? 'motion-walk' : ''} ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 112 112"
        width={size}
        height={size}
        className={showStageVfx ? 'overflow-visible' : undefined}
        style={{
          transform: outerTransform,
          transition: 'transform 105ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        aria-hidden="true"
      >
        <SkinDefs uid={uid} theme={theme} fill={fill} isThemed={isThemed} />

        {showStageVfx && (motion === 'run' || motion === 'walk' || motion === 'dash') && (
          <StageRunVfxBack
            theme={theme}
            isThemed={isThemed}
            mode={motion === 'dash' ? 'dash' : motion === 'walk' ? 'walk' : 'run'}
          />
        )}
          {isShielded && (
            <circle
              cx="56"
              cy="58"
              r="50"
              fill={accent}
              fillOpacity="0.16"
              stroke={accent}
              strokeWidth="2.8"
              strokeDasharray="6 4"
            />
          )}
          {isCountering && (
            <rect
              x="10"
              y="12"
              width="92"
              height="92"
              rx="12"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="3"
              strokeDasharray="8 4"
            />
          )}
          {isStunned && (
            <ellipse
              cx="56"
              cy="14"
              rx="22"
              ry="5"
              fill="none"
              stroke="#d97706"
              strokeWidth="2.4"
              strokeDasharray="4 3"
            />
          )}

          {/* Grounded shadow anchored outside the hopping body group */}
          <ellipse
            cx="56"
            cy="104"
            rx={theme.anim.hoverY > 0.08 ? 22 : 28}
            ry={theme.anim.hoverY > 0.08 ? 3.5 : 4.5}
            fill={isThemed && (theme.aura === 'fire-ring' || theme.archetype === 'magma') ? theme.darkColor : '#0f172a'}
            fillOpacity="0.18"
            className={shadowClass}
          />

          <g className={`anim-body-svg ${bodyMotionClass}`} style={{ filter: bodyFilter }}>
            {isThemed && !isHit && theme.aura !== 'none' && (
              <SkinAuraBack theme={theme} uid={uid} compact={isCompact} />
            )}

          {/* WOREN */}
          {fighterId === 'woren' && (
            <g stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M46 90 L43 101" className={isMoving ? 'anim-leg-a' : ''} strokeWidth="3.2" />
              <path d="M66 90 L69 101" className={isMoving ? 'anim-leg-b' : ''} strokeWidth="3.2" />
              <g
                className={isLoopAttack ? 'anim-weapon-atk' : undefined}
                style={!isLoopAttack && isAttacking ? { transform: 'rotate(-22deg) translateX(6px)', transformOrigin: '56px 56px' } : undefined}
              >
                <path d="M18 76 L91 29 L95 36 L22 83 Z" fill={isThemed ? theme.weaponColor : '#facc15'} />
                <polygon points="91,29 102,25 95,36" fill="#fde68a" />
                <polygon points="98,27 102,25 99,30" fill="#1e293b" stroke="none" />
                <rect x="16" y="76" width="8" height="7" rx="1.5" transform="rotate(-33 16 76)" fill="#fb7185" />
              </g>
              {theme.flameWick ? (
                <FlameWick2D x={56} y={37} theme={theme} scale={1.08} />
              ) : (
                <>
                  <path d="M56 36 Q58 24 63 19" fill="none" stroke="#78350f" strokeWidth="3.2" />
                  <path d="M57 28 Q70 21 71 30 Q62 34 57 28 Z" fill={isThemed ? theme.leafColor : accent} />
                </>
              )}
              <path d="M28 62 C24 41, 46 33, 56 41 C66 33, 88 41, 84 62 C82 87, 67 96, 56 93 C45 96, 30 87, 28 62 Z" fill={bodyFill} />
              <path d="M36 82 Q56 92 75 79" fill="none" stroke={ink} strokeOpacity="0.16" strokeWidth="4" />
              <ellipse cx="40" cy="49" rx="5" ry="9" transform="rotate(-22 40 49)" fill="#ffffff" stroke="none" opacity="0.52" />
              <circle cx="44" cy="41" r="2" fill="#ffffff" stroke="none" opacity="0.7" />
              {/* Soft rosy cheek accents */}
              <ellipse cx="37.5" cy="63.5" rx="4.1" ry="2.0" fill="#fecdd3" stroke="none" opacity="0.45" />
              <ellipse cx="74.5" cy="63.5" rx="4.1" ry="2.0" fill="#fecdd3" stroke="none" opacity="0.45" />
              {isHit ? (
                <g stroke={ink} strokeWidth="2.9" fill="none">
                  <path d="M40.5 51.5 L49.5 56 L40.5 60.5" />
                  <path d="M71.5 51.5 L62.5 56 L71.5 60.5" />
                </g>
              ) : (
                <g>
                  {/* Hollow carved circular eyes matching Kręgielon's style (NO pupils!) */}
                  <circle cx="45.5" cy="56" r="6.1" fill={worenEyeFill} stroke={ink} strokeWidth="2.8" />
                  <circle cx="66.5" cy="56" r="6.1" fill={worenEyeFill} stroke={ink} strokeWidth="2.8" />
                  <path d="M42.2 52.8 A4.3 4.3 0 0 1 48.2 52.4" fill="none" stroke="#ffffff" strokeWidth="1.2" opacity="0.6" />
                  <path d="M63.2 52.8 A4.3 4.3 0 0 1 69.2 52.4" fill="none" stroke="#ffffff" strokeWidth="1.2" opacity="0.6" />
                  {/* Confident mischievous brows (fiercer when attacking) */}
                  <path
                    d={isAttacking ? 'M38.5 46.2 L51.8 50.8 M73.5 46.2 L60.2 50.8' : 'M39.2 46.8 Q45.5 44.2 51.0 47.4 M72.8 46.8 Q66.5 44.2 61.0 47.4'}
                    fill="none"
                    stroke={ink}
                    strokeWidth="2.7"
                  />
                </g>
              )}
              {/* Crisp crimson-lined mischievous vampire-fang grin */}
              {isHit ? (
                <ellipse cx="56" cy="75.5" rx="6.2" ry="5.2" fill="#581122" stroke={ink} strokeWidth="2.5" />
              ) : (
                <g>
                  <path
                    d={isAttacking ? 'M37.5 68.5 Q56 72 74.5 68.5 Q69.5 87.5 56 88.5 Q42.5 87.5 37.5 68.5 Z' : 'M39.5 69.5 Q56 72.5 72.5 69.5 Q68 83.5 56 84.5 Q44 83.5 39.5 69.5 Z'}
                    fill="#581122"
                    stroke={ink}
                    strokeWidth="2.5"
                  />
                  {/* Warm rose tongue */}
                  <path
                    d={isAttacking ? 'M47.5 83.5 Q56 76.5 64.5 83.5 Q56 87.2 47.5 83.5 Z' : 'M49 80.5 Q56 75.5 63 80.5 Q56 83.4 49 80.5 Z'}
                    fill="#fb7185"
                    stroke="none"
                  />
                  {/* Gleaming upper teeth row */}
                  <path
                    d={isAttacking ? 'M40.5 69.6 Q56 72.2 71.5 69.6 L69.8 73.6 Q56 75.4 42.2 73.6 Z' : 'M42 70.4 Q56 72.6 70 70.4 L68.5 73.6 Q56 75.1 43.5 73.6 Z'}
                    fill="#ffffff"
                    stroke="none"
                  />
                  {/* Sharp symmetrical white vampire fangs */}
                  <polygon
                    points={isAttacking ? '43.2,71.2 46.8,79.8 50.4,72.4' : '44.5,71.8 47.4,78.4 50.3,72.7'}
                    fill="#ffffff"
                    stroke={ink}
                    strokeWidth="1.4"
                  />
                  <polygon
                    points={isAttacking ? '61.6,72.4 65.2,79.8 68.8,71.2' : '61.7,72.7 64.6,78.4 67.5,71.8'}
                    fill="#ffffff"
                    stroke={ink}
                    strokeWidth="1.4"
                  />
                  {/* Crisp upper & lower mouth outline re-stroke */}
                  <path
                    d={isAttacking ? 'M37.5 68.5 Q56 72 74.5 68.5 Q69.5 87.5 56 88.5 Q42.5 87.5 37.5 68.5 Z' : 'M39.5 69.5 Q56 72.5 72.5 69.5 Q68 83.5 56 84.5 Q44 83.5 39.5 69.5 Z'}
                    fill="none"
                    stroke={ink}
                    strokeWidth="2.4"
                  />
                </g>
              )}
              <AccessoryOverlay skinId={skin.id} accessory={skin.accessory} accentColor={accent} inkColor={ink} theme={theme} topY={32} isMoving={isMoving} isAttacking={isAttacking} />
            </g>
          )}

          {/* MURPHY O: Plump mandarin WITH MUCH LONGER sleek ballpoint pens pushed into the peel — NO hands, NO feet, NO side clips */}
          {fighterId === 'murphy-o' && (() => {
            const penCol = isThemed ? theme.primaryColor || '#1d4ed8' : '#1d4ed8';
            const penDark = '#1e3a8a';
            const dimpleCol = isThemed ? theme.darkColor : '#9a3412';
            return (
              <g stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                {/* Ground contact shadow */}
                <ellipse cx="56" cy="101" rx="22" ry="3.8" fill="#0f172a" stroke="none" opacity="0.2" />
                {/* Much longer sleek ballpoint pen legs (NO feet, NO side clips) */}
                <g transform="translate(43 63) rotate(4)">
                  <g className={isMoving ? 'anim-leg-a' : undefined}>
                    <rect x="-3.4" y="0" width="6.8" height="29" rx="1.6" fill={penCol} strokeWidth="1.8" />
                    <line x1="-1.3" y1="2" x2="-1.3" y2="23" stroke="#93c5fd" strokeWidth="1.2" opacity="0.85" />
                    <rect x="-3.5" y="21" width="7" height="6.2" rx="0.8" fill={penDark} stroke="none" />
                    <polygon points="-3.3,29 3.3,29 1.0,35 -1.0,35" fill="#cbd5e1" strokeWidth="1.4" />
                    <polygon points="-1.0,35 1.0,35 0,38.2" fill="#0f172a" stroke="none" />
                  </g>
                </g>
                <g transform="translate(69 63) rotate(-4)">
                  <g className={isMoving ? 'anim-leg-b' : undefined}>
                    <rect x="-3.4" y="0" width="6.8" height="29" rx="1.6" fill={penCol} strokeWidth="1.8" />
                    <line x1="-1.3" y1="2" x2="-1.3" y2="23" stroke="#93c5fd" strokeWidth="1.2" opacity="0.85" />
                    <rect x="-3.5" y="21" width="7" height="6.2" rx="0.8" fill={penDark} stroke="none" />
                    <polygon points="-3.3,29 3.3,29 1.0,35 -1.0,35" fill="#cbd5e1" strokeWidth="1.4" />
                    <polygon points="-1.0,35 1.0,35 0,38.2" fill="#0f172a" stroke="none" />
                  </g>
                </g>
                {/* Much longer sleek ballpoint pen arms (NO hands, NO side clips) */}
                <g transform="translate(29 45) rotate(48)">
                  <g className={isMoving ? 'anim-arm-a' : undefined}>
                    <rect x="-3.1" y="0" width="6.2" height="28" rx="1.5" fill={penCol} strokeWidth="1.7" />
                    <line x1="-1.1" y1="2" x2="-1.1" y2="22" stroke="#93c5fd" strokeWidth="1.1" opacity="0.85" />
                    <rect x="-3.2" y="20" width="6.4" height="6" rx="0.8" fill={penDark} stroke="none" />
                    <polygon points="-3,28 3,28 0.9,33.5 -0.9,33.5" fill="#cbd5e1" strokeWidth="1.3" />
                    <polygon points="-0.9,33.5 0.9,33.5 0,36.6" fill="#0f172a" stroke="none" />
                  </g>
                </g>
                <g transform="translate(83 45) rotate(-48)">
                  <g className={isLoopAttack ? 'anim-weapon-atk' : isMoving ? 'anim-arm-b' : undefined}>
                    <rect x="-3.1" y="0" width="6.2" height="28" rx="1.5" fill={penCol} strokeWidth="1.7" />
                    <line x1="-1.1" y1="2" x2="-1.1" y2="22" stroke="#93c5fd" strokeWidth="1.1" opacity="0.85" />
                    <rect x="-3.2" y="20" width="6.4" height="6" rx="0.8" fill={penDark} stroke="none" />
                    <polygon points="-3,28 3,28 0.9,33.5 -0.9,33.5" fill="#cbd5e1" strokeWidth="1.3" />
                    <polygon points="-0.9,33.5 0.9,33.5 0,36.6" fill="#0f172a" stroke="none" />
                  </g>
                </g>
                {/* Plump citrus body shifted up for much longer pen legs */}
                <ellipse cx="56" cy="46" rx="29.5" ry="25" fill={bodyFill} strokeWidth="2.6" />
                {/* Entry dimple rings where the 4 pens are pushed into the peel */}
                <ellipse cx="43.5" cy="65" rx="5.0" ry="2.0" fill={dimpleCol} stroke="none" opacity="0.56" />
                <ellipse cx="68.5" cy="65" rx="5.0" ry="2.0" fill={dimpleCol} stroke="none" opacity="0.56" />
                <ellipse cx="29" cy="45" rx="2.2" ry="4.5" transform="rotate(14 29 45)" fill={dimpleCol} stroke="none" opacity="0.5" />
                <ellipse cx="83" cy="45" rx="2.2" ry="4.5" transform="rotate(-14 83 45)" fill={dimpleCol} stroke="none" opacity="0.5" />
                {/* Soft bottom bounce shadow crescent */}
                <path d="M32 58 Q56 73 80 58 Q73 71.5 56 71.5 Q39 71.5 32 58 Z" fill="#0f172a" stroke="none" opacity="0.14" />
                {/* Glossy citrus rind sheen */}
                <ellipse cx="43" cy="31" rx="9.5" ry="4.4" transform="rotate(-22 43 31)" fill="#ffffff" stroke="none" opacity="0.46" />
                <ellipse cx="38" cy="38" rx="3.2" ry="1.8" transform="rotate(-22 38 38)" fill="#ffffff" stroke="none" opacity="0.34" />
                {/* Subtle oil-gland rind pores */}
                <circle cx="36" cy="47" r="1.2" fill={ink} stroke="none" opacity="0.24" />
                <circle cx="42" cy="57" r="1.0" fill={ink} stroke="none" opacity="0.2" />
                <circle cx="75" cy="49" r="1.2" fill={ink} stroke="none" opacity="0.24" />
                <circle cx="69" cy="58" r="1.0" fill={ink} stroke="none" opacity="0.2" />
                <circle cx="71" cy="33" r="1.1" fill={ink} stroke="none" opacity="0.2" />
                {/* Crown: 5-point star calyx, woody stem & 2 glossy veined leaves (or flame wick) */}
                {theme.flameWick ? (
                  <FlameWick2D x={56} y={20} theme={theme} scale={1.15} />
                ) : (
                  <>
                    <path d="M47 23 L51 26 L56 22 L61 26 L65 23 L62 27 L56 28 L50 27 Z" fill={isThemed ? theme.leafColor : '#15803d'} strokeWidth="1.9" />
                    <path d="M56 23 Q55 15 58 10" fill="none" stroke="#78350f" strokeWidth="3.6" />
                    <path d="M57 16 Q71 7 76 17 Q65 23 57 16 Z" fill={isThemed ? theme.leafColor : secondary} strokeWidth="2.1" />
                    <path d="M59 16 Q67 14 72 17" fill="none" stroke="#bbf7d0" strokeWidth="1.4" opacity="0.8" />
                    <path d="M55 17 Q43 10 40 18 Q48 23 55 17 Z" fill={isThemed ? theme.leafColor : '#16a34a'} strokeWidth="2.0" />
                    <path d="M53 17 Q47 16 43 18" fill="none" stroke="#bbf7d0" strokeWidth="1.2" opacity="0.7" />
                  </>
                )}
                {/* Warm blushes */}
                <ellipse cx="36" cy="49" rx="3.8" ry="1.9" fill="#f43f5e" stroke="none" opacity="0.28" />
                <ellipse cx="76" cy="49" rx="3.8" ry="1.9" fill="#f43f5e" stroke="none" opacity="0.28" />
                {/* Canon horizontal line eyes (— —) & subtle brows when attacking */}
                {isAttacking && (
                  <>
                    <line x1="38" y1="33" x2="50" y2="37" stroke={ink} strokeWidth="2.8" />
                    <line x1="74" y1="33" x2="62" y2="37" stroke={ink} strokeWidth="2.8" />
                  </>
                )}
                {isHit ? (
                  <>
                    <path d="M39 39 L47 43 L39 47" fill="none" stroke={ink} strokeWidth="3.0" />
                    <path d="M73 39 L65 43 L73 47" fill="none" stroke={ink} strokeWidth="3.0" />
                  </>
                ) : (
                  <>
                    <line x1="39" y1="42" x2="49" y2="42" stroke={ink} strokeWidth="3.4" />
                    <line x1="63" y1="42" x2="73" y2="42" stroke={ink} strokeWidth="3.4" />
                  </>
                )}
                {isHit ? (
                  <circle cx="56" cy="55" r="3.6" fill={ink} stroke="none" />
                ) : isAttacking ? (
                  <path d="M46 52 Q56 62 66 52 Z" fill="#ffffff" />
                ) : (
                  <path d="M46 53 Q56 60 66 53" fill="none" stroke={ink} strokeWidth="2.9" />
                )}
                <AccessoryOverlay skinId={skin.id} accessory={skin.accessory} accentColor={accent} inkColor={ink} theme={theme} topY={16} isMoving={isMoving} isAttacking={isAttacking} />
              </g>
            );
          })()}

          {/* MURPHY JR.: Compact mandarin WITH SHORT sleek mini ballpoint pens pushed into the peel — NO hands, NO feet, NO side clips */}
          {fighterId === 'murphy-jr' && (() => {
            const penCol = isThemed ? theme.primaryColor || '#1d4ed8' : '#1d4ed8';
            const penDark = '#1e3a8a';
            const dimpleCol = isThemed ? theme.darkColor : '#9a3412';
            return (
              <g stroke={ink} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                {/* Ground contact shadow */}
                <ellipse cx="56" cy="100" rx="18" ry="3.5" fill="#0f172a" stroke="none" opacity="0.2" />
                {/* Short mini ballpoint pen legs (NO feet, NO side clips) */}
                <g transform="translate(46 82) rotate(5)">
                  <g className={isMoving ? 'anim-leg-a' : undefined}>
                    <rect x="-3.1" y="0" width="6.2" height="10.5" rx="1.4" fill={penCol} strokeWidth="1.6" />
                    <line x1="-1.1" y1="1.5" x2="-1.1" y2="8.5" stroke="#93c5fd" strokeWidth="1" opacity="0.85" />
                    <rect x="-3.2" y="6.8" width="6.4" height="3.2" rx="0.6" fill={penDark} stroke="none" />
                    <polygon points="-2.9,10.5 2.9,10.5 0.9,15 -0.9,15" fill="#cbd5e1" strokeWidth="1.2" />
                    <polygon points="-0.9,15 0.9,15 0,17.5" fill="#0f172a" stroke="none" />
                  </g>
                </g>
                <g transform="translate(66 82) rotate(-5)">
                  <g className={isMoving ? 'anim-leg-b' : undefined}>
                    <rect x="-3.1" y="0" width="6.2" height="10.5" rx="1.4" fill={penCol} strokeWidth="1.6" />
                    <line x1="-1.1" y1="1.5" x2="-1.1" y2="8.5" stroke="#93c5fd" strokeWidth="1" opacity="0.85" />
                    <rect x="-3.2" y="6.8" width="6.4" height="3.2" rx="0.6" fill={penDark} stroke="none" />
                    <polygon points="-2.9,10.5 2.9,10.5 0.9,15 -0.9,15" fill="#cbd5e1" strokeWidth="1.2" />
                    <polygon points="-0.9,15 0.9,15 0,17.5" fill="#0f172a" stroke="none" />
                  </g>
                </g>
                {/* Short mini ballpoint pen arms (NO hands) */}
                <g transform="translate(34 68) rotate(52)">
                  <g className={isMoving ? 'anim-arm-a' : undefined}>
                    <rect x="-2.8" y="0" width="5.6" height="10.5" rx="1.3" fill={penCol} strokeWidth="1.5" />
                    <line x1="-1" y1="1.5" x2="-1" y2="8" stroke="#93c5fd" strokeWidth="0.95" opacity="0.85" />
                    <rect x="-2.9" y="6.8" width="5.8" height="3.2" rx="0.6" fill={penDark} stroke="none" />
                    <polygon points="-2.7,10.5 2.7,10.5 0.8,14.8 -0.8,14.8" fill="#cbd5e1" strokeWidth="1.2" />
                    <polygon points="-0.8,14.8 0.8,14.8 0,17.2" fill="#0f172a" stroke="none" />
                  </g>
                </g>
                <g transform="translate(78 68) rotate(-52)">
                  <g className={isLoopAttack ? 'anim-weapon-atk' : isMoving ? 'anim-arm-b' : undefined}>
                    <rect x="-2.8" y="0" width="5.6" height="10.5" rx="1.3" fill={penCol} strokeWidth="1.5" />
                    <line x1="-1" y1="1.5" x2="-1" y2="8" stroke="#93c5fd" strokeWidth="0.95" opacity="0.85" />
                    <rect x="-2.9" y="6.8" width="5.8" height="3.2" rx="0.6" fill={penDark} stroke="none" />
                    <polygon points="-2.7,10.5 2.7,10.5 0.8,14.8 -0.8,14.8" fill="#cbd5e1" strokeWidth="1.2" />
                    <polygon points="-0.8,14.8 0.8,14.8 0,17.2" fill="#0f172a" stroke="none" />
                  </g>
                </g>
                {/* Cute compact citrus body */}
                <ellipse cx="56" cy="68" rx="24.5" ry="20.5" fill={bodyFill} strokeWidth="2.5" />
                {/* Entry dimple rings where the 4 pens poke into the rind */}
                <ellipse cx="46" cy="83" rx="4.4" ry="1.8" fill={dimpleCol} stroke="none" opacity="0.56" />
                <ellipse cx="66" cy="83" rx="4.4" ry="1.8" fill={dimpleCol} stroke="none" opacity="0.56" />
                <ellipse cx="34" cy="68" rx="2" ry="4" transform="rotate(14 34 68)" fill={dimpleCol} stroke="none" opacity="0.5" />
                <ellipse cx="78" cy="68" rx="2" ry="4" transform="rotate(-14 78 68)" fill={dimpleCol} stroke="none" opacity="0.5" />
                <path d="M36 77 Q56 90 76 77 Q70 88.5 56 88.5 Q42 88.5 36 77 Z" fill="#0f172a" stroke="none" opacity="0.14" />
                <ellipse cx="45" cy="56" rx="7.6" ry="3.5" transform="rotate(-22 45 56)" fill="#ffffff" stroke="none" opacity="0.48" />
                <circle cx="40" cy="68" r="1.0" fill={ink} stroke="none" opacity="0.22" />
                <circle cx="71" cy="70" r="1.0" fill={ink} stroke="none" opacity="0.22" />
                <circle cx="67" cy="57" r="0.95" fill={ink} stroke="none" opacity="0.2" />
                {theme.flameWick ? (
                  <FlameWick2D x={56} y={46} theme={theme} scale={1.02} />
                ) : (
                  <>
                    <path d="M49 49 L52.5 51.5 L56 48 L59.5 51.5 L63 49 L60.5 52.5 L56 53 L51.5 52.5 Z" fill={isThemed ? theme.leafColor : '#15803d'} strokeWidth="1.7" />
                    <path d="M56 49 Q55.5 42 58 38" fill="none" stroke="#78350f" strokeWidth="3.2" />
                    <path d="M57 43 Q68 36 72 44 Q63 49 57 43 Z" fill={isThemed ? theme.leafColor : secondary} strokeWidth="2.0" />
                    <path d="M59 43 Q65 42 69 44" fill="none" stroke="#bbf7d0" strokeWidth="1.2" opacity="0.8" />
                    <path d="M55 44 Q45 38 43 45 Q49 49 55 44 Z" fill={isThemed ? theme.leafColor : '#16a34a'} strokeWidth="1.8" />
                  </>
                )}
                <ellipse cx="39" cy="70" rx="3.2" ry="1.6" fill="#f43f5e" stroke="none" opacity="0.32" />
                <ellipse cx="73" cy="70" rx="3.2" ry="1.6" fill="#f43f5e" stroke="none" opacity="0.32" />
                {isAttacking && (
                  <>
                    <line x1="41" y1="57" x2="51" y2="60" stroke={ink} strokeWidth="2.6" />
                    <line x1="71" y1="57" x2="61" y2="60" stroke={ink} strokeWidth="2.6" />
                  </>
                )}
                {isHit ? (
                  <>
                    <path d="M42 62 L49 65 L42 68" fill="none" stroke={ink} strokeWidth="2.7" />
                    <path d="M70 62 L63 65 L70 68" fill="none" stroke={ink} strokeWidth="2.7" />
                  </>
                ) : (
                  <>
                    <line x1="42" y1="64.5" x2="50" y2="64.5" stroke={ink} strokeWidth="3.1" />
                    <line x1="62" y1="64.5" x2="70" y2="64.5" stroke={ink} strokeWidth="3.1" />
                  </>
                )}
                {isHit ? (
                  <circle cx="56" cy="75" r="2.9" fill={ink} stroke="none" />
                ) : isAttacking ? (
                  <path d="M48 73 Q56 81 64 73 Z" fill="#ffffff" />
                ) : (
                  <path d="M48 73.5 Q56 79 64 73.5" fill="none" stroke={ink} strokeWidth="2.7" />
                )}
                <AccessoryOverlay skinId={skin.id} accessory={skin.accessory} accentColor={accent} inkColor={ink} theme={theme} topY={42} isMoving={isMoving} isAttacking={isAttacking} />
              </g>
            );
          })()}

          {/* CARLOS: Real long school glue bottle (white/cream body + orange nozzle + middle paper KLEJ label) */}
          {fighterId === 'carlos' && (
            <g stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M46 95 L43 103" className={isMoving ? 'anim-leg-a' : ''} strokeWidth="3" />
              <path d="M66 95 L69 103" className={isMoving ? 'anim-leg-b' : ''} strokeWidth="3" />
              {/* Classic school glue nozzle cap */}
              <g style={{ transform: isAttacking ? 'translateY(-4px)' : 'none' }}>
                <polygon points="51,16 56,5 61,16" fill={accent} />
                <rect x="46" y="16" width="20" height="7" rx="2" fill={accent} />
              </g>
              {/* Long white/cream glue body */}
              <path d="M40 23 L72 23 L73 95 Q56 99 39 95 Z" fill={bodyFill} />
              <path d="M44 27 L43.5 91" stroke="#ffffff" strokeWidth="2.8" opacity="0.72" />
              {/* Middle paper label ONLY */}
              <path
                d="M38 50 L45 52 L52 48 L59 52 L66 48 L74 50 L74 73 L66 70 L59 74 L52 70 L45 74 L38 71 Z"
                fill={secondary}
              />
              <rect x="43" y="54" width="26" height="14" rx="2" fill={accent} fillOpacity="0.22" stroke="none" />
              <text
                x="56"
                y="64"
                textAnchor="middle"
                fill={ink}
                stroke="none"
                fontSize="8.5"
                fontWeight="900"
                fontFamily="Bricolage Grotesque, sans-serif"
              >
                KLEJ
              </text>
              {/* Expressive face on upper body */}
              <ellipse cx="49" cy="34" rx="4" ry="5" fill="#ffffff" />
              <ellipse cx="62" cy="34" rx="4" ry="5" fill="#ffffff" />
              <circle cx="50" cy="35" r="1.9" fill={ink} stroke="none" />
              <circle cx="62" cy="35" r="1.9" fill={ink} stroke="none" />
              <circle cx="50.9" cy="33.7" r="0.8" fill="#ffffff" stroke="none" />
              <circle cx="62.9" cy="33.7" r="0.8" fill="#ffffff" stroke="none" />
              {isAttacking && <path d="M44 28 L52 31 M68 28 L60 31" strokeWidth="2.2" />}
              <path d={isAttacking ? 'M47 43 Q56 49 65 42 Z' : 'M48 43 Q56 48 64 42'} fill={isAttacking ? '#ffffff' : 'none'} />
              <AccessoryOverlay skinId={skin.id} accessory={skin.accessory} accentColor={accent} inkColor={ink} theme={theme} topY={8} isMoving={isMoving} isAttacking={isAttacking} />
            </g>
          )}

          {/* CLAYTON: Slightly LONGER glue stick */}
          {fighterId === 'claytom' && (
            <g stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M45 96 L43 104" className={isMoving ? 'anim-leg-a' : ''} strokeWidth="3.2" />
              <path d="M67 96 L69 104" className={isMoving ? 'anim-leg-b' : ''} strokeWidth="3.2" />
              {/* Longer body: y=23..88 */}
              <rect x="38" y="23" width="36" height="66" rx="3" fill={bodyFill} />
              <line x1="43" y1="28" x2="43" y2="80" stroke="#ffffff" strokeWidth="2.4" opacity="0.52" />
              <rect
                x="37"
                y={isAttacking ? '7' : '11'}
                width="38"
                height="14"
                rx="3"
                fill={accent}
              />
              <rect x="37" y="84" width="38" height="13" rx="2" fill={secondary} />
              <path d="M44 84 V97 M52 84 V97 M60 84 V97 M68 84 V97" strokeWidth="1.8" />
              <ellipse cx="49" cy="48" rx="4.3" ry="8" fill="#ffffff" />
              <ellipse cx="63" cy="48" rx="4.3" ry="8" fill="#ffffff" />
              <circle cx="49" cy="48" r="2.1" fill={ink} stroke="none" />
              <circle cx="63" cy="48" r="2.1" fill={ink} stroke="none" />
              <circle cx="49.9" cy="46.4" r="0.85" fill="#ffffff" stroke="none" />
              <circle cx="63.9" cy="46.4" r="0.85" fill="#ffffff" stroke="none" />
              {isAttacking && <path d="M43 38 L53 42 M69 38 L59 42" strokeWidth="2.5" />}
              <path d={isAttacking ? 'M45 67 Q56 76 67 67 Z' : 'M46 68 Q56 74 66 68'} fill={isAttacking ? '#ffffff' : 'none'} />
              <AccessoryOverlay skinId={skin.id} accessory={skin.accessory} accentColor={accent} inkColor={ink} theme={theme} topY={8} isMoving={isMoving} isAttacking={isAttacking} />
            </g>
          )}

          {/* LINER */}
          {fighterId === 'liner' && (
            <g stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M36 90 L33 101" className={isMoving ? 'anim-leg-a' : ''} strokeWidth="3.2" />
              <path d="M74 90 L77 101" className={isMoving ? 'anim-leg-b' : ''} strokeWidth="3.2" />
              <path d="M22 64 L32 34 L42 64 Z" fill={accent} />
              <rect x="14" y="62" width="84" height="28" rx="3" fill={bodyFill} />
              <path d="M22 62 V70 M30 62 V67 M38 62 V70 M46 62 V67 M54 62 V70 M62 62 V67 M70 62 V70 M78 62 V67 M86 62 V70" strokeWidth="2" />
              <circle cx="47" cy="77" r="3" fill={ink} stroke="none" />
              <circle cx="67" cy="77" r="3" fill={ink} stroke="none" />
              <path d={isAttacking ? 'M42 69 L52 74 M72 69 L62 74' : 'M43 71 L51 74 M71 71 L63 74'} />
              <path d={isAttacking ? 'M47 83 Q57 90 67 83 Z' : 'M48 84 Q53 81 57 84 Q61 87 66 84'} fill={isAttacking ? '#ffffff' : 'none'} />
              <AccessoryOverlay skinId={skin.id} accessory={skin.accessory} accentColor={accent} inkColor={ink} theme={theme} topY={42} isMoving={isMoving} isAttacking={isAttacking} />
            </g>
          )}

          {/* SENSEI EKIERKA */}
          {fighterId === 'sensei-ekierka' && (
            <g stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M36 94 L33 102" className={isMoving ? 'anim-leg-a' : ''} strokeWidth="3.2" />
              <path d="M76 94 L79 102" className={isMoving ? 'anim-leg-b' : ''} strokeWidth="3.2" />
              <path d="M68 82 L85 20 L94 84 Z" fill={accent} fillOpacity="0.72" />
              <path d="M18 84 C18 32, 88 32, 88 84 Z" fill={bodyFill} fillOpacity="0.88" />
              <path d="M34 84 C34 52, 72 52, 72 84 Z" fill="#ffffff" fillOpacity="0.75" />
              <rect x="14" y="82" width="84" height="14" rx="2" fill={bodyFill} fillOpacity="0.94" />
              <path d="M24 82 V88 M34 82 V86 M44 82 V88 M54 82 V86 M64 82 V88 M74 82 V86 M84 82 V88" strokeWidth="1.6" />
              <circle cx="45" cy="71" r="2.7" fill={ink} stroke="none" />
              <circle cx="61" cy="71" r="2.7" fill={ink} stroke="none" />
              <path d={isAttacking ? 'M38 63 L49 68 M68 63 L57 68' : 'M39 65 L48 68 M67 65 L58 68'} />
              <path d={isAttacking ? 'M45 77 Q53 84 61 77 Z' : 'M46 78 Q53 74 60 78'} fill={isAttacking ? '#ffffff' : 'none'} />
              <AccessoryOverlay skinId={skin.id} accessory={skin.accessory} accentColor={accent} inkColor={ink} theme={theme} topY={22} isMoving={isMoving} isAttacking={isAttacking} />
            </g>
          )}

          {/* DOUBLEMARK */}
          {fighterId === 'doublemark' && (
            <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M38 94 L35 102" className={isMoving ? 'anim-leg-a' : ''} strokeWidth="3" />
              <path d="M74 94 L77 102" className={isMoving ? 'anim-leg-b' : ''} strokeWidth="3" />
              <g>
                <rect x="26" y="26" width="24" height="68" rx="6" fill={bodyFill} />
                <rect x="26" y="22" width="24" height="14" rx="4" fill={accent} />
                <line x1="30" y1="30" x2="30" y2="88" stroke="#ffffff" strokeWidth="2" opacity="0.4" />
                <rect x="26.4" y="36.5" width="23.2" height="44" rx="2.8" fill="#ffffff" stroke={ink} strokeWidth="2.1" />
                <path
                  d={isAttacking ? 'M24.6 46 Q38 81 51.4 46 Q43 54.5 38 54.5 Q33 54.5 24.6 46 Z' : 'M25.2 48.2 Q38 78.5 50.8 48.2 Q43 55.8 38 55.8 Q33 55.8 25.2 48.2 Z'}
                  fill="#020617"
                  stroke="#020617"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <g fill="#ffffff" stroke="#020617" strokeWidth="0.65" strokeLinejoin="miter">
                  <polygon points={isAttacking ? '27.8,50.5 32.2,52.8 30.2,59.5' : '28.2,52.2 32.4,54.2 30.5,60.2'} />
                  <polygon points={isAttacking ? '32.8,53.2 37.2,54.3 34.8,61.6' : '33.0,54.6 37.2,55.5 35.0,61.8'} />
                  <polygon points={isAttacking ? '38.8,54.3 43.2,53.2 41.2,61.6' : '38.8,55.5 43.0,54.6 41.0,61.8'} />
                  <polygon points={isAttacking ? '43.8,52.8 48.2,50.5 45.8,59.5' : '43.6,54.2 47.8,52.2 45.5,60.2'} />
                  <polygon points={isAttacking ? '31.5,65.5 35.4,67.8 33.4,60.8' : '31.8,64.8 35.6,66.8 33.6,60.8'} />
                  <polygon points={isAttacking ? '35.8,68.2 40.2,68.2 38.0,60.4' : '36.0,67.0 40.0,67.0 38.0,60.2'} />
                  <polygon points={isAttacking ? '40.6,67.8 44.5,65.5 42.6,60.8' : '40.4,66.8 44.2,64.8 42.4,60.8'} />
                </g>
              </g>
              <g className={isMoving || isLoopAttack ? 'anim-marker-alt' : ''}>
                <rect x="62" y="26" width="24" height="68" rx="6" fill={isThemed && (theme.pattern === 'rainbow' || theme.pattern === 'prism') ? bodyFill : accent} />
                <rect x="62" y="22" width="24" height="14" rx="4" fill={bodyFill} />
                <line x1="66" y1="30" x2="66" y2="88" stroke="#ffffff" strokeWidth="2" opacity="0.4" />
                <rect x="64" y="42" width="20" height="34" rx="2" fill={secondary} />
                <line x1="68" y1="53" x2="80" y2="53" strokeOpacity="0.35" strokeWidth="2" />
                <line x1="68" y1="61" x2="77" y2="61" strokeOpacity="0.35" strokeWidth="2" />
              </g>
              <AccessoryOverlay skinId={skin.id} accessory={skin.accessory} accentColor={accent} inkColor={ink} theme={theme} topY={16} isMoving={isMoving} isAttacking={isAttacking} />
            </g>
          )}

          {/* CIRCLE MASTER: INVERTED TRIANGLE HEAD (flat top, sharp point down!) */}
          {fighterId === 'circle-master' && (
            <g stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <rect x="52" y="6" width="8" height="11" rx="2" fill={accent} />
              <g className={isMoving ? 'anim-leg-a' : ''}>
                <path d="M50 46 L32 99 L38 100 L54 49" fill={fill} />
                <line x1="34" y1="99" x2="33" y2="104" stroke="#0f172a" strokeWidth="2.4" />
              </g>
              <g className={isMoving ? 'anim-leg-b' : ''}>
                <path d="M62 46 L80 99 L74 100 L58 49" fill={fill} />
                <line x1="78" y1="99" x2="79" y2="104" stroke="#0f172a" strokeWidth="2.4" />
              </g>
              <g
                className={isLoopAttack ? 'anim-weapon-atk' : undefined}
                style={!isLoopAttack && isAttacking ? { transform: 'rotate(-22deg) translateX(4px)', transformOrigin: '56px 56px' } : undefined}
              >
                <path d="M26 72 L86 28 L91 34 L31 78 Z" fill={isThemed ? theme.weaponColor : secondary} />
                <polygon points="86,28 96,24 91,34" fill="#fde68a" />
              </g>
              {/* INVERTED TRIANGULAR HEAD: wide base at top (y=17), sharp tip pointing down (y=49) */}
              <polygon points="35,17 77,17 56,49" fill={bodyFill} />
              <circle cx="48" cy="27" r="3" fill="#ffffff" />
              <circle cx="64" cy="27" r="3" fill="#ffffff" />
              <circle cx="48" cy="27" r="1.4" fill={ink} stroke="none" />
              <circle cx="64" cy="27" r="1.4" fill={ink} stroke="none" />
              {isAttacking && <path d="M43 21 L52 24 M69 21 L60 24" strokeWidth="2.2" />}
              <AccessoryOverlay skinId={skin.id} accessory={skin.accessory} accentColor={accent} inkColor={ink} theme={theme} topY={10} isMoving={isMoving} isAttacking={isAttacking} />
            </g>
          )}

          {/* KRĘGIELON */}
          {fighterId === 'kregielon' && (
            <g stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              {/* Plump juicy round-ish orange body */}
              <ellipse cx="56" cy="60" rx="36" ry="34" fill={bodyFill} />
              {/* Warm lower citrus shading rim */}
              {!isThemed && (
                <path
                  d="M23 64 A34 32 0 0 0 89 64 A34 26 0 0 1 23 64 Z"
                  fill="#c2410c"
                  stroke="none"
                  opacity="0.22"
                />
              )}
              {skin.id === 'kregielon-pumpkin' && (
                <g fill="none" stroke={ink} strokeWidth="1.5" opacity="0.28">
                  <path d="M42 28 Q30 60 42 92" />
                  <path d="M70 28 Q82 60 70 92" />
                </g>
              )}
              {/* Glossy citrus specular crescent */}
              <path
                d="M29 49 Q32 34 46 31"
                fill="none"
                stroke="#ffffff"
                strokeWidth="4.2"
                strokeLinecap="round"
                opacity="0.46"
              />
              <circle cx="27" cy="56" r="1.9" fill="#ffffff" stroke="none" opacity="0.42" />
              {/* Dense tiny orange-peel oil pores */}
              <g fill={isThemed ? ink : '#9a3412'} stroke="none" opacity={isThemed ? '0.22' : '0.32'}>
                <circle cx="26" cy="63" r="1.1" />
                <circle cx="29" cy="70" r="1.2" />
                <circle cx="34" cy="78" r="1.1" />
                <circle cx="40" cy="85" r="1.2" />
                <circle cx="48" cy="89" r="1.1" />
                <circle cx="64" cy="89" r="1.1" />
                <circle cx="72" cy="85" r="1.2" />
                <circle cx="79" cy="78" r="1.1" />
                <circle cx="84" cy="70" r="1.2" />
                <circle cx="86" cy="61" r="1.1" />
                <circle cx="84" cy="49" r="1.1" />
                <circle cx="79" cy="39" r="1.2" />
                <circle cx="70" cy="33" r="1.1" />
                <circle cx="56" cy="33" r="1.1" />
              </g>
              {/* Tiny bottom orange navel dimple */}
              <circle cx="56" cy="89.5" r="1.6" fill="none" stroke={ink} strokeWidth="1.3" opacity="0.32" />
              {/* Cute top dimple + 5-point green star calyx + stubby stem + 2 glossy veined orange leaves */}
              {theme.flameWick ? (
                <FlameWick2D x={56} y={25} theme={theme} scale={0.95} />
              ) : (
                <g>
                  <path d="M48 27 Q56 30 64 27" fill="none" stroke={ink} strokeWidth="1.6" opacity="0.28" />
                  {/* Left & right plump glossy orange leaves */}
                  <path
                    d="M55 24 C45 14, 33 17, 35 26 C40 29, 49 28, 55 24 Z"
                    fill={isThemed ? theme.glowColor : '#22c55e'}
                    strokeWidth="2.1"
                  />
                  <path d="M52 24 L39 23" fill="none" stroke={isThemed ? theme.secondaryColor : '#86efac'} strokeWidth="1.5" />
                  <path
                    d="M57 24 C67 13, 79 16, 77 25 C72 28, 63 28, 57 24 Z"
                    fill={isThemed ? theme.glowColor : '#22c55e'}
                    strokeWidth="2.1"
                  />
                  <path d="M60 24 L73 22" fill="none" stroke={isThemed ? theme.secondaryColor : '#86efac'} strokeWidth="1.5" />
                  {/* Short stubby woody stem */}
                  <path
                    d="M54.5 25 L55.2 18.8 L58 19.2 L57.5 25 Z"
                    fill={isThemed ? theme.leafColor : '#575329'}
                    strokeWidth="1.9"
                  />
                  {/* 5-point dark green star calyx */}
                  <polygon
                    points="56,21.5 58.6,24.4 63,25.2 59.4,27.2 60.4,29.8 56,28.1 51.6,29.8 52.6,27.2 49,25.2 53.4,24.4"
                    fill={isThemed ? theme.leafColor : '#15803d'}
                    strokeWidth="1.6"
                  />
                </g>
              )}
              {/* Fierce slanted hollow triangular eyes (NO pupils!) */}
              <path d="M31 42 L51 49 L35 56 Z" fill={secondary} />
              <path d="M81 42 L61 49 L77 56 Z" fill={secondary} />
              {isAttacking && (
                <path d="M31 38 L52 45 M81 38 L60 45" fill="none" stroke={ink} strokeWidth="2.8" />
              )}
              {/* Glowing carved jagged zigzag grin */}
              <path d={isAttacking ? 'M29 61 Q56 57 83 61 Q79 86 56 86 Q33 86 29 61 Z' : 'M31 62 Q56 58 81 62 Q77 82 56 82 Q35 82 31 62 Z'} fill={secondary} />
              <path d="M35 62 L41 71 L47 62 L54 72 L60 62 L67 72 L75 62" fill="none" />
              <path d="M39 79 L45 70 L51 80 L57 70 L64 80 L71 71" fill="none" />
              <AccessoryOverlay skinId={skin.id} accessory={skin.accessory} accentColor={accent} inkColor={ink} theme={theme} topY={20} isMoving={isMoving} isAttacking={isAttacking} />
            </g>
          )}

          {/* ADMIROS: BALD head, GLASSES, BROWN LONG BEARD, and shirt with "BRODA" */}
          {fighterId === 'admiros' && (
            <g stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M46 92 L43 102" className={isMoving ? 'anim-leg-a' : ''} strokeWidth="3.2" />
              <path d="M66 92 L69 102" className={isMoving ? 'anim-leg-b' : ''} strokeWidth="3.2" />
              {/* Shirt / T-shirt torso */}
              <path d="M31 54 L81 54 L85 92 L27 92 Z" fill={bodyFill} />
              <path d="M31 57 L19 69" strokeWidth="4.5" stroke={fill} className={isMoving ? 'anim-arm-b' : undefined} />
              <path
                d="M81 57 L95 66"
                strokeWidth="4.5"
                stroke={fill}
                className={isLoopAttack ? 'anim-weapon-atk' : isMoving ? 'anim-arm-a' : undefined}
                style={!isLoopAttack && isAttacking ? { transform: 'rotate(-24deg)', transformOrigin: '81px 57px' } : undefined}
              />
              {/* Required "BRODA MUSI BYĆ" text on t-shirt */}
              <rect x="33" y="57" width="46" height="19" rx="3" fill="#ffffff" fillOpacity="0.95" stroke={ink} strokeWidth="1.4" />
              <text
                x="56"
                y="67"
                textAnchor="middle"
                fill="#0f172a"
                stroke="none"
                fontSize="9.5"
                fontWeight="900"
                fontFamily="Bricolage Grotesque, sans-serif"
              >
                BRODA
              </text>
              <text
                x="56"
                y="73.5"
                textAnchor="middle"
                fill="#475569"
                stroke="none"
                fontSize="5.2"
                fontWeight="800"
                fontFamily="Bricolage Grotesque, sans-serif"
              >
                MUSI BYĆ
              </text>
              {/* BALD smooth head (no hood, no hair) */}
              <circle cx="56" cy="34" r="18" fill="#fde68a" />
              {/* Shiny bald head highlight */}
              <ellipse cx="48" cy="23" rx="5" ry="2.2" transform="rotate(-20 48 23)" fill="#ffffff" stroke="none" opacity="0.8" />
              {/* Eyes + GLASSES */}
              <circle cx="48" cy="33" r="2.7" fill="#ffffff" />
              <circle cx="64" cy="33" r="2.7" fill="#ffffff" />
              <circle cx="48" cy="33" r="1.3" fill="#0f172a" stroke="none" />
              <circle cx="64" cy="33" r="1.3" fill="#0f172a" stroke="none" />
              {isAttacking && <path d="M42 26 L53 29 M70 26 L59 29" stroke={ink} strokeWidth="2.4" />}
              {/* Clear black glasses frame */}
              <rect x="41" y="28" width="13" height="9" rx="2" fill="none" stroke="#0f172a" strokeWidth="2.3" />
              <rect x="58" y="28" width="13" height="9" rx="2" fill="none" stroke="#0f172a" strokeWidth="2.3" />
              <line x1="54" y1="32" x2="58" y2="32" stroke="#0f172a" strokeWidth="2.3" />
              {/* VERY LONG BROWN BEARD */}
              <path
                d="M40 39 C36 62, 41 87, 56 102 C71 87, 76 62, 72 39 Q64 45 56 43 Q48 45 40 39 Z"
                fill={admirosBeard.main}
              />
              <path d="M44 43 Q50 48 56 44 Q62 48 68 43" fill="none" stroke={admirosBeard.dark} strokeWidth="2" />
              <path d="M49 58 Q51 76 53 91 M63 58 Q61 76 59 91 M56 54 L56 97" stroke={admirosBeard.streak} strokeWidth="1.8" />
              {isAttacking && (
                <ellipse cx="56" cy="48" rx="4.5" ry="3" fill="#0f172a" stroke="none" />
              )}
              <AccessoryOverlay skinId={skin.id} accessory={skin.accessory} accentColor={accent} inkColor={ink} theme={theme} topY={12} skipGlasses isMoving={isMoving} isAttacking={isAttacking} />
            </g>
          )}

          {/* TAKIS: Rzadki long rolled BLUE Takis chip */}
          {fighterId === 'takis' && (
            <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M47 93 L44 102" className={isMoving ? 'anim-leg-a' : ''} strokeWidth="3.2" />
              <path d="M65 93 L68 102" className={isMoving ? 'anim-leg-b' : ''} strokeWidth="3.2" />
              {/* Long rolled blue tortilla cylinder */}
              <path
                d="M40 16 Q56 10 72 16 L70 91 Q56 97 42 91 Z"
                fill={bodyFill}
              />
              {/* Rolled spiral chip rims at top and bottom */}
              <ellipse cx="56" cy="17" rx="16" ry="5.5" fill={secondary} />
              <ellipse cx="56" cy="17" rx="9" ry="2.8" fill={ink} fillOpacity="0.45" />
              <path d="M45 26 Q42 56 46 84" fill="none" stroke={isThemed ? theme.glowColor : accent} strokeWidth="2" opacity="0.72" />
              {/* Spicy seasoning speckles */}
              <circle cx="48" cy="36" r="1.4" fill={isThemed ? theme.glowColor : accent} stroke="none" />
              <circle cx="64" cy="68" r="1.6" fill={isThemed ? theme.glowColor : accent} stroke="none" />
              <circle cx="47" cy="74" r="1.4" fill={isThemed ? theme.secondaryColor : '#ffffff'} stroke="none" opacity="0.82" />
              <circle cx="65" cy="46" r="1.4" fill={isThemed ? theme.secondaryColor : '#ffffff'} stroke="none" opacity="0.82" />
              {/* Expressive eyes & spicy grin */}
              <circle cx="49" cy="42" r="4.2" fill="#ffffff" />
              <circle cx="63" cy="42" r="4.2" fill="#ffffff" />
              <circle cx="49" cy="42" r="1.9" fill="#0f172a" stroke="none" />
              <circle cx="63" cy="42" r="1.9" fill="#0f172a" stroke="none" />
              <path d={isAttacking ? 'M43 34 L53 38 M69 34 L59 38' : 'M44 35 L52 37 M68 35 L60 37'} strokeWidth="2.4" />
              <path d={isAttacking ? 'M46 53 Q56 64 66 53 Z' : 'M47 54 Q56 61 65 54'} fill={isAttacking ? '#ffffff' : 'none'} />
              <AccessoryOverlay skinId={skin.id} accessory={skin.accessory} accentColor={accent} inkColor={ink} theme={theme} topY={10} isMoving={isMoving} isAttacking={isAttacking} />
            </g>
          )}

          {/* KLUCZ: Epicki klucz z ludzkimi oczami (tęczówka + rzęsy/brwi) i ludzkimi ustami */}
          {fighterId === 'klucz' && (
            <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              {/* Nogii */}
              <path d="M47 91 L44 101" className={isMoving ? 'anim-leg-a' : ''} strokeWidth="3.2" />
              <path d="M65 91 L68 101" className={isMoving ? 'anim-leg-b' : ''} strokeWidth="3.2" />

              {/* Zęby klucza (pióro) z prawej strony */}
              <g
                className={isLoopAttack ? 'anim-weapon-atk' : undefined}
                style={!isLoopAttack && isAttacking ? { transform: 'translateX(4px) rotate(-6deg)', transformOrigin: '60px 80px' } : undefined}
              >
                <path
                  d="M61 68 L83 68 L83 76 L73 76 L73 81 L81 81 L81 90 L61 90 Z"
                  fill={isThemed ? theme.weaponColor : secondary}
                />
                <line x1="66" y1="73" x2="78" y2="73" stroke={accent} strokeWidth="2" />
              </g>

              {/* Trzon klucza */}
              <rect x="49" y="55" width="14" height="38" rx="3" fill={bodyFill} />
              <line x1="53" y1="60" x2="53" y2="88" stroke="#ffffff" strokeWidth="2" opacity="0.55" />

              {/* Głowa / ucho klucza z ozdobnym wycięciem u góry */}
              <circle cx="56" cy="39" r="24" fill={bodyFill} />
              <ellipse cx="56" cy="21" rx="7" ry="3.2" fill="#ffffff" fillOpacity="0.85" />
              <path d="M36 33 Q42 22 54 20" fill="none" stroke="#ffffff" strokeWidth="2.2" opacity="0.65" />

              {/* Ludzkie brwi */}
              <path
                d={isAttacking ? 'M40 31 Q46 33 52 35' : 'M40 32 Q46 28 51 31'}
                fill="none"
                stroke={ink}
                strokeWidth="2.4"
              />
              <path
                d={isAttacking ? 'M72 31 Q66 33 60 35' : 'M72 32 Q66 28 61 31'}
                fill="none"
                stroke={ink}
                strokeWidth="2.4"
              />

              {/* Ludzkie oczy: białkówka + kolorowa tęczówka + źrenica + błysk */}
              {isHit ? (
                <g stroke={ink} strokeWidth="2.5" fill="none">
                  <path d="M41 37 L50 40 L41 43" />
                  <path d="M71 37 L62 40 L71 43" />
                </g>
              ) : (
                <g>
                  <ellipse cx="46" cy="39" rx="5.8" ry="4.4" fill="#ffffff" />
                  <ellipse cx="66" cy="39" rx="5.8" ry="4.4" fill="#ffffff" />
                  <circle cx="46.5" cy="39" r="2.8" fill={accent} stroke="none" />
                  <circle cx="66.5" cy="39" r="2.8" fill={accent} stroke="none" />
                  <circle cx="46.5" cy="39" r="1.4" fill="#0f172a" stroke="none" />
                  <circle cx="66.5" cy="39" r="1.4" fill="#0f172a" stroke="none" />
                  <circle cx="47.8" cy="37.7" r="0.9" fill="#ffffff" stroke="none" />
                  <circle cx="67.8" cy="37.7" r="0.9" fill="#ffffff" stroke="none" />
                </g>
              )}

              {/* Ludzki nosik lekko zaznaczony */}
              <path d="M55 41 L57 45 L54 46" fill="none" stroke={ink} strokeWidth="1.6" opacity="0.7" />

              {/* Ludzkie usta / wargi */}
              {isAttacking ? (
                <g>
                  <path d="M46 51 Q51 47 56 49 Q61 47 66 51 Q56 59 46 51 Z" fill="#be123c" />
                  <path d="M48 51 Q56 53 64 51" fill="#ffffff" stroke="none" />
                </g>
              ) : (
                <g>
                  <path d="M47 51 Q51.5 47.5 56 49.5 Q60.5 47.5 65 51 Q56 53.5 47 51 Z" fill="#e11d48" strokeWidth="1.4" />
                  <path d="M48 51.5 Q56 57.5 64 51.5" fill="#fb7185" strokeWidth="1.6" />
                </g>
              )}

              <AccessoryOverlay skinId={skin.id} accessory={skin.accessory} accentColor={accent} inkColor={ink} theme={theme} topY={10} isMoving={isMoving} isAttacking={isAttacking} />
            </g>
          )}

          {/* MARCHEWKOWY KOLOR: Zwykła marchewka (z zieloną natką oraz wariantem Guacamole!) */}
          {fighterId === 'marchewkowy-kolor' && (
            <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              {/* Nóżki */}
              <path d="M48 92 L45 103" className={isMoving ? 'anim-leg-a' : ''} strokeWidth="3.2" />
              <path d="M64 92 L67 103" className={isMoving ? 'anim-leg-b' : ''} strokeWidth="3.2" />

              {/* Zielona natka marchewki (lub płomień na ognistych skinach) */}
              {theme.flameWick ? (
                <FlameWick2D x={56} y={26} theme={theme} scale={1.15} />
              ) : (
                <g fill={skinId === 'marchew-guacamole' ? '#16a34a' : isThemed ? theme.leafColor : accent}>
                  <path d="M52 24 C45 10, 35 12, 39 24 Z" />
                  <path d="M56 23 C54 6, 61 6, 59 23 Z" />
                  <path d="M60 24 C67 10, 77 12, 72 24 Z" />
                </g>
              )}

              {/* Zwężający się korzeń marchewki */}
              <path
                d="M36 33 Q56 21 76 33 Q73 66 56 96 Q39 66 36 33 Z"
                fill={bodyFill}
              />

              {/* Charakterystyczne prążki marchewki */}
              <path d="M43 44 L51 44 M62 56 L70 56 M46 71 L54 71" stroke={secondary} strokeWidth="2.2" />

              {/* Plamki ostrego guacamole dla skina Guacamole */}
              {skinId === 'marchew-guacamole' && (
                <g stroke="none">
                  <circle cx="44" cy="58" r="2.2" fill="#ef4444" />
                  <circle cx="67" cy="46" r="2.4" fill="#ef4444" />
                  <circle cx="57" cy="76" r="2.1" fill="#fde047" />
                </g>
              )}

              {/* Mała ostra marchewka-włócznia z boku */}
              <g
                className={isLoopAttack ? 'anim-weapon-atk' : undefined}
                style={!isLoopAttack && isAttacking ? { transform: 'translateX(6px) rotate(12deg)', transformOrigin: '84px 62px' } : undefined}
              >
                <path d="M84 44 L92 66 L76 66 Z" fill={isThemed ? theme.weaponColor : secondary} />
                <path d="M81 42 L84 35 L87 42" fill="none" stroke={theme.flameWick ? '#f97316' : '#16a34a'} strokeWidth="2.4" />
              </g>

              {/* Oczy, brwi i uśmiech */}
              {isHit ? (
                <g stroke={ink} strokeWidth="2.5" fill="none">
                  <path d="M43 46 L50 51 M50 46 L43 51" />
                  <path d="M62 46 L69 51 M69 46 L62 51" />
                </g>
              ) : (
                <g>
                  <circle cx="48" cy="48" r="4.5" fill="#ffffff" />
                  <circle cx="64" cy="48" r="4.5" fill="#ffffff" />
                  <circle cx="48.5" cy="48" r="2.1" fill="#0f172a" stroke="none" />
                  <circle cx="64.5" cy="48" r="2.1" fill="#0f172a" stroke="none" />
                  <circle cx="49.5" cy="46.8" r="0.9" fill="#ffffff" stroke="none" />
                  <circle cx="65.5" cy="46.8" r="0.9" fill="#ffffff" stroke="none" />
                </g>
              )}

              <path
                d={isAttacking ? 'M42 39 L52 43 M70 39 L60 43' : 'M43 40 Q48 37 52 40 M60 40 Q64 37 69 40'}
                fill="none"
                strokeWidth="2.2"
              />

              <path
                d={isAttacking ? 'M47 61 Q56 71 65 61 Z' : 'M48 61 Q56 68 64 61'}
                fill={isAttacking ? '#ffffff' : 'none'}
              />

              <AccessoryOverlay skinId={skin.id} accessory={skin.accessory} accentColor={accent} inkColor={ink} theme={theme} topY={13} isMoving={isMoving} isAttacking={isAttacking} />
            </g>
          )}

          {/* MYSI NINJA: Biała gumka szkolna z narysowaną myszą-ninja i niebieskim konturem */}
          {fighterId === 'mysi-ninja' && (
            <g stroke={isHit ? '#dc2626' : skin.inkColor || '#1d4ed8'} strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round">
              {/* Powiewające wstążki niebieskiej opaski ninja z tyłu gumki */}
              <g className={isMoving || isAttacking ? 'anim-ribbon-flutter' : undefined}>
                <path d="M28 34 L10 26 L15 35 Z" fill={isThemed ? theme.headbandColor || accent : accent} strokeWidth="2.4" />
                <path d="M28 38 L8 42 L15 47 Z" fill={isThemed ? theme.headbandColor || accent : accent} strokeWidth="2.4" />
              </g>

              {/* Nóżki ninja */}
              <path d="M44 92 L40 102" className={isMoving ? 'anim-leg-a' : ''} strokeWidth="3.6" />
              <path d="M68 92 L72 102" className={isMoving ? 'anim-leg-b' : ''} strokeWidth="3.6" />
              <ellipse cx="38" cy="103" rx="5" ry="2.6" fill={accent} strokeWidth="2.2" />
              <ellipse cx="74" cy="103" rx="5" ry="2.6" fill={accent} strokeWidth="2.2" />

              {/* Prosta, klasyczna BIAŁA prostokątna gumka szkolna (fazowana krawędź 3/4, bez wystających uszu) */}
              {/* Boczny/górny cień fazki gumki */}
              <path
                d="M27 26 Q27 20 33 20 L80 20 Q86 20 86 26 L86 85 Q86 92 79 92 L34 92 Q27 92 27 85 Z"
                fill={secondary}
                strokeWidth="3.2"
              />
              {/* Główna biała powierzchnia gumki */}
              <rect x="27" y="23" width="54" height="69" rx="7" fill={bodyFill} strokeWidth="3.2" />
              {/* Prawa fazowana krawędź gumki */}
              <path d="M81 26 L85 23 L85 86 L81 89 Z" fill={isThemed ? theme.secondaryColor || '#dbeafe' : '#dbeafe'} strokeWidth="1.9" />
              {/* Cienka ramka / linia na krawędzi gumki */}
              <rect x="31.5" y="27.5" width="45" height="60" rx="4.5" fill="none" stroke={isThemed ? theme.glowColor || accent : '#60a5fa'} strokeWidth="1.5" strokeDasharray="4 2.5" />
              {/* Subtelny połysk i lekka faktura gumki */}
              <path d="M33 26.5 L50 26.5" stroke="#ffffff" strokeWidth="2.2" opacity="0.9" />
              <circle cx="35" cy="83" r="0.9" fill={isThemed ? theme.glowColor || accent : '#93c5fd'} stroke="none" />
              <circle cx="72" cy="31" r="1.0" fill={isThemed ? theme.glowColor || accent : '#93c5fd'} stroke="none" />
              <circle cx="70" cy="83" r="0.8" fill={isThemed ? theme.glowColor || accent : '#93c5fd'} stroke="none" />

              {/* === NARYSOWANA MYSZ-NINJA NA GUMCE (szkic w kolorze skina; domyślnie niebieski długopis) === */}
              <g stroke={isHit ? '#dc2626' : skin.inkColor || '#1d4ed8'} strokeLinecap="round" strokeLinejoin="round">
                {/* Narysowane okrągłe mysie uszka */}
                <circle cx="42" cy="40" r="7.5" fill="#f8fafc" strokeWidth="2.2" />
                <circle cx="42" cy="40" r="4.0" fill={isThemed ? theme.secondaryColor || '#fbcfe8' : '#fbcfe8'} strokeWidth="1.3" />
                <circle cx="66" cy="40" r="7.5" fill="#f8fafc" strokeWidth="2.2" />
                <circle cx="66" cy="40" r="4.0" fill={isThemed ? theme.secondaryColor || '#fbcfe8' : '#fbcfe8'} strokeWidth="1.3" />

                {/* Narysowany drobny zawinięty ogonek myszki */}
                <path d="M62 76 C71 78, 74 68, 69 65 C66 63, 68 59, 72 60" fill="none" strokeWidth="2.0" />

                {/* Narysowane ciałko myszki (płaski szkic) */}
                <ellipse cx="54" cy="70" rx="11.5" ry="9.5" fill="#f1f5f9" strokeWidth="2.2" />
                {/* Narysowane małe łapki */}
                <path d="M44 69 Q40 72 43 75" fill="none" strokeWidth="1.9" />
                <path d="M64 69 Q68 71 65 75" fill="none" strokeWidth="1.9" />
                {/* Mała narysowana gwiazdka ninja na piersi / w rogu */}
                <polygon points="37,72 38.6,75.4 42,77 38.6,78.6 37,82 35.4,78.6 32,77 35.4,75.4" fill={accent} strokeWidth="1.1" />

                {/* Narysowana główka myszki */}
                <ellipse cx="54" cy="52.5" rx="14.5" ry="12" fill="#ffffff" strokeWidth="2.4" />

                {/* Narysowana opaska ninja na główce myszki */}
                <path d="M40.5 47.5 Q54 44.5 67.5 47.5 L67 51.2 Q54 48.5 41 51.2 Z" fill={accent} strokeWidth="1.6" />
                <rect x="49.5" y="45.8" width="9" height="4.4" rx="1.1" fill={isThemed ? theme.secondaryColor || '#e0f2fe' : '#e0f2fe'} strokeWidth="1.2" />
                <circle cx="54" cy="48" r="1.0" fill={skin.inkColor || '#1d4ed8'} stroke="none" />

                {/* Narysowane oczka myszki */}
                {isHit ? (
                  <g stroke="#dc2626" strokeWidth="2.1" fill="none">
                    <path d="M46 52.5 L51 56.5 M51 52.5 L46 56.5" />
                    <path d="M57 52.5 L62 56.5 M62 52.5 L57 56.5" />
                  </g>
                ) : (
                  <g>
                    <circle cx="48.5" cy="54.2" r={isAttacking ? 2.1 : 2.3} fill={isThemed ? theme.darkColor || '#0f172a' : '#0f172a'} stroke="none" />
                    <circle cx="59.5" cy="54.2" r={isAttacking ? 2.1 : 2.3} fill={isThemed ? theme.darkColor || '#0f172a' : '#0f172a'} stroke="none" />
                    <circle cx="49.2" cy="53.4" r="0.8" fill="#ffffff" stroke="none" />
                    <circle cx="60.2" cy="53.4" r="0.8" fill="#ffffff" stroke="none" />
                    {isAttacking && (
                      <path d="M45 51 L51 52.8 M63 51 L57 52.8" fill="none" strokeWidth="1.6" />
                    )}
                  </g>
                )}

                {/* Narysowany nosek, wąsiki i uśmiech */}
                <polygon points="51.6,57 56.4,57 54,59.8" fill={isThemed ? theme.secondaryColor || '#ec4899' : '#ec4899'} strokeWidth="1.3" />
                <path d="M37 55 L45 56.5 M36 59 L45 59 M71 55 L63 56.5 M72 59 L63 59" strokeWidth="1.45" />
                <path
                  d={isAttacking ? 'M50 61 Q54 64.5 58 61' : 'M51 60.5 Q54 63 57 60.5'}
                  fill="none"
                  strokeWidth="1.5"
                />
                {/* Drobny napis-podpis pod szkicem jak na gumce szkolnej */}
                <line x1="43" y1="83.5" x2="65" y2="83.5" stroke={isThemed ? theme.glowColor || accent : '#3b82f6'} strokeWidth="1.4" opacity="0.72" />
              </g>

              {/* Rączka i wirujący shuriken ninja */}
              <g
                className={isLoopAttack ? 'anim-weapon-atk' : undefined}
                transform={!isLoopAttack && isAttacking ? 'translate(10 0) rotate(45 94 58) scale(1.18)' : 'rotate(12 94 58)'}
              >
                <polygon
                  points="94,45 98,54 107,58 98,62 94,71 90,62 81,58 90,54"
                  fill={isThemed ? theme.glowColor : '#e0f2fe'}
                  strokeWidth="2.3"
                />
                <circle cx="94" cy="58" r="2.6" fill={isThemed ? theme.primaryColor : '#2563eb'} strokeWidth="1.4" />
              </g>

              <AccessoryOverlay
                skinId={skin.id}
                accessory={skin.accessory}
                accentColor={accent}
                inkColor={skin.inkColor || '#1d4ed8'}
                theme={theme}
                topY={12}
                skipHeadband
                isMoving={isMoving}
                isAttacking={isAttacking}
              />
            </g>
          )}

            {isThemed && !isHit && theme.aura !== 'none' && (
              <SkinAuraFront theme={theme} compact={isCompact} />
            )}
          </g>

          {showStageVfx && (motion === 'run' || motion === 'walk' || motion === 'dash') && (
            <StageRunVfxFront
              theme={theme}
              isThemed={isThemed}
              mode={motion === 'dash' ? 'dash' : motion === 'walk' ? 'walk' : 'run'}
            />
          )}

          {showStageVfx && isAttacking && (
            <StageAttackVfx
              fighterId={fighterId}
              skinId={skin.id}
              theme={theme}
              isThemed={isThemed}
              accent={accent}
              secondary={secondary}
              ink={ink}
              uid={uid}
            />
          )}
      </svg>
    </div>
  );
};

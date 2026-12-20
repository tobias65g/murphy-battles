import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Smile, Info, X, Star, Shield } from 'lucide-react';
import { IconBolt, IconCrown, IconLunchbox } from './GameIcons';
import {
  CHEST_TYPES,
  ChestDefinition,
  EMOTES,
  FIGHTERS,
  FIGHTER_RARITY_ORDER,
  FighterRarity,
  SKIN_RARITY_ORDER,
} from '../shared/gameData';
import { ChestRewardResult, PlayerSaveData } from '../utils/playerStore';
import { FighterSprite } from './FighterSprite';
import { RARITY_COLORS, RarityEmblem } from './RarityEmblem';
import { SpinningCoinIcon } from './CoinBadge';
import { soundFx } from '../utils/sound';

const FIGHTER_RARITIES_DESC: FighterRarity[] = [...FIGHTER_RARITY_ORDER].reverse();
const SKIN_RARITIES_DESC = [...SKIN_RARITY_ORDER].reverse();

function formatOddsPct(value: number): string {
  if (value <= 0) return '0%';
  if (Math.abs(value - Math.round(value)) < 0.005) return `${Math.round(value)}%`;
  return `${value.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}%`;
}

function getRewardAccent(reward: ChestRewardResult): { color: string; bg: string; rarityLabel?: string } {
  if (reward.kind === 'fighter' && reward.fighter) {
    const pal = RARITY_COLORS[reward.fighter.rarity];
    return { color: pal.fill, bg: pal.bg, rarityLabel: reward.fighter.rarity };
  }
  if (reward.kind === 'skin' && reward.skin) {
    const pal = RARITY_COLORS[reward.skin.rarity];
    return { color: pal.fill, bg: pal.bg, rarityLabel: reward.skin.rarity };
  }
  if (reward.kind === 'emote' && reward.emote) {
    const pal = RARITY_COLORS[reward.emote.rarity];
    return { color: pal.fill, bg: pal.bg, rarityLabel: reward.emote.rarity };
  }
  if (reward.kind === 'crown-shield') return { color: '#0284c7', bg: '#f0f9ff' };
  if (reward.kind === 'coin-booster') return { color: '#7c3aed', bg: '#f5f3ff' };
  if (reward.kind === 'crown-pack') return { color: '#d97706', bg: '#fffbeb' };
  return { color: '#eab308', bg: '#fefce8' };
}

function isHighRarityReward(reward: ChestRewardResult): boolean {
  const label =
    reward.kind === 'fighter'
      ? reward.fighter?.rarity
      : reward.kind === 'skin'
        ? reward.skin?.rarity
        : reward.kind === 'emote'
          ? reward.emote?.rarity
          : undefined;
  return label === 'Epicki' || label === 'Mityczny' || label === 'Legendarny' || label === 'Hiperskin';
}

interface LunchboxShopProps {
  save: PlayerSaveData;
  onOpenChest: (chestId: ChestDefinition['id']) => ChestRewardResult | null;
  onGoToArena: () => void;
}

const CHEST_THEME: Record<
  ChestDefinition['id'],
  {
    bodyTop: string;
    bodyBot: string;
    lidTop: string;
    lidBot: string;
    trim: string;
    sticker: string;
    badge: string;
    cardGlow: string;
    cardGrad: string;
    shadowColor: string;
    btnClass: string;
    tag?: string;
  }
> = {
  mini: {
    bodyTop: '#f0f9ff',
    bodyBot: '#bae6fd',
    lidTop: '#38bdf8',
    lidBot: '#0284c7',
    trim: '#e0f2fe',
    sticker: 'MINI',
    badge: 'Budżet · x0.5',
    cardGlow: 'rgba(56, 189, 248, 0.22)',
    cardGrad: 'from-sky-50/90 via-white to-blue-50/60',
    shadowColor: '#0369a1',
    btnClass: 'bg-sky-600 hover:bg-sky-500 text-white',
  },
  klasyczna: {
    bodyTop: '#ffffff',
    bodyBot: '#dbeafe',
    lidTop: '#3b82f6',
    lidBot: '#1d4ed8',
    trim: '#facc15',
    sticker: 'ANTEK',
    badge: 'Klasyk',
    cardGlow: 'rgba(37, 99, 235, 0.2)',
    cardGrad: 'from-blue-50/90 via-white to-sky-50/70',
    shadowColor: '#1d4ed8',
    btnClass: 'bg-blue-700 hover:bg-blue-600 text-white',
  },
  skiny: {
    bodyTop: '#ffffff',
    bodyBot: '#d1fae5',
    lidTop: '#10b981',
    lidBot: '#047857',
    trim: '#fef08a',
    sticker: 'STYL',
    badge: 'Skiny 38%',
    cardGlow: 'rgba(16, 185, 129, 0.24)',
    cardGrad: 'from-emerald-50/90 via-white to-teal-50/70',
    shadowColor: '#047857',
    btnClass: 'bg-emerald-600 hover:bg-emerald-500 text-white',
  },
  turbo: {
    bodyTop: '#fffbeb',
    bodyBot: '#fde68a',
    lidTop: '#f59e0b',
    lidBot: '#c2410c',
    trim: '#ffffff',
    sticker: 'TURBO',
    badge: 'Postać 16%',
    cardGlow: 'rgba(245, 158, 11, 0.28)',
    cardGrad: 'from-amber-50/95 via-white to-orange-50/70',
    shadowColor: '#b45309',
    btnClass: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
    tag: 'HIT',
  },
  mistrzowska: {
    bodyTop: '#fdf4ff',
    bodyBot: '#e9d5ff',
    lidTop: '#9333ea',
    lidBot: '#be123c',
    trim: '#fde047',
    sticker: 'MISTRZ',
    badge: 'Hiperskin x9',
    cardGlow: 'rgba(168, 85, 247, 0.34)',
    cardGrad: 'from-rose-50/75 via-white to-amber-50/50',
    shadowColor: '#881337',
    btnClass: 'bg-rose-700 hover:bg-rose-800 text-white',
    tag: 'PREMIUM',
  },
};

function LunchboxIllustration({
  chestId,
  accentColor,
  lidFlying = false,
  className = 'w-44 h-32',
}: {
  chestId: ChestDefinition['id'];
  accentColor: string;
  lidFlying?: boolean;
  className?: string;
}) {
  const th = CHEST_THEME[chestId];
  const gid = `lb-${chestId}`;
  const isMini = chestId === 'mini';
  return (
    <svg viewBox="0 0 180 136" className={`${className} select-none overflow-visible`} aria-hidden="true">
      <g transform={isMini ? 'translate(18 18) scale(0.8)' : undefined}>
      <defs>
        <linearGradient id={`${gid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={th.bodyTop} />
          <stop offset="100%" stopColor={th.bodyBot} />
        </linearGradient>
        <linearGradient id={`${gid}-lid`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={th.lidTop} />
          <stop offset="100%" stopColor={th.lidBot} />
        </linearGradient>
      </defs>

      {/* Contact shadow */}
      <ellipse cx="90" cy="124" rx="64" ry="8" fill="#0f172a" opacity="0.16" />

      {/* Handle behind lid */}
      <g className={lidFlying ? 'anim-chest-lid-fly' : undefined}>
        <path
          d="M64 34 C64 11, 116 11, 116 34"
          fill="none"
          stroke="#0f172a"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M64 34 C64 11, 116 11, 116 34"
          fill="none"
          stroke={th.trim}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>

      {/* Main box body */}
      <rect
        x="22"
        y="48"
        width="136"
        height="74"
        rx="14"
        fill={`url(#${gid}-body)`}
        stroke="#0f172a"
        strokeWidth="3.8"
      />
      {/* Side bevel sheen */}
      <rect x="27" y="54" width="12" height="62" rx="6" fill="#ffffff" opacity="0.62" />
      <rect
        x="34"
        y="58"
        width="112"
        height="54"
        rx="9"
        fill={accentColor}
        fillOpacity="0.12"
        stroke={accentColor}
        strokeWidth="2"
        strokeDasharray="6 4"
      />

      {/* Corner rivets */}
      {[
        [32, 60],
        [148, 60],
        [32, 110],
        [148, 110],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="2.6" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.2" />
      ))}

      {/* Sticker plate */}
      <rect x="46" y="70" width="88" height="30" rx="6" fill="#ffffff" stroke="#0f172a" strokeWidth="2.6" />
      <rect x="49" y="73" width="82" height="24" rx="4" fill={accentColor} fillOpacity="0.1" />
      <text
        x="90"
        y="90"
        textAnchor="middle"
        fill="#0f172a"
        fontSize="13.5"
        fontWeight="900"
        letterSpacing="1.1"
        fontFamily="Bricolage Grotesque, sans-serif"
      >
        {th.sticker}
      </text>

      {/* Playful corner star stamp for turbo & mistrzowska */}
      {(chestId === 'turbo' || chestId === 'mistrzowska') && (
        <polygon
          points="142,66 145,73 153,73 147,78 149,85 142,80 135,85 137,78 131,73 139,73"
          fill="#facc15"
          stroke="#0f172a"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}
      {chestId === 'skiny' && (
        <circle cx="141" cy="74" r="6.5" fill="#34d399" stroke="#0f172a" strokeWidth="1.8" />
      )}

      {/* Lid group */}
      <g
        className={lidFlying ? 'anim-chest-lid-fly' : undefined}
        style={{ transformOrigin: '36px 48px' }}
      >
        <rect
          x="17"
          y="30"
          width="146"
          height="26"
          rx="9"
          fill={`url(#${gid}-lid)`}
          stroke="#0f172a"
          strokeWidth="3.8"
        />
        <rect x="26" y="34.5" width="96" height="5" rx="2.5" fill="#ffffff" opacity="0.45" />
        {/* Two metallic clasps */}
        <rect x="44" y="47" width="16" height="14" rx="3" fill={th.trim} stroke="#0f172a" strokeWidth="2.6" />
        <rect x="120" y="47" width="16" height="14" rx="3" fill={th.trim} stroke="#0f172a" strokeWidth="2.6" />
        <circle cx="52" cy="54" r="2" fill="#0f172a" />
        <circle cx="128" cy="54" r="2" fill="#0f172a" />
      </g>
      </g>
    </svg>
  );
}

const CONFETTI_COLORS = ['#facc15', '#38bdf8', '#f43f5e', '#34d399', '#a855f7', '#fb923c'];

export const LunchboxShop: React.FC<LunchboxShopProps> = ({ save, onOpenChest, onGoToArena }) => {
  const [openingChest, setOpeningChest] = useState<ChestDefinition | null>(null);
  const [openStage, setOpenStage] = useState<'idle' | 'shaking' | 'bursting'>('idle');
  const [pendingReward, setPendingReward] = useState<ChestRewardResult | null>(null);
  const [reward, setReward] = useState<ChestRewardResult | null>(null);
  const [infoChestId, setInfoChestId] = useState<ChestDefinition['id'] | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  useEffect(() => {
    if (!reward && !infoChestId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (reward) setReward(null);
        else if (infoChestId) setInfoChestId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reward, infoChestId]);

  const infoChest = infoChestId ? CHEST_TYPES.find((c) => c.id === infoChestId) || null : null;

  const totalSkinsUnlocked = Object.values(save.unlockedSkins).reduce(
    (sum, list) => sum + list.filter((id) => id !== 'default').length,
    0
  );
  const totalNonDefaultSkins = FIGHTERS.reduce((sum, f) => sum + (f.skins.length - 1), 0);

  const handleBuy = (chest: ChestDefinition) => {
    if (save.coins < chest.cost || openStage !== 'idle') return;
    clearTimers();
    setInfoChestId(null);
    setReward(null);

    const res = onOpenChest(chest.id);
    if (!res) return;
    setPendingReward(res);
    setOpeningChest(chest);
    setOpenStage('shaking');

    // Escalating rattle sound ticks synced with chest shake
    [0, 180, 340, 480, 610, 740, 860].forEach((ms, step) => {
      timersRef.current.push(
        window.setTimeout(() => soundFx.chestShake(step), ms)
      );
    });

    // Stage 2: Lid pops off + sunburst burst!
    timersRef.current.push(
      window.setTimeout(() => {
        setOpenStage('bursting');
        const accent = getRewardAccent(res);
        soundFx.chestBurst(accent.rarityLabel || 'Rzadki');
      }, 1020)
    );

    // Stage 3: Full item reveal modal
    timersRef.current.push(
      window.setTimeout(() => {
        setOpenStage('idle');
        setOpeningChest(null);
        setPendingReward(null);
        setReward(res);
      }, 1520)
    );
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Solid Cobalt Notebook-Cover Hero Banner */}
      <div className="relative overflow-hidden rounded-xl border-2 border-slate-900 bg-blue-700 p-6 sm:p-7 text-white shadow-[4px_4px_0px_#0f172a]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.09]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="text-xs font-bold text-amber-200">
              Sklep Antka · Postacie, skiny i emotki
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
              Śniadaniówka Antek
            </h1>
            <p className="text-blue-100 mt-2 max-w-xl text-sm sm:text-base leading-relaxed">
              Otwieraj śniadaniówki, zbieraj nowe postacie, skiny, tarcze koronek, mnożniki monet oraz emotki do walki.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 bg-slate-950/35 border border-white/25 px-3.5 py-2 rounded-lg">
                <SpinningCoinIcon size={20} />
                <span className="font-mono-nums font-extrabold text-lg text-amber-200">{save.coins}</span>
              </div>
              {(save.doubleCoinMatches || 0) > 0 && (
                <div className="inline-flex items-center gap-1.5 bg-violet-500/40 border border-violet-300/60 px-3 py-2 rounded-xl text-xs font-extrabold">
                  <IconBolt size={16} />
                  <span className="font-mono-nums">x2 ({save.doubleCoinMatches})</span>
                </div>
              )}
              {(save.crownShieldMatches || 0) > 0 && (
                <div
                  className="inline-flex items-center gap-1.5 bg-sky-500/40 border border-sky-200/70 px-3 py-2 rounded-xl text-xs font-extrabold"
                  title="Tarcza Koronek chroni przed utratą koronek po przegranej"
                >
                  <Shield className="w-4 h-4 text-sky-100" />
                  <span className="font-mono-nums">{save.crownShieldMatches}</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => setInfoChestId('klasyczna')}
                className="inline-flex items-center gap-1.5 bg-white text-slate-900 hover:bg-amber-200 px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-colors cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" />
                <span>Szanse dropu</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-100">
              <span>Postacie <strong className="text-white font-mono-nums">{save.unlockedFighters.length}/{FIGHTERS.length}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Skiny <strong className="text-white font-mono-nums">{totalSkinsUnlocked}/{totalNonDefaultSkins}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Emotki <strong className="text-white font-mono-nums">{(save.unlockedEmotes || []).length}/{EMOTES.length}</strong></span>
            </div>
          </div>
        </div>
      </div>

      {/* Distinct Lunchbox Tier Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mt-8">
        {CHEST_TYPES.map((chest) => {
          const canAfford = save.coins >= chest.cost;
          const th = CHEST_THEME[chest.id];
          const isMaster = chest.id === 'mistrzowska';
          return (
            <article
              key={chest.id}
              className={`group rounded-xl p-5 flex flex-col justify-between border-2 border-slate-900 relative transition-transform duration-150 hover:-translate-y-1 bg-white`}
              style={{
                boxShadow: `4px 4px 0px ${th.shadowColor}`,
              }}
            >
              {th.tag && (
                <span
                  className={`absolute -top-3 right-4 px-2.5 py-0.5 rounded-md text-[10px] font-black tracking-wider border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] ${
                    isMaster ? 'bg-amber-300 text-slate-950' : 'bg-rose-500 text-white'
                  }`}
                >
                  {th.tag}
                </span>
              )}

              <div>
                <div className="flex items-center justify-between gap-2 text-xs mb-2">
                  <span className="font-extrabold text-slate-700 truncate">{th.badge}</span>
                  <button
                    type="button"
                    onClick={() => setInfoChestId(chest.id)}
                    aria-label={`Pokaż szanse dropu: ${chest.name}`}
                    title="Szanse na postacie, skiny i nagrody"
                    className="w-7 h-7 rounded-lg border border-slate-300 bg-white/80 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-700 text-slate-600 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Elevated illustration pedestal */}
                <div
                  className="relative py-4 flex items-center justify-center rounded-2xl border border-slate-900/10 overflow-hidden"
                  style={{
                    background: `radial-gradient(circle at 50% 60%, ${th.cardGlow} 0%, rgba(255,255,255,0.65) 75%)`,
                  }}
                >
                  <div className="transition-transform duration-300 group-hover:scale-108 group-hover:-rotate-2">
                    <LunchboxIllustration chestId={chest.id} accentColor={chest.accentColor} />
                  </div>
                </div>

                <h2 className="text-lg font-extrabold text-slate-900 mt-4 leading-tight">{chest.name}</h2>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{chest.description}</p>

                {/* Clean unboxed drop highlights */}
                <div className="mt-3 pt-3 border-t border-slate-200/80 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold text-slate-700">
                  {chest.dropRates.fighter > 0 && (
                    <span className="text-blue-700">Postać {chest.dropRates.fighter}%</span>
                  )}
                  <span aria-hidden="true" className={chest.dropRates.fighter > 0 ? 'text-slate-300' : 'hidden'}>·</span>
                  <span className="text-emerald-700">Skin {chest.dropRates.skin}%</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-sky-700">Tarcza {chest.dropRates.crownShield}%</span>
                </div>
              </div>

              <button
                type="button"
                disabled={!canAfford || openStage !== 'idle'}
                onClick={() => handleBuy(chest)}
                className={`mt-4 w-full py-2.5 px-4 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 border-2 border-slate-900 transition-transform active:translate-y-0.5 whitespace-nowrap cursor-pointer ${
                  canAfford
                    ? `${th.btnClass} shadow-[2px_2px_0px_#0f172a]`
                    : 'bg-slate-200 text-slate-500 border-slate-300 cursor-not-allowed'
                }`}
              >
                {canAfford ? (
                  <>
                    <SpinningCoinIcon size={17} spinning={false} />
                    <span>Otwórz · {chest.cost}</span>
                  </>
                ) : (
                  <>
                    <IconLunchbox size={17} />
                    <span>Brakuje {chest.cost - save.coins}</span>
                  </>
                )}
              </button>
            </article>
          );
        })}
      </div>

      {save.coins < 70 && (
        <div className="mt-8 bg-white border-2 border-slate-900 rounded-2xl p-5 shadow-[4px_4px_0px_#0f172a] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">Potrzebujesz monet na następną Śniadaniówkę?</h3>
            <p className="text-sm text-slate-600 mt-0.5">
              Walcz na arenie albo odbierz nagrody z Karnetu Koronek, aby szybko dozbierać monety!
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToArena}
            className="px-4 py-2.5 bg-blue-700 text-white text-sm font-extrabold rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] hover:bg-blue-600 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Idź na Arenę</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Dramatic Fullscreen Opening Stage (shaking -> bursting) */}
      <AnimatePresence>
        {openStage !== 'idle' && openingChest && pendingReward && (() => {
          const accent = getRewardAccent(pendingReward);
          const isBurst = openStage === 'bursting';
          return (
            <motion.div
              key="chest-open-stage"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 overflow-hidden"
              style={{
                background: isBurst
                  ? `radial-gradient(circle at center, ${accent.color}55 0%, rgba(15,23,42,0.92) 64%)`
                  : 'radial-gradient(circle at center, rgba(30,64,175,0.45) 0%, rgba(9,13,26,0.92) 68%)',
              }}
            >
              {/* Spinning light rays */}
              <div
                className={`pointer-events-none absolute w-[540px] h-[540px] rounded-full ${
                  isBurst ? 'anim-sunburst-fast opacity-70' : 'anim-sunburst-spin opacity-30'
                }`}
                style={{
                  background: `repeating-conic-gradient(from 0deg, ${
                    isBurst ? accent.color : '#fde047'
                  } 0deg 14deg, transparent 14deg 30deg)`,
                  maskImage: 'radial-gradient(circle, black 0%, transparent 66%)',
                  WebkitMaskImage: 'radial-gradient(circle, black 0%, transparent 66%)',
                }}
              />

              {/* Shockwave ring on burst */}
              {isBurst && (
                <div
                  className="pointer-events-none absolute w-48 h-48 rounded-full border-8 anim-shockwave-expand"
                  style={{ borderColor: accent.color }}
                />
              )}

              {/* Confetti burst */}
              {isBurst &&
                Array.from({ length: 24 }).map((_, i) => (
                  <span
                    key={i}
                    className="pointer-events-none absolute w-3 h-3 rounded-xs anim-confetti-fall"
                    style={{
                      left: `${(i * 4.3 + 4) % 94}%`,
                      top: '-24px',
                      backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                      animationDuration: `${1.5 + (i % 5) * 0.3}s`,
                      animationDelay: `${(i % 7) * 0.05}s`,
                    }}
                  />
                ))}

              <div
                className={`relative z-10 ${openStage === 'shaking' ? 'anim-chest-rattle' : 'scale-110 transition-transform duration-200'}`}
              >
                <LunchboxIllustration
                  chestId={openingChest.id}
                  accentColor={openingChest.accentColor}
                  lidFlying={isBurst}
                  className="w-64 h-48 sm:w-72 sm:h-52 drop-shadow-[0_18px_36px_rgba(0,0,0,0.55)]"
                />
              </div>

              <div className="relative z-10 mt-6 text-center">
                <p className="text-sm font-extrabold text-amber-300">
                  {isBurst ? 'Wybuch nagrody!' : `Otwieranie: ${openingChest.name}...`}
                </p>
                {!isBurst && (
                  <div className="mt-2 flex items-center justify-center gap-1.5">
                    {[0, 1, 2].map((dot) => (
                      <span
                        key={dot}
                        className="w-2.5 h-2.5 rounded-full bg-amber-300 animate-bounce"
                        style={{ animationDelay: `${dot * 0.14}s` }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Upgraded Celebratory Reward Reveal Modal */}
      <AnimatePresence>
        {reward && (() => {
          const accent = getRewardAccent(reward);
          const highRarity = isHighRarityReward(reward);
          return (
            <motion.div
              key="chest-reward-modal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden"
              onClick={() => setReward(null)}
            >
              {/* Confetti shower for Epicki/Mityczny/Legendarny/Hiperskin */}
              {highRarity &&
                Array.from({ length: 28 }).map((_, i) => (
                  <span
                    key={i}
                    className="pointer-events-none absolute w-2.5 h-4 rounded-xs anim-confetti-fall"
                    style={{
                      left: `${(i * 3.7 + 2) % 96}%`,
                      top: '-24px',
                      backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                      animationDuration: `${2.2 + (i % 6) * 0.35}s`,
                      animationDelay: `${(i % 8) * 0.12}s`,
                    }}
                  />
                ))}

              <motion.div
                initial={{ scale: 0.72, opacity: 0, y: 24 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.94, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                onClick={(e) => e.stopPropagation()}
                className="relative overflow-hidden bg-white border-2 border-slate-900 rounded-3xl max-w-md w-full p-6 shadow-[8px_8px_0px_#0f172a] text-center"
              >
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-3"
                  style={{ backgroundColor: accent.color }}
                />

                <div className="text-xs font-bold text-slate-500 flex items-center justify-center gap-2 pt-1">
                  <span>{reward.chest.name}</span>
                  {(reward.kind === 'fighter' || reward.kind === 'skin' || reward.kind === 'emote') && (
                    <>
                      <span aria-hidden="true">·</span>
                      <RarityEmblem
                        rarity={
                          reward.kind === 'fighter'
                            ? reward.fighter!.rarity
                            : reward.kind === 'skin'
                              ? reward.skin!.rarity
                              : reward.emote!.rarity
                        }
                        size={18}
                      />
                    </>
                  )}
                </div>

                <h3
                  className={`text-2xl font-extrabold mt-2 anim-reveal-pop ${
                    reward.kind === 'skin' && reward.skin?.rarity === 'Hiperskin'
                      ? 'anim-hyper-text'
                      : 'text-slate-900'
                  }`}
                >
                  {reward.kind === 'fighter' && reward.fighter
                    ? reward.isDuplicate
                      ? `${reward.fighter.name} (Poziom ${reward.newLevel})`
                      : `Nowa postać: ${reward.fighter.name}!`
                    : reward.kind === 'skin' && reward.skin
                      ? reward.isDuplicate
                        ? `Duplikat skina: ${reward.skin.name}`
                        : `Nowy skin: ${reward.skin.name}!`
                      : reward.kind === 'emote' && reward.emote
                        ? reward.isDuplicate
                          ? `Duplikat emotki: ${reward.emote.name}`
                          : `Nowa emotka: ${reward.emote.name}!`
                        : reward.kind === 'crown-shield'
                          ? `Tarcza Koronek!`
                          : reward.kind === 'coin-booster'
                            ? `Mnożnik Monet x2!`
                            : reward.kind === 'crown-pack'
                              ? `Paczka Koronek: +${reward.crownCount || 0}!`
                              : `Monety Antka: +${reward.snackCoins || 0}!`}
                </h3>

                {/* Sunburst Reveal Pedestal */}
                <div
                  className="relative my-5 flex items-center justify-center py-6 rounded-2xl border-2 overflow-hidden"
                  style={{
                    backgroundColor: accent.bg,
                    borderColor: accent.color,
                  }}
                >
                  <div
                    className="pointer-events-none absolute w-72 h-72 rounded-full anim-sunburst-spin opacity-30"
                    style={{
                      background: `repeating-conic-gradient(from 0deg, ${accent.color} 0deg 14deg, transparent 14deg 30deg)`,
                      maskImage: 'radial-gradient(circle, black 0%, transparent 68%)',
                      WebkitMaskImage: 'radial-gradient(circle, black 0%, transparent 68%)',
                    }}
                  />

                  <div className="relative z-10 anim-reveal-pop">
                    {(reward.kind === 'fighter' || reward.kind === 'skin') && reward.fighter && (
                      <FighterSprite
                        fighterId={reward.fighter.id}
                        skinId={reward.skin?.id || 'default'}
                        size={146}
                        motion="run"
                        isAttacking
                        attackLoop
                        showStageVfx
                      />
                    )}
                    {reward.kind === 'emote' && reward.emote && (
                      <div className="flex flex-col items-center gap-2">
                        <div
                          className="px-6 py-3 rounded-2xl border-2 text-2xl font-extrabold shadow-[3px_3px_0px_#0f172a] flex items-center gap-2"
                          style={{
                            backgroundColor: reward.emote.bgColor,
                            borderColor: reward.emote.inkColor,
                            color: reward.emote.inkColor,
                          }}
                        >
                          <Smile className="w-6 h-6" />
                          <span>
                            {reward.emote.symbol} {reward.emote.phrase}
                          </span>
                        </div>
                        <span className="text-xs text-slate-600 font-semibold">
                          Używaj na arenie klawiszem 4!
                        </span>
                      </div>
                    )}
                    {reward.kind === 'crown-pack' && (
                      <div className="flex flex-col items-center gap-2 text-amber-700">
                        <div className="w-22 h-22 rounded-2xl bg-amber-100 border-2 border-amber-500 flex items-center justify-center shadow-[3px_3px_0px_#b45309] anim-victory-crown">
                          <IconCrown size={44} />
                        </div>
                        <span className="text-2xl font-extrabold font-mono-nums">
                          +{reward.crownCount || 0} Koronek
                        </span>
                      </div>
                    )}
                    {reward.kind === 'crown-shield' && (
                      <div className="flex flex-col items-center gap-2 text-sky-700">
                        <div className="w-22 h-22 rounded-2xl bg-sky-100 border-2 border-sky-600 flex flex-col items-center justify-center shadow-[3px_3px_0px_#0369a1]">
                          <Shield className="w-10 h-10 text-sky-700" strokeWidth={2.2} />
                        </div>
                        <span className="text-xl font-extrabold font-mono-nums">
                          +{reward.shieldMatches || 1}{' '}
                          {(reward.shieldMatches || 1) === 1 ? 'mecz ochrony' : 'mecze ochrony'}
                        </span>
                      </div>
                    )}
                    {reward.kind === 'coin-booster' && (
                      <div className="flex flex-col items-center gap-2 text-violet-700">
                        <div className="w-22 h-22 rounded-2xl bg-violet-100 border-2 border-violet-600 flex flex-col items-center justify-center shadow-[3px_3px_0px_#6d28d9]">
                          <IconBolt size={38} />
                          <span className="text-xs font-black font-mono-nums -mt-1">x2</span>
                        </div>
                        <span className="text-xl font-extrabold font-mono-nums">
                          +{reward.boosterMatches || 2}{' '}
                          {(reward.boosterMatches || 2) >= 5
                            ? 'meczów'
                            : (reward.boosterMatches || 2) === 1
                              ? 'mecz'
                              : 'mecze'}{' '}
                          x2 monet
                        </span>
                      </div>
                    )}
                    {reward.kind === 'snack-coins' && (
                      <div className="flex flex-col items-center gap-2 text-amber-700">
                        <SpinningCoinIcon size={64} />
                        <span className="text-2xl font-extrabold font-mono-nums">
                          +{reward.snackCoins || 0} Monet
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {reward.kind === 'fighter' && reward.fighter && (
                  <p className="text-sm text-slate-600">{reward.fighter.description}</p>
                )}
                {reward.kind === 'skin' && reward.skin && reward.fighter && (
                  <div className="text-sm text-slate-600 space-y-1">
                    <p>
                      Skin dla postaci <strong className="text-slate-900">{reward.fighter.name}</strong>
                    </p>
                    <p>{reward.skin.description}</p>
                    {!save.unlockedFighters.includes(reward.fighter.id) && (
                      <p className="text-amber-700 font-medium pt-1">
                        Skin został zapisany — odblokujesz go w pełni po trafieniu {reward.fighter.name}!
                      </p>
                    )}
                  </div>
                )}
                {reward.kind === 'crown-pack' && (
                  <p className="text-sm text-slate-600">
                    Koronki zostały dopisane do <strong>{reward.fighter?.name || 'Wojownika'}</strong> i przybliżyły Cię do kolejnych progów w Karnecie Koronek!
                  </p>
                )}
                {reward.kind === 'crown-shield' && (
                  <p className="text-sm text-slate-600">
                    Chroni Twoje koronki przy przegranej! Przez kolejną{' '}
                    <strong className="text-slate-900">{reward.shieldMatches || 1}</strong>{' '}
                    {(reward.shieldMatches || 1) === 1 ? 'porażkę' : 'porażki'} nie stracisz ani jednej koronki.
                  </p>
                )}
                {reward.kind === 'coin-booster' && (
                  <p className="text-sm text-slate-600">
                    Mnożnik aktywuje się automatycznie — przez kolejne{' '}
                    <strong className="text-slate-900">{reward.boosterMatches || 2}</strong>{' '}
                    {(reward.boosterMatches || 2) >= 5
                      ? 'meczów'
                      : (reward.boosterMatches || 2) === 1
                        ? 'bitwę'
                        : 'bitwy'}{' '}
                    otrzymasz podwójną nagrodę monet po walce!
                  </p>
                )}
                {reward.kind === 'snack-coins' && (
                  <p className="text-sm text-slate-600">
                    Dodatkowa kieszonkowa nagroda prosto ze śniadaniówki Antka — już na Twoim koncie!
                  </p>
                )}

                {reward.isDuplicate && (
                  <div className="mt-4 py-2 px-3 bg-amber-50 border border-amber-200 rounded-lg text-sm font-medium text-amber-900 inline-flex items-center gap-2">
                    <SpinningCoinIcon size={16} />
                    <span>Zwrot za duplikat: +{reward.bonusCoins} monet</span>
                  </div>
                )}

                <div className="mt-6 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setReward(null)}
                    className="flex-1 py-2.5 px-4 bg-slate-900 text-white rounded-xl text-sm font-extrabold border-2 border-slate-900 hover:bg-slate-800 cursor-pointer"
                  >
                    Odbierz
                  </button>
                  {save.coins >= reward.chest.cost && (
                    <button
                      type="button"
                      onClick={() => {
                        const chest = reward.chest;
                        setReward(null);
                        handleBuy(chest);
                      }}
                      className="flex-1 py-2.5 px-4 bg-blue-700 text-white rounded-xl text-sm font-extrabold border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] hover:bg-blue-600 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Star className="w-4 h-4 fill-current" />
                      <span>Następna</span>
                    </button>
                  )}
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Drop Odds Modal */}
      <AnimatePresence>
        {infoChest && (() => {
          const d = infoChest.dropRates;
          const catTotal =
            d.fighter + d.skin + d.emote + d.crownPack + d.snackCoins + d.coinBooster + d.crownShield || 1;
          const fighterPct = (d.fighter / catTotal) * 100;
          const skinPct = (d.skin / catTotal) * 100;
          const fighterWeightTotal =
            FIGHTER_RARITIES_DESC.reduce((sum, r) => sum + (infoChest.weights[r] || 0), 0) || 1;
          const skinWeightTotal =
            SKIN_RARITIES_DESC.reduce((sum, r) => sum + (infoChest.skinWeights[r] || 0), 0) || 1;
          const categories = [
            { label: 'Postać', value: fighterPct, tone: 'text-blue-700' },
            { label: 'Skin', value: skinPct, tone: 'text-slate-900' },
            { label: 'Tarcza Koronek', value: (d.crownShield / catTotal) * 100, tone: 'text-sky-700' },
            { label: 'Mnożnik Monet x2', value: (d.coinBooster / catTotal) * 100, tone: 'text-violet-700' },
            { label: 'Paczka Koronek', value: (d.crownPack / catTotal) * 100, tone: 'text-amber-700' },
            { label: 'Emotka', value: (d.emote / catTotal) * 100, tone: 'text-slate-800' },
            { label: 'Monety', value: (d.snackCoins / catTotal) * 100, tone: 'text-amber-700' },
          ].filter((item) => item.value > 0);

          return (
            <motion.div
              key={`chest-info-${infoChest.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
              onClick={() => setInfoChestId(null)}
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="chest-odds-title"
                initial={{ scale: 0.94, opacity: 0, y: 10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.96, opacity: 0 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white border-2 border-slate-900 rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-5 sm:p-6 shadow-[6px_6px_0px_#0f172a]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-blue-700">Informacje o śniadaniówce</p>
                    <h3 id="chest-odds-title" className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
                      Szanse dropu
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInfoChestId(null)}
                    aria-label="Zamknij okno szans dropu"
                    className="w-8 h-8 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 mt-4">
                  {CHEST_TYPES.map((chest) => {
                    const active = chest.id === infoChest.id;
                    const shortName = chest.name.replace(/Śniadaniówka\s*/i, '').trim() || chest.name;
                    return (
                      <button
                        key={chest.id}
                        type="button"
                        onClick={() => setInfoChestId(chest.id)}
                        className={`px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-700 text-white border-slate-900 shadow-[2px_2px_0px_#0f172a]'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="text-xs font-extrabold leading-tight truncate">{shortName}</div>
                        <div
                          className={`text-[10px] font-mono-nums font-bold mt-0.5 ${
                            active ? 'text-blue-100' : 'text-slate-500'
                          }`}
                        >
                          {chest.cost} monet
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5">
                  <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-slate-200">
                    <h4 className="text-sm font-extrabold text-slate-900">Szanse na rzadkość postaci</h4>
                    {fighterPct > 0 && (
                      <span className="text-[11px] font-mono-nums font-semibold text-blue-700">
                        Postać: {formatOddsPct(fighterPct)}
                      </span>
                    )}
                  </div>

                  {fighterPct <= 0 ? (
                    <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                      Ta śniadaniówka nie zawiera postaci — losuje wyłącznie skiny, emotki, koronki i mnożniki monet.
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500 mt-2.5 mb-1.5">
                        <span>Rzadkość</span>
                        <div className="flex items-center gap-4 text-right">
                          <span className="w-16">Wśród postaci</span>
                          <span className="w-16">Ze skrzynki</span>
                        </div>
                      </div>
                      <div className="space-y-2.5">
                        {FIGHTER_RARITIES_DESC.filter((r) => (infoChest.weights[r] || 0) > 0).map((rarity) => {
                          const pal = RARITY_COLORS[rarity];
                          const relPct = ((infoChest.weights[rarity] || 0) / fighterWeightTotal) * 100;
                          const absPct = (fighterPct * relPct) / 100;
                          const pool = FIGHTERS.filter((f) => f.rarity === rarity);
                          return (
                            <div key={rarity} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <RarityEmblem rarity={rarity} size={16} />
                                  <span className="text-[10px] font-mono-nums text-slate-500">
                                    ({pool.length})
                                  </span>
                                </div>
                                <div className="flex items-center gap-4 text-right font-mono-nums shrink-0">
                                  <span className="w-16 text-xs font-extrabold text-slate-900">
                                    {formatOddsPct(relPct)}
                                  </span>
                                  <span className="w-16 text-xs font-semibold text-slate-600">
                                    {formatOddsPct(absPct)}
                                  </span>
                                </div>
                              </div>
                              <div className="mt-1.5 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full"
                                  style={{ width: `${Math.max(3, relPct)}%`, backgroundColor: pal.fill }}
                                />
                              </div>
                              {pool.length > 0 && (
                                <p className="mt-1 text-[11px] text-slate-500 leading-snug">
                                  {pool.map((f) => f.name).join(', ')}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>

                <div className="mt-5">
                  <h4 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-slate-200">
                    Kategorie nagród
                  </h4>
                  <div className="grid grid-cols-2 gap-2 mt-2.5">
                    {categories.map((cat) => (
                      <div
                        key={cat.label}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                      >
                        <span className="font-semibold text-slate-700 truncate">{cat.label}</span>
                        <span className={`font-mono-nums font-extrabold shrink-0 ${cat.tone}`}>
                          {formatOddsPct(cat.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {skinPct > 0 && (
                  <div className="mt-5">
                    <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-slate-200">
                      <h4 className="text-sm font-extrabold text-slate-900">Szanse na rzadkość skinów</h4>
                      <span className="text-[11px] font-mono-nums font-semibold text-slate-600">
                        Skin: {formatOddsPct(skinPct)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500 mt-2.5 mb-1.5">
                      <span>Rzadkość</span>
                      <div className="flex items-center gap-4 text-right">
                        <span className="w-16">Wśród skinów</span>
                        <span className="w-16">Ze skrzynki</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {SKIN_RARITIES_DESC.filter((r) => (infoChest.skinWeights[r] || 0) > 0).map((rarity) => {
                        const pal = RARITY_COLORS[rarity];
                        const relPct = ((infoChest.skinWeights[rarity] || 0) / skinWeightTotal) * 100;
                        const absPct = (skinPct * relPct) / 100;
                        return (
                          <div key={rarity} className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
                            <div className="flex items-center justify-between gap-2">
                              <RarityEmblem rarity={rarity} size={15} />
                              <div className="flex items-center gap-4 text-right font-mono-nums shrink-0 text-xs">
                                <span className="w-16 font-bold text-slate-900">{formatOddsPct(relPct)}</span>
                                <span className="w-16 text-slate-600">{formatOddsPct(absPct)}</span>
                              </div>
                            </div>
                            <div className="mt-1 h-1 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${Math.max(2, relPct)}%`, backgroundColor: pal.fill }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <p className="mt-4 pt-3 border-t border-slate-200 text-[11px] text-slate-500 leading-relaxed">
                  Gdy wylosujesz postać, nieposiadani bohaterowie tej samej rzadkości mają 40% szansy na priorytet. Duplikat postaci daje +1 poziom (maks. 10) oraz zwrot 35% ceny skrzynki w monetach.
                </p>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </section>
  );
};

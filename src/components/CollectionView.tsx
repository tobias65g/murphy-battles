import React, { useMemo, useState } from 'react';
import {
  Check,
  Lock,
  BookOpen,
  Shield,
  Swords,
  Zap,
  X,
  ArrowUpCircle,
  Crown,
  SlidersHorizontal,
  Smile,
  Play,
} from 'lucide-react';
import {
  EMOTES,
  EXCLUDED_BLACK_CHARACTERS,
  FIGHTERS,
  FighterDefinition,
  FighterRarity,
  SKIN_RARITY_ORDER,
  WEAPONS,
  getCrownRank,
  getFighterMaxJumps,
  getSkinForFighter,
  getWeaponById,
} from '../shared/gameData';
import { getSkinTheme, isNonDefaultTheme } from '../shared/skinThemes';
import { PlayerSaveData, getTotalCrowns, getUpgradeCost } from '../utils/playerStore';
import { FighterAnimMotion, FighterSprite } from './FighterSprite';
import { RarityEmblem, RARITY_COLORS } from './RarityEmblem';
import { SpinningCoinIcon } from './CoinBadge';
import { IconCrown, IconDash, IconRun, IconStand, IconSword, IconWalk } from './GameIcons';
import { resumeAudioIfNeeded, soundFx } from '../utils/sound';

interface CollectionViewProps {
  save: PlayerSaveData;
  onSelectFighter: (fighterId: string) => void;
  onPlayWithFighter?: (fighterId: string) => void;
  onEquipSkin: (fighterId: string, skinId: string) => void;
  onUpgradeFighter: (fighterId: string) => void;
  onEquipEmote: (emoteId: string) => void;
  onBuyOrEquipWeapon: (fighterId: string, weaponId: string) => void;
  onOpenChests: () => void;
}

type RarityFilter = 'all' | 'unlocked' | FighterRarity;
type SortKey = 'rarity' | 'crowns' | 'level';
type InspectorTab = 'overview' | 'skins' | 'loadout' | 'emotes';

const RARITY_ORDER: Record<FighterRarity, number> = {
  Zwykły: 1,
  Rzadki: 2,
  'Bardzo Rzadki': 3,
  Epicki: 4,
  Legendarny: 5,
};

export const CollectionView: React.FC<CollectionViewProps> = ({
  save,
  onSelectFighter,
  onPlayWithFighter,
  onEquipSkin,
  onUpgradeFighter,
  onEquipEmote,
  onBuyOrEquipWeapon,
  onOpenChests,
}) => {
  const [inspectId, setInspectId] = useState<string>(save.selectedFighterId || FIGHTERS[0].id);
  const [previewSkinId, setPreviewSkinId] = useState<string | null>(null);
  const [previewAnim, setPreviewAnim] = useState<'idle' | 'walk' | 'run' | 'dash' | 'attack'>('idle');
  const [attackReplayKey, setAttackReplayKey] = useState(0);
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('rarity');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('overview');
  const [showNotebookModal, setShowNotebookModal] = useState(false);

  const handleInspect = (id: string) => {
    setInspectId(id);
    setPreviewSkinId(null);
  };

  const inspected: FighterDefinition = FIGHTERS.find((f) => f.id === inspectId) || FIGHTERS[0];
  const isUnlocked = save.unlockedFighters.includes(inspected.id);
  const ownedSkins = save.unlockedSkins[inspected.id] || [];
  const equippedSkinId = save.equippedSkins[inspected.id] || 'default';
  const activeSkinId =
    previewSkinId && inspected.skins.some((s) => s.id === previewSkinId)
      ? previewSkinId
      : equippedSkinId;
  const activeSkin = getSkinForFighter(inspected.id, activeSkinId);
  const activeTheme = getSkinTheme(inspected.id, activeSkin.id);
  const isThemedStage = isNonDefaultTheme(activeTheme);
  const activeSkinOwned = ownedSkins.includes(activeSkin.id);
  const fighterLevel = save.fighterLevels[inspected.id] || 1;
  const fighterCrowns = save.fighterCrowns?.[inspected.id] || 0;
  const crownRank = getCrownRank(fighterCrowns);
  const equippedWeaponId = save.equippedWeapons[inspected.id] || 'olowek-hb';
  const weapon = getWeaponById(equippedWeaponId);
  const upgradeCost = getUpgradeCost(fighterLevel);
  const scaledHp = Math.round(inspected.maxHp * (1 + (fighterLevel - 1) * 0.08)) + weapon.hpBonus;
  const rarityPalette = RARITY_COLORS[inspected.rarity];
  const totalCrowns = getTotalCrowns(save);

  const rankProgressPct = (() => {
    if (crownRank.nextCrowns === null) return 100;
    const span = Math.max(1, crownRank.nextCrowns - crownRank.minCrowns);
    return Math.max(0, Math.min(100, Math.round(((fighterCrowns - crownRank.minCrowns) / span) * 100)));
  })();

  const filteredFighters = useMemo(() => {
    const list = FIGHTERS.filter((f) => {
      if (rarityFilter === 'unlocked') return save.unlockedFighters.includes(f.id);
      if (rarityFilter === 'all') return true;
      return f.rarity === rarityFilter;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'crowns') {
        const diff = (save.fighterCrowns?.[b.id] || 0) - (save.fighterCrowns?.[a.id] || 0);
        if (diff !== 0) return diff;
      } else if (sortBy === 'level') {
        const diff = (save.fighterLevels[b.id] || 0) - (save.fighterLevels[a.id] || 0);
        if (diff !== 0) return diff;
      }
      const ownedDiff =
        Number(save.unlockedFighters.includes(b.id)) - Number(save.unlockedFighters.includes(a.id));
      if (sortBy === 'rarity') {
        return RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity];
      }
      return ownedDiff || RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity];
    });
  }, [rarityFilter, sortBy, save.unlockedFighters, save.fighterCrowns, save.fighterLevels]);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Header + Total Crowns Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-300/80">
        <div>
          <p className="text-sm font-medium text-blue-700">
            Wybór Postaci, Koronki, Rangi i Wyposażenie
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 mt-1">
            Postacie i Rangi Koronek
          </h1>
          <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl">
            Zdobywaj koronki każdą postacią, odblokowuj wyższe rangi i dobieraj skiny oraz bronie przed wejściem na arenę.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 border-2 border-amber-400 shadow-[2px_2px_0px_#b45309]">
            <IconCrown size={18} className="shrink-0" />
            <div className="text-xs leading-tight">
              <div className="text-amber-800 font-semibold">Łączne Koronki</div>
              <div className="font-mono-nums font-extrabold text-sm text-slate-900">{totalCrowns}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowNotebookModal(true)}
            className="px-4 py-2.5 bg-white border border-slate-900 rounded-xl text-sm font-semibold text-slate-900 hover:bg-slate-50 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-[2px_2px_0px_#0f172a]"
          >
            <BookOpen className="w-4 h-4 text-blue-700" />
            <span>Oryginalny zeszyt</span>
          </button>
        </div>
      </div>

      {/* Filter & Sort Controls Bar */}
      <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white border-2 border-slate-900 rounded-2xl p-3.5 shadow-[3px_3px_0px_#0f172a]">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', `Wszystkie (${FIGHTERS.length})`],
              ['unlocked', `Odblokowane (${save.unlockedFighters.length})`],
              ['Zwykły', 'Zwykłe'],
              ['Rzadki', 'Rzadkie'],
              ['Bardzo Rzadki', 'Bardzo Rzadkie'],
              ['Epicki', 'Epickie'],
              ['Legendarny', 'Legendarne'],
            ] as [RarityFilter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setRarityFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                rarityFilter === key
                  ? 'bg-blue-700 border-blue-700 text-white'
                  : 'bg-slate-50 border-slate-300 text-slate-700 hover:border-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <SlidersHorizontal className="w-4 h-4 text-slate-500" />
          <label htmlFor="fighter-sort" className="text-xs font-semibold text-slate-600">
            Sortuj:
          </label>
          <select
            id="fighter-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-blue-700"
          >
            <option value="rarity">Według rzadkości</option>
            <option value="crowns">Najwięcej koronek</option>
            <option value="level">Najwyższy poziom</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 mt-6 items-start">
        {/* Left: Clean Grid of Brawler Cards */}
        <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-3.5">
          {filteredFighters.map((f) => {
            const owned = save.unlockedFighters.includes(f.id);
            const active = save.selectedFighterId === f.id;
            const inspecting = inspected.id === f.id;
            const eqSkin = save.equippedSkins[f.id] || 'default';
            const lv = save.fighterLevels[f.id] || 1;
            const fCrowns = save.fighterCrowns?.[f.id] || 0;
            const fRank = getCrownRank(fCrowns);
            const rStyle = RARITY_COLORS[f.rarity];

            return (
              <div
                key={f.id}
                role="button"
                tabIndex={0}
                onClick={() => handleInspect(f.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleInspect(f.id);
                  }
                }}
                className={`text-left rounded-2xl p-3 border-2 transition-all cursor-pointer flex flex-col justify-between relative ${
                  inspecting
                    ? 'bg-white border-blue-700 ring-2 ring-blue-700/20 shadow-[4px_4px_0px_#1d4ed8]'
                    : active
                      ? 'bg-white border-emerald-600 shadow-[3px_3px_0px_#059669]'
                      : `bg-white ${rStyle.border} hover:border-slate-900`
                } ${!owned ? 'opacity-85' : ''}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <RarityEmblem rarity={f.rarity} size={15} showLabel={false} />
                  {owned ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono-nums font-bold text-amber-700">
                      <IconCrown size={13} className="shrink-0" />
                      {fCrowns}
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-400">Zablok.</span>
                  )}
                </div>

                <div className="my-2 flex items-center justify-center relative">
                  <div className={!owned ? 'grayscale opacity-50' : ''}>
                    <FighterSprite fighterId={f.id} skinId={eqSkin} size={82} />
                  </div>
                  {!owned && (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="bg-white/95 border border-slate-400 rounded-lg p-1.5 shadow-xs">
                        <Lock className="w-4 h-4 text-slate-800" />
                      </span>
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-extrabold text-slate-900 text-sm truncate">{f.name}</span>
                    {owned && (
                      <span className="text-[10px] font-mono-nums font-bold text-slate-600 shrink-0">
                        P.{lv}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-1 text-[10px]">
                    <span className={`font-bold truncate ${fRank.textClass}`}>
                      Ranga {fRank.rank}
                    </span>
                    {owned && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectFighter(f.id);
                          handleInspect(f.id);
                        }}
                        className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-blue-700 hover:text-white'
                        }`}
                      >
                        {active ? 'Wybrana' : 'Wybierz'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Clean Tabbed Inspector Panel */}
        <div className="lg:col-span-6 bg-white border-2 border-slate-900 rounded-2xl p-6 shadow-[5px_5px_0px_#0f172a]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <RarityEmblem rarity={inspected.rarity} size={18} />
                {getFighterMaxJumps(inspected) > 1 && (
                  <span className="font-semibold text-blue-700">
                    · {getFighterMaxJumps(inspected) >= 3 ? 'Skok x3' : 'Skok x2'}
                  </span>
                )}
                {isUnlocked && (
                  <span className="font-mono-nums font-bold text-slate-700">
                    · Poziom {fighterLevel}/10
                  </span>
                )}
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                {inspected.name}
              </h2>
              <p className="text-xs text-slate-500">{inspected.subtitle}</p>
            </div>

            {isUnlocked ? (
              <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectFighter(inspected.id)}
                  disabled={save.selectedFighterId === inspected.id}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                    save.selectedFighterId === inspected.id
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 cursor-default'
                      : 'bg-white border-2 border-slate-900 text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {save.selectedFighterId === inspected.id ? 'Wybrana' : 'Wybierz'}
                </button>
                {onPlayWithFighter && (
                  <button
                    type="button"
                    onClick={() => onPlayWithFighter(inspected.id)}
                    className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-blue-700 text-white hover:bg-blue-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-[2px_2px_0px_#0f172a]"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Graj</span>
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenChests}
                className="px-4 py-2 bg-amber-400 text-slate-950 border border-slate-900 rounded-xl text-sm font-bold hover:bg-amber-300 whitespace-nowrap shrink-0 cursor-pointer shadow-[2px_2px_0px_#0f172a]"
              >
                Traf ze skrzynki
              </button>
            )}
          </div>

          {/* Crown Rank Progress Card */}
          <div className={`mt-4 p-3.5 rounded-xl border ${crownRank.bgClass} ${crownRank.borderClass}`}>
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="inline-flex items-center gap-1.5 font-extrabold">
                <IconCrown size={16} className="shrink-0" />
                <span className={crownRank.textClass}>
                  Ranga {crownRank.rank} · {crownRank.title}
                </span>
              </div>
              <span className="font-mono-nums font-extrabold text-slate-900">
                {crownRank.nextCrowns !== null
                  ? `${fighterCrowns} / ${crownRank.nextCrowns} koronek`
                  : `${fighterCrowns} koronek (MAX)`}
              </span>
            </div>
            <div className="mt-2 h-2 bg-white/90 border border-slate-300 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all duration-300"
                style={{ width: `${rankProgressPct}%` }}
              />
            </div>
          </div>

          {/* Sprite Stage */}
          <div
            className={`my-4 py-4 ${isThemedStage ? 'bg-slate-50/90' : rarityPalette.bg} border ${isThemedStage ? 'border-slate-300' : rarityPalette.border} rounded-xl flex flex-col items-center relative overflow-hidden transition-colors duration-300`}
            style={
              isThemedStage
                ? {
                    borderColor: activeTheme.stageRing,
                    backgroundImage: `radial-gradient(ellipse 72% 62% at 50% 42%, ${activeTheme.stageTint}, transparent 76%)`,
                  }
                : undefined
            }
          >
            <div className="w-full h-[176px] flex items-center justify-center relative">
              <div
                className={`transition-transform duration-200 ${
                  previewAnim === 'attack'
                    ? '-translate-x-10 sm:-translate-x-12'
                    : previewAnim === 'dash'
                      ? '-translate-x-3'
                      : 'translate-x-0'
                }`}
              >
                <FighterSprite
                  key={`${inspected.id}-${activeSkin.id}-${previewAnim === 'attack' ? attackReplayKey : previewAnim}`}
                  fighterId={inspected.id}
                  skinId={activeSkin.id}
                  size={134}
                  motion={
                    previewAnim === 'dash'
                      ? 'dash'
                      : previewAnim === 'run'
                        ? 'run'
                        : previewAnim === 'walk'
                          ? 'walk'
                          : ('idle' as FighterAnimMotion)
                  }
                  isAttacking={previewAnim === 'attack'}
                  attackLoop={previewAnim === 'attack'}
                  showStageVfx
                />
              </div>
            </div>

            <div className="mt-1 px-4 text-center text-[11px] font-semibold text-slate-600 flex items-center justify-center gap-1.5 flex-wrap">
              <span className={activeSkin.rarity === 'Hiperskin' ? 'anim-hyper-text font-extrabold' : 'text-slate-900 font-bold'}>
                {activeSkin.name}
              </span>
              {isThemedStage && (
                <>
                  <span className="text-slate-400">·</span>
                  <span>{activeTheme.label}</span>
                </>
              )}
              {!activeSkinOwned && (
                <>
                  <span className="text-slate-400">·</span>
                  <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                    <Lock className="w-3 h-3" />
                    Podgląd (ze skrzynki)
                  </span>
                </>
              )}
              {activeSkinOwned && isUnlocked && activeSkin.id !== equippedSkinId && (
                <button
                  type="button"
                  onClick={() => onEquipSkin(inspected.id, activeSkin.id)}
                  className="ml-1 text-blue-700 hover:underline font-bold cursor-pointer whitespace-nowrap"
                >
                  Załóż
                </button>
              )}
            </div>

            <div className="mt-2.5 inline-flex flex-wrap items-center justify-center gap-1 p-1 rounded-xl bg-white/90 border border-slate-300/90 shadow-xs">
              {(
                [
                  ['idle', 'Stój', <IconStand key="s" size={14} />],
                  ['walk', 'Chód', <IconWalk key="w" size={14} />],
                  ['run', 'Bieg', <IconRun key="r" size={14} />],
                  ['dash', 'Uskok', <IconDash key="d" size={14} />],
                  ['attack', 'Atak', <IconSword key="a" size={14} />],
                ] as const
              ).map(([modeKey, label, icon]) => (
                <button
                  key={modeKey}
                  type="button"
                  onClick={() => {
                    resumeAudioIfNeeded();
                    setPreviewAnim(modeKey);
                    if (modeKey === 'attack') {
                      setAttackReplayKey((k) => k + 1);
                      soundFx.shoot();
                    } else if (modeKey === 'dash') {
                      soundFx.dash();
                    } else if (modeKey === 'run') {
                      soundFx.jump();
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1 ${
                    previewAnim === modeKey
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {icon}
                  <span>{label}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 w-full px-4 grid grid-cols-3 gap-2.5 text-[11px] font-mono-nums text-slate-700">
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>HP</span>
                  <span>{scaledHp}</span>
                </div>
                <div className="h-1.5 bg-white border border-slate-300 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, (scaledHp / 290) * 100)}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>Szybkość</span>
                  <span>{inspected.speed}</span>
                </div>
                <div className="h-1.5 bg-white border border-slate-300 rounded-full overflow-hidden">
                  <div className="h-full bg-sky-500" style={{ width: `${Math.min(100, (inspected.speed / 420) * 100)}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>Moc</span>
                  <span>{inspected.powers.ultimate.damage}</span>
                </div>
                <div className="h-1.5 bg-white border border-slate-300 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-500" style={{ width: `${Math.min(100, (inspected.powers.ultimate.damage / 60) * 100)}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Sub-navigation Tabs inside Inspector */}
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
            {(
              [
                ['overview', 'Moce'],
                ['skins', `Skiny (${ownedSkins.length}/${inspected.skins.length})`],
                ['loadout', 'Broń i Poz.'],
                ['emotes', `Emotki (${(save.unlockedEmotes || []).length})`],
              ] as [InspectorTab, string][]
            ).map(([tKey, label]) => (
              <button
                key={tKey}
                type="button"
                onClick={() => setInspectorTab(tKey)}
                className={`py-2 px-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                  inspectorTab === tKey
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-300'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {inspectorTab === 'overview' && (
            <div className="mt-4 space-y-3">
              <p className="text-sm text-slate-600 leading-relaxed">{inspected.description}</p>

              <div className="space-y-2 pt-2 border-t border-slate-200 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2.5">
                  <Swords className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-900">{inspected.powers.basic.name} (Atak)</div>
                    <div className="text-slate-600">{inspected.powers.basic.description}</div>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2.5">
                  <Shield className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-900">{inspected.powers.special.name} (Specjalny)</div>
                    <div className="text-slate-600">{inspected.powers.special.description}</div>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 flex items-start gap-2.5">
                  <Zap className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-900">{inspected.powers.ultimate.name} (Super)</div>
                    <div className="text-slate-600">{inspected.powers.ultimate.description}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {inspectorTab === 'skins' && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-sm font-bold text-slate-900">
                  Wybierz wygląd postaci
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                {[...inspected.skins]
                  .sort((a, b) => {
                    if (a.id === 'default') return -1;
                    if (b.id === 'default') return 1;
                    return SKIN_RARITY_ORDER.indexOf(a.rarity) - SKIN_RARITY_ORDER.indexOf(b.rarity);
                  })
                  .map((skin) => {
                    const skinUnlocked = ownedSkins.includes(skin.id);
                    const isEquipped = equippedSkinId === skin.id;
                    const isPreviewing = activeSkin.id === skin.id;
                    const sPal = RARITY_COLORS[skin.rarity] || RARITY_COLORS['Zwykły'];
                    const isSpecialTier = skin.rarity === 'Hiperskin' || skin.rarity === 'Mityczny';

                    return (
                      <button
                        key={skin.id}
                        type="button"
                        onClick={() => {
                          setPreviewSkinId(skin.id);
                          if (skinUnlocked && isUnlocked) {
                            onEquipSkin(inspected.id, skin.id);
                          }
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all flex items-center gap-2.5 cursor-pointer ${
                          isEquipped && isPreviewing
                            ? 'border-blue-700 bg-blue-50/80 ring-2 ring-blue-700/20'
                            : isPreviewing
                              ? 'border-amber-500 bg-amber-50/75 ring-2 ring-amber-500/20'
                              : isEquipped
                                ? 'border-blue-500 bg-blue-50/45 hover:border-blue-700'
                                : skinUnlocked && isUnlocked
                                  ? isSpecialTier
                                    ? `${sPal.border} ${sPal.bg} hover:border-slate-900`
                                    : 'border-slate-300 hover:border-slate-900 bg-white'
                                  : isSpecialTier
                                    ? `${sPal.border} ${sPal.bg} opacity-85 hover:opacity-100 hover:border-slate-900`
                                    : 'border-slate-200 bg-slate-50 opacity-85 hover:opacity-100 hover:border-slate-900'
                        }`}
                      >
                        <div className="bg-white border border-slate-200 rounded-lg p-0.5 shrink-0 overflow-hidden">
                          <FighterSprite fighterId={inspected.id} skinId={skin.id} size={46} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-xs font-bold truncate ${
                              skin.rarity === 'Hiperskin' ? 'anim-hyper-text' : 'text-slate-900'
                            }`}
                          >
                            {skin.name}
                          </div>
                          <div className="mt-0.5">
                            <RarityEmblem rarity={skin.rarity} size={13} />
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            {isEquipped
                              ? 'Założony'
                              : isPreviewing && !skinUnlocked
                                ? 'Podgląd · Ze skrzynki'
                                : skinUnlocked && isUnlocked
                                  ? 'Kliknij, aby założyć'
                                  : 'Kliknij, aby obejrzeć'}
                          </div>
                        </div>
                        {isEquipped && <Check className="w-4 h-4 text-blue-700 shrink-0" />}
                        {!skinUnlocked && <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {inspectorTab === 'loadout' && (
            <div className="mt-4 space-y-4">
              {isUnlocked ? (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Ulepszenie Postaci (Poziom {fighterLevel} / 10)
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      +8% HP i +7% obrażeń za każdy kolejny poziom postaci.
                    </div>
                  </div>
                  {fighterLevel < 10 ? (
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={save.coins < upgradeCost}
                        onClick={() => onUpgradeFighter(inspected.id)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                          save.coins >= upgradeCost
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <ArrowUpCircle className="w-4 h-4" />
                        <span>Ulepsz ({upgradeCost})</span>
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs font-bold text-emerald-700 shrink-0">MAX POZIOM</span>
                  )}
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
                  Odblokuj tę postać w skrzynce Śniadaniówka Antek lub Karnecie Koronek, aby ją ulepszać!
                </div>
              )}

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Wybór Broni</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {WEAPONS.map((w) => {
                    const owned = save.unlockedWeapons.includes(w.id);
                    const equipped = equippedWeaponId === w.id;
                    const canBuy = save.coins >= w.cost;

                    return (
                      <button
                        key={w.id}
                        type="button"
                        disabled={!isUnlocked || (!owned && !canBuy)}
                        onClick={() => onBuyOrEquipWeapon(inspected.id, w.id)}
                        className={`p-2.5 rounded-lg border text-left transition-colors ${
                          equipped
                            ? 'border-blue-700 bg-blue-50'
                            : owned
                              ? 'border-slate-300 bg-white hover:border-slate-900 cursor-pointer'
                              : canBuy
                                ? 'border-amber-400 bg-amber-50 hover:bg-amber-100 cursor-pointer'
                                : 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 truncate">{w.name}</span>
                          {equipped ? (
                            <Check className="w-4 h-4 text-blue-700 shrink-0" />
                          ) : !owned ? (
                            <span className="text-[11px] font-mono-nums font-bold text-amber-800 inline-flex items-center gap-1 shrink-0">
                              <SpinningCoinIcon size={13} spinning={false} />
                              {w.cost}
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">{w.description}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {inspectorTab === 'emotes' && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Smile className="w-4 h-4 text-amber-600" />
                  <span>Wybierz emotkę do walki (klawisz 4 / przycisk Emotka)</span>
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {EMOTES.map((em) => {
                  const unlocked = (save.unlockedEmotes || []).includes(em.id);
                  const equipped = save.equippedEmoteId === em.id;
                  return (
                    <button
                      key={em.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onEquipEmote(em.id)}
                      className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-all ${
                        equipped
                          ? 'border-blue-700 bg-blue-50 ring-2 ring-blue-700/20'
                          : unlocked
                            ? 'border-slate-300 bg-white hover:border-slate-900 cursor-pointer'
                            : 'border-slate-200 bg-slate-50 opacity-70 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="px-2.5 py-1 rounded-lg border text-xs font-extrabold shrink-0"
                          style={{
                            backgroundColor: em.bgColor,
                            borderColor: em.inkColor,
                            color: em.inkColor,
                          }}
                        >
                          {em.symbol}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">{em.name}</div>
                          <div className="text-[10px] text-slate-500 truncate">„{em.phrase}”</div>
                        </div>
                      </div>
                      {equipped ? (
                        <Check className="w-4 h-4 text-blue-700 shrink-0" />
                      ) : !unlocked ? (
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {showNotebookModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowNotebookModal(false)}
        >
          <div
            className="bg-white border-2 border-slate-900 rounded-2xl max-w-3xl w-full p-6 shadow-[6px_6px_0px_#0f172a] max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Oryginalny Zeszyt Postaci</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Szkice w kolorze czarnym są wykluczone z areny.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNotebookModal(false)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                aria-label="Zamknij"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl overflow-hidden border border-slate-300 bg-slate-100">
              <img
                src="/assets/aistudio/murphy_dddcd21d.jpeg"
                alt="Oryginalny zeszyt z rysunkami postaci"
                className="w-full h-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="mt-5 pt-4 border-t border-slate-200">
              <h4 className="text-sm font-bold text-slate-900">Wykluczone postacie (kolor czarny):</h4>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {EXCLUDED_BLACK_CHARACTERS.map((item) => (
                  <div key={item.name} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="font-bold text-slate-900">{item.name}</div>
                    <div className="text-slate-600 mt-0.5">{item.reason}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

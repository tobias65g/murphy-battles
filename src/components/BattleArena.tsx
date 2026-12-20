import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CloudLightning,
  Crown,
  Flame,
  HeartPulse,
  LogOut,
  Music,
  Package,
  RotateCcw,
  Settings,
  Skull,
  Smile,
  Smartphone,
  Swords,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { IconBolt, IconCrown, IconDash, IconJump, IconSupernova, IconSword } from './GameIcons';
import {
  ARENA_HALF_D,
  ARENA_HALF_W,
  FighterLoadout,
  MatchState,
  PlayerInputState,
  TeamMode,
  computeBotInput,
  createMatchState,
  getArena3DGeometry,
  stepMatchState,
} from '../shared/combatEngine';
import {
  ArenaMapDefinition,
  BotDifficulty,
  FIGHTERS,
  MATCH_PERK_CONFIG,
  MatchMutator,
  MatchMutatorChoice,
  getBotDifficultySpec,
  getEmoteById,
  getFighterById,
  getFighterMaxJumps,
  getMapById,
  getMutatorSpec,
  pickNonRepeatingBotSkin,
  pickRandomBotPicks,
} from '../shared/gameData';
import { FighterSprite } from './FighterSprite';
import { SpinningCoinIcon } from './CoinBadge';
import {
  ProjectedCrateLabel,
  ProjectedEffectLabel,
  ProjectedFighterLabel,
  ProjectedPickupLabel,
  ThreeArenaScene,
} from './ThreeArenaBuilder';
import {
  pauseBgMusic,
  playAttackSfx,
  setBgMusicMode,
  soundFx,
  toggleBgMusic,
} from '../utils/sound';
import { GameSettings } from '../utils/playerStore';

interface BattleArenaProps {
  mode: 'bot' | 'online';
  yourSlot: number;
  localConfig?: {
    playerId: string;
    nickname: string;
    fighterId: string;
    skinId: string;
    level: number;
    weaponId: string;
    botFighterId: string;
    botSkinId?: string;
    botCount: number; // total fighters 2..10
    botDifficulty: BotDifficulty;
    mutator?: MatchMutatorChoice;
    teamMode: TeamMode;
    mapId: ArenaMapDefinition['id'];
  };
  onlineState?: MatchState | null;
  onlineStateRefProp?: React.MutableRefObject<MatchState | null>;
  onlineRewardCoins?: number | null;
  onlineEndReason?: string | null;
  matchCrownDelta?: number | null;
  promotedRankTitle?: string | null;
  equippedEmoteId?: string;
  onSendOnlineInput?: (input: PlayerInputState) => void;
  onLocalMatchFinish?: (
    won: boolean,
    rewardCoins: number,
    damageDealt: number,
    placement: number,
    totalFighters: number
  ) => void;
  settings: GameSettings;
  doubleCoinApplied?: boolean;
  onOpenSettings?: () => void;
  onToggleMusic?: () => void;
  onRestartMatch?: () => void;
  onExitArena: () => void;
  onGoToChests: () => void;
}

const DIFF_BADGE_CLASS: Record<BotDifficulty, string> = {
  easy: 'bg-emerald-600 border-emerald-300 text-white',
  normal: 'bg-blue-600 border-blue-300 text-white',
  hard: 'bg-amber-500 border-amber-200 text-slate-950',
  insane: 'bg-rose-600 border-rose-300 text-white',
};

const MUTATOR_BADGE_CLASS: Record<MatchMutator, string> = {
  classic: 'bg-slate-700 border-slate-400 text-white',
  'low-gravity': 'bg-violet-600 border-violet-300 text-white',
  'gold-rush': 'bg-amber-400 border-yellow-100 text-slate-950',
  turbo: 'bg-sky-500 border-cyan-200 text-slate-950',
  'crate-party': 'bg-pink-600 border-pink-300 text-white',
  ricochet: 'bg-teal-500 border-teal-100 text-slate-950',
  'hyper-brawl': 'bg-fuchsia-600 border-yellow-200 text-white',
};

const PICKUP_TAG_CONFIG: Record<
  ProjectedPickupLabel['kind'],
  { text: string; className: string }
> = {
  cube: {
    text: '⚡ +1',
    className:
      'px-2 py-0.5 rounded-md bg-emerald-400 border-2 border-slate-950 text-slate-950 font-mono-nums text-[11px] font-black leading-none shadow-[0_2px_0_#020617] whitespace-nowrap anim-float-soft',
  },
  speed: {
    text: 'TURBO',
    className:
      'px-1.5 py-0.5 rounded bg-cyan-300 border border-slate-950 text-slate-950 font-mono-nums text-[9px] font-black leading-none shadow-sm whitespace-nowrap',
  },
  shield: {
    text: 'TARCZA',
    className:
      'px-1.5 py-0.5 rounded bg-sky-300 border border-slate-950 text-slate-950 font-mono-nums text-[9px] font-black leading-none shadow-sm whitespace-nowrap',
  },
  heal: {
    text: '+HP',
    className:
      'px-1.5 py-0.5 rounded bg-amber-300 border border-slate-950 text-slate-950 font-mono-nums text-[9px] font-black leading-none shadow-sm whitespace-nowrap',
  },
  fury: {
    text: '+ULT',
    className:
      'px-1.5 py-0.5 rounded bg-violet-300 border border-slate-950 text-slate-950 font-mono-nums text-[9px] font-black leading-none shadow-sm whitespace-nowrap',
  },
};

const emptyInput = (): PlayerInputState => ({
  moveX: 0,
  moveZ: 0,
  jump: false,
  dash: false,
  basic: false,
  special: false,
  ultimate: false,
  emoteId: null,
  pickPerkIndex: null,
});

function buildLocalLoadouts(cfg: NonNullable<BattleArenaProps['localConfig']>): {
  loadouts: FighterLoadout[];
  teamMode: TeamMode;
} {
  const teamMode = cfg.teamMode || 'solo';
  const teamSize = teamMode === 'trio' ? 3 : teamMode === 'duo' ? 2 : 1;
  const minTotal = teamMode === 'trio' ? 6 : teamMode === 'duo' ? 4 : 2;
  const rawTotal = Math.max(minTotal, Math.min(10, cfg.botCount || minTotal));
  const total =
    teamSize === 1 ? rawTotal : Math.max(minTotal, Math.floor(rawTotal / teamSize) * teamSize);

  const loadouts: FighterLoadout[] = [
    {
      playerId: cfg.playerId,
      nickname: cfg.nickname,
      fighterId: cfg.fighterId,
      skinId: cfg.skinId,
      level: cfg.level,
      weaponId: cfg.weaponId,
      isBot: false,
      teamId: 1,
    },
  ];

  const hasForcedRival =
    cfg.botFighterId !== 'none' && FIGHTERS.some((f) => f.id === cfg.botFighterId);
  const excludeIds = [cfg.fighterId];
  if (hasForcedRival) excludeIds.push(cfg.botFighterId);
  const botPicks = pickRandomBotPicks(total - 1 - (hasForcedRival ? 1 : 0), excludeIds);
  let botCursor = 0;

  for (let i = 1; i < total; i++) {
    const teamId = Math.floor(i / teamSize) + 1;
    const isYourAlly = teamId === 1;
    const useForced = hasForcedRival && !isYourAlly && i === teamSize;
    const pick = useForced ? null : botPicks[botCursor++];
    const fDef = useForced ? getFighterById(cfg.botFighterId) : pick!.fighter;
    const skin = useForced
      ? cfg.botSkinId && cfg.botSkinId !== 'random'
        ? cfg.botSkinId
        : pickNonRepeatingBotSkin(fDef)
      : pick!.skinId;
    loadouts.push({
      playerId: `bot-${i}`,
      nickname: isYourAlly ? `Sojusznik ${fDef.name}` : `Bot ${fDef.name}`,
      fighterId: fDef.id,
      skinId: skin,
      level: Math.max(1, Math.min(5, cfg.level)),
      weaponId: 'olowek-hb',
      isBot: true,
      teamId,
    });
  }
  return { loadouts, teamMode };
}

export const BattleArena: React.FC<BattleArenaProps> = ({
  mode,
  yourSlot,
  localConfig,
  onlineState,
  onlineStateRefProp,
  onlineRewardCoins,
  onlineEndReason,
  matchCrownDelta,
  promotedRankTitle,
  equippedEmoteId,
  onSendOnlineInput,
  onLocalMatchFinish,
  settings,
  doubleCoinApplied = false,
  onOpenSettings,
  onToggleMusic,
  onRestartMatch,
  onExitArena,
  onGoToChests,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<ThreeArenaScene | null>(null);

  const matchRef = useRef<MatchState | null>(null);
  if (matchRef.current === null && mode === 'bot' && localConfig) {
    const built = buildLocalLoadouts(localConfig);
    matchRef.current = createMatchState(
      built.loadouts,
      localConfig.mapId,
      built.teamMode,
      localConfig.botDifficulty,
      localConfig.mutator || 'random'
    );
  }
  const onlineStateRef = useRef<MatchState | null>(onlineStateRefProp?.current || onlineState || null);
  const onlineSmoothRef = useRef<MatchState | null>(null);
  const lastRawPacketRef = useRef<MatchState | null>(null);
  const lastSoundPacketRef = useRef<MatchState | null>(null);
  if (onlineStateRefProp?.current) {
    onlineStateRef.current = onlineStateRefProp.current;
  } else if (onlineState) {
    onlineStateRef.current = onlineState;
  }
  const activeFighterIdForSfx =
    (mode === 'online'
      ? onlineStateRef.current?.fighters.find((f) => f.slot === yourSlot)?.fighterId
      : matchRef.current?.fighters.find((f) => f.slot === yourSlot)?.fighterId) ||
    localConfig?.fighterId ||
    'woren';
  const yourFighterIdRef = useRef<string>(activeFighterIdForSfx);
  yourFighterIdRef.current = activeFighterIdForSfx;

  const fighterOverlayRef = useRef<HTMLDivElement | null>(null);
  const crateOverlayRef = useRef<HTMLDivElement | null>(null);
  const pickupOverlayRef = useRef<HTMLDivElement | null>(null);
  const effectOverlayRef = useRef<HTMLDivElement | null>(null);
  const fighterDomPoolRef = useRef<
    Map<
      number,
      {
        root: HTMLDivElement;
        emoteBox: HTMLDivElement;
        emoteSym: HTMLSpanElement;
        emoteTxt: HTMLSpanElement;
        nameSpan: HTMLSpanElement;
        cubeBadge: HTMLSpanElement;
        hpFill: HTMLDivElement;
        hpText: HTMLDivElement;
        lastKey: string;
      }
    >
  >(new Map());
  const crateDomPoolRef = useRef<
    Map<
      string,
      {
        root: HTMLDivElement;
        fill: HTMLDivElement;
        txt: HTMLDivElement;
        lastKey: string;
      }
    >
  >(new Map());
  const pickupDomPoolRef = useRef<
    Map<string, { root: HTMLDivElement; kind: ProjectedPickupLabel['kind'] }>
  >(new Map());
  const effectDomPoolRef = useRef<Map<string, HTMLDivElement>>(new Map());

  const [hudState, setHudState] = useState<MatchState | null>(() =>
    mode === 'online' ? onlineStateRefProp?.current || onlineState || null : matchRef.current
  );
  const [countdownGoBanner, setCountdownGoBanner] = useState(false);

  const settingsRef = useRef<GameSettings>(settings);
  settingsRef.current = settings;

  const [localReward, setLocalReward] = useState<number | null>(null);
  const [localEndedEarly, setLocalEndedEarly] = useState(false);
  const musicOn = settings.musicEnabled;
  const [selectedSlot, setSelectedSlot] = useState<'basic' | 'special' | 'ultimate'>('basic');
  const detectAutoTouch = () => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth < 768
    );
  };
  const [touchControls, setTouchControls] = useState<boolean>(() =>
    settings.touchMode === 'on' ? true : settings.touchMode === 'off' ? false : detectAutoTouch()
  );
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [personalBanner, setPersonalBanner] = useState<{
    id: string;
    kind: 'kill' | 'streak' | 'death' | 'bounty' | 'hyper' | 'other-kill';
    title: string;
    subtitle: string;
  } | null>(null);
  const [cubePopKey, setCubePopKey] = useState<number>(0);

  const selectedSlotRef = useRef<'basic' | 'special' | 'ultimate'>('basic');
  const activeLpmSlotRef = useRef<'basic' | 'special' | 'ultimate' | null>(null);
  const equippedEmoteRef = useRef<string>(equippedEmoteId || 'gg-antek');
  equippedEmoteRef.current = equippedEmoteId || 'gg-antek';
  const emoteResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pickPerkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasPendingPerksRef = useRef<boolean>(false);
  const personalBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const inputRef = useRef<PlayerInputState>(emptyInput());
  const keysHeldRef = useRef<{ up: boolean; down: boolean; left: boolean; right: boolean }>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const joyVecRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const joyPointerIdRef = useRef<number | null>(null);
  const lastSentJsonRef = useRef<string>('');
  const lastAimSyncRef = useRef<{ ts: number; x: number; z: number }>({ ts: 0, x: 0, z: 0 });
  const finishHandledRef = useRef<boolean>(false);
  const prevHpMapRef = useRef<Map<number, number>>(new Map());
  const prevCountdownSecRef = useRef<number>(4);
  const musicStartedForMatchRef = useRef<boolean>(false);
  const goBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seenKillIdsRef = useRef<Set<string>>(new Set());
  const seenFxIdsRef = useRef<Set<string>>(new Set());
  const seenHazardIdsRef = useRef<Set<string>>(new Set());
  const prevYourCubesRef = useRef<number>(0);
  const prevEventSeqRef = useRef<number>(0);
  const prevPortalChargingRef = useRef<boolean>(false);

  const matchState = hudState;
  const activeMapId = matchState?.mapId || onlineStateRef.current?.mapId || localConfig?.mapId || 'zeszyt';
  const map = getMapById(activeMapId);
  const mapBoxes = useMemo(() => getArena3DGeometry(activeMapId), [activeMapId]);

  useEffect(() => {
    setTouchControls(
      settings.touchMode === 'on' ? true : settings.touchMode === 'off' ? false : detectAutoTouch()
    );
  }, [settings.touchMode]);

  useEffect(() => {
    sceneRef.current?.applySettings({
      fighterHighlight: settings.fighterHighlight,
      graphicsQuality: settings.graphicsQuality,
      theme: settings.theme,
      cameraShake: settings.cameraShake,
    });
  }, [settings.fighterHighlight, settings.graphicsQuality, settings.theme, settings.cameraShake]);

  useEffect(() => {
    musicStartedForMatchRef.current = false;
    pauseBgMusic(true);
    return () => {
      setBgMusicMode('lobby', true);
      if (emoteResetTimerRef.current) clearTimeout(emoteResetTimerRef.current);
      if (pickPerkTimerRef.current) clearTimeout(pickPerkTimerRef.current);
      if (personalBannerTimerRef.current) clearTimeout(personalBannerTimerRef.current);
      if (goBannerTimerRef.current) clearTimeout(goBannerTimerRef.current);
    };
  }, []);

  const syncOnlineNow = useCallback(() => {
    if (mode !== 'online' || !onSendOnlineInput) return;
    const serialized = JSON.stringify(inputRef.current);
    if (serialized !== lastSentJsonRef.current) {
      lastSentJsonRef.current = serialized;
      onSendOnlineInput({ ...inputRef.current });
    }
  }, [mode, onSendOnlineInput]);

  const recomputeMoveAxes = useCallback(() => {
    const k = keysHeldRef.current;
    const kx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    const kz = (k.down ? 1 : 0) - (k.up ? 1 : 0);
    if (kx !== 0 || kz !== 0) {
      inputRef.current.moveX = kx;
      inputRef.current.moveZ = kz;
    } else {
      inputRef.current.moveX = joyVecRef.current.x;
      inputRef.current.moveZ = joyVecRef.current.z;
    }
  }, []);

  const selectAttackSlot = useCallback((slot: 'basic' | 'special' | 'ultimate') => {
    selectedSlotRef.current = slot;
    setSelectedSlot(slot);
    sceneRef.current?.setAimSlot(slot);
  }, []);

  const triggerEmote = useCallback(() => {
    const id = equippedEmoteRef.current || 'gg-antek';
    inputRef.current.emoteId = id;
    soundFx.emote();
    syncOnlineNow();
    if (emoteResetTimerRef.current) clearTimeout(emoteResetTimerRef.current);
    emoteResetTimerRef.current = setTimeout(() => {
      inputRef.current.emoteId = null;
      syncOnlineNow();
    }, 180);
  }, [syncOnlineNow]);

  const pickPerk = useCallback(
    (idx: number) => {
      if (idx < 0 || idx > 2) return;
      inputRef.current.pickPerkIndex = idx;
      soundFx.perkPick();
      syncOnlineNow();
      if (pickPerkTimerRef.current) clearTimeout(pickPerkTimerRef.current);
      pickPerkTimerRef.current = setTimeout(() => {
        inputRef.current.pickPerkIndex = null;
        syncOnlineNow();
      }, 180);
    },
    [syncOnlineNow]
  );

  useEffect(() => {
    const setKey = (code: string, down: boolean, isRepeat: boolean) => {
      const inp = inputRef.current;
      const k = keysHeldRef.current;
      let changed = false;

      if (code === 'KeyA' || code === 'ArrowLeft') {
        if (k.left !== down) { k.left = down; recomputeMoveAxes(); changed = true; }
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        if (k.right !== down) { k.right = down; recomputeMoveAxes(); changed = true; }
      } else if (code === 'KeyW' || code === 'ArrowUp') {
        if (k.up !== down) { k.up = down; recomputeMoveAxes(); changed = true; }
      } else if (code === 'KeyS' || code === 'ArrowDown') {
        if (k.down !== down) { k.down = down; recomputeMoveAxes(); changed = true; }
      } else if (code === 'Space') {
        if (inp.jump !== down) { inp.jump = down; changed = true; }
        if (down && !isRepeat) soundFx.jump();
      } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
        if (inp.dash !== down) { inp.dash = down; changed = true; }
        if (down && !isRepeat) soundFx.dash();
      } else if (code === 'Digit1') {
        if (down) selectAttackSlot('basic');
      } else if (code === 'Digit2') {
        if (down) selectAttackSlot('special');
      } else if (code === 'Digit3') {
        if (down) selectAttackSlot('ultimate');
      } else if (code === 'Digit4') {
        if (down && !isRepeat) triggerEmote();
      } else if (down && !isRepeat && hasPendingPerksRef.current && (code === 'KeyZ' || code === 'F1')) {
        pickPerk(0);
      } else if (down && !isRepeat && hasPendingPerksRef.current && (code === 'KeyX' || code === 'F2')) {
        pickPerk(1);
      } else if (down && !isRepeat && hasPendingPerksRef.current && (code === 'KeyC' || code === 'F3')) {
        pickPerk(2);
      } else if (code === 'KeyJ') {
        if (inp.basic !== down) { inp.basic = down; changed = true; }
        if (down && !isRepeat) playAttackSfx(yourFighterIdRef.current, 'basic');
      } else if (code === 'KeyK') {
        if (inp.special !== down) { inp.special = down; changed = true; }
        if (down && !isRepeat) playAttackSfx(yourFighterIdRef.current, 'special');
      } else if (code === 'KeyL' || code === 'KeyQ' || code === 'KeyE') {
        if (inp.ultimate !== down) { inp.ultimate = down; changed = true; }
        if (down && !isRepeat) playAttackSfx(yourFighterIdRef.current, 'ultimate');
      }

      if (changed) syncOnlineNow();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) ||
        (hasPendingPerksRef.current && ['F1', 'F2', 'F3'].includes(e.code))
      ) {
        e.preventDefault();
      }
      setKey(e.code, true, e.repeat);
    };
    const onKeyUp = (e: KeyboardEvent) => setKey(e.code, false, false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [pickPerk, recomputeMoveAxes, selectAttackSlot, syncOnlineNow, triggerEmote]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const three = new ThreeArenaScene(container, activeMapId, {
      fighterHighlight: settingsRef.current.fighterHighlight,
      graphicsQuality: settingsRef.current.graphicsQuality,
      theme: settingsRef.current.theme,
      cameraShake: settingsRef.current.cameraShake,
    });
    sceneRef.current = three;
    three.setAimSlot(selectedSlotRef.current);

    const onResize = () => three.resize();
    window.addEventListener('resize', onResize);

    const updateDomOverlays = (
      state: MatchState,
      projected: {
        fighterLabels: ProjectedFighterLabel[];
        effectLabels: ProjectedEffectLabel[];
        crateLabels: ProjectedCrateLabel[];
        pickupLabels: ProjectedPickupLabel[];
      }
    ) => {
      const fContainer = fighterOverlayRef.current;
      const cContainer = crateOverlayRef.current;
      const pContainer = pickupOverlayRef.current;
      const eContainer = effectOverlayRef.current;
      const you = state.fighters.find((item) => item.slot === yourSlot) || state.fighters[0];
      const yourTeamId = you ? you.teamId : 1;

      if (fContainer) {
        const seenSlots = new Set<number>();
        for (const lbl of projected.fighterLabels) {
          const f = state.fighters.find((item) => item.slot === lbl.slot);
          if (!f || f.hp <= 0) continue;
          seenSlots.add(f.slot);
          let entry = fighterDomPoolRef.current.get(f.slot);
          if (!entry) {
            const root = document.createElement('div');
            root.className = 'absolute top-0 left-0 flex flex-col items-center will-change-transform';

            const emoteBox = document.createElement('div');
            emoteBox.className =
              'mb-1 px-2 py-0.5 rounded-xl border-2 text-[11px] font-extrabold shadow-md whitespace-nowrap hidden items-center gap-1';
            const emoteSym = document.createElement('span');
            const emoteTxt = document.createElement('span');
            emoteBox.appendChild(emoteSym);
            emoteBox.appendChild(emoteTxt);

            const nameRow = document.createElement('div');
            nameRow.className = 'flex items-center gap-1';
            const nameSpan = document.createElement('span');
            const cubeBadge = document.createElement('span');
            cubeBadge.className =
              'px-1.5 py-0.5 rounded-md bg-emerald-400 border-2 border-yellow-200 text-slate-950 font-mono-nums text-[10px] font-black leading-none shadow-sm hidden';
            nameRow.appendChild(nameSpan);
            nameRow.appendChild(cubeBadge);

            const barOuter = document.createElement('div');
            barOuter.className =
              'relative w-20 h-3 bg-slate-950 border border-slate-800 rounded-md overflow-hidden mt-0.5 shadow-sm';
            const hpFill = document.createElement('div');
            hpFill.className = 'h-full';
            const ticks = document.createElement('div');
            ticks.className = 'absolute inset-0 flex pointer-events-none';
            ticks.innerHTML =
              '<div class="flex-1 border-r border-slate-950/35"></div><div class="flex-1 border-r border-slate-950/35"></div><div class="flex-1"></div>';
            const hpText = document.createElement('div');
            hpText.className =
              'absolute inset-0 flex items-center justify-center text-[9px] font-mono-nums font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]';
            barOuter.appendChild(hpFill);
            barOuter.appendChild(ticks);
            barOuter.appendChild(hpText);

            root.appendChild(emoteBox);
            root.appendChild(nameRow);
            root.appendChild(barOuter);
            fContainer.appendChild(root);

            entry = {
              root,
              emoteBox,
              emoteSym,
              emoteTxt,
              nameSpan,
              cubeBadge,
              hpFill,
              hpText,
              lastKey: '',
            };
            fighterDomPoolRef.current.set(f.slot, entry);
          }

          entry.root.style.display = 'flex';
          entry.root.style.transform = `translate3d(${lbl.x.toFixed(1)}px, ${lbl.y.toFixed(1)}px, 0) translate(-50%, -100%)`;

          const isYou = f.slot === yourSlot;
          const isAlly = !isYou && f.teamId === yourTeamId;
          const isBounty = state.bountySlot === f.slot;
          const pct = Math.max(0, Math.min(100, (f.hp / f.maxHp) * 100));
          const showNicknames = settingsRef.current.showNicknames;
          const activeEmote =
            f.activeEmoteMs > 0 && f.activeEmoteId ? getEmoteById(f.activeEmoteId) : null;
          const stateKey = `${f.nickname}|${f.hp}|${f.maxHp}|${f.powerCubes}|${isYou ? 2 : isAlly ? 1 : 0}|${isBounty ? 1 : 0}|${activeEmote?.id || ''}|${showNicknames ? 1 : 0}`;
          if (entry.lastKey !== stateKey) {
            entry.lastKey = stateKey;
            entry.nameSpan.textContent = showNicknames
              ? isBounty
                ? `👑 ${f.nickname}`
                : f.nickname
              : '👑 LIDER';
            entry.nameSpan.style.display = showNicknames || isBounty ? 'inline-block' : 'none';
            entry.nameSpan.className = `px-1.5 py-0.5 rounded text-[10px] font-extrabold leading-none whitespace-nowrap border shadow-xs ${
              isYou
                ? isBounty
                  ? 'bg-emerald-600 border-yellow-300 text-white ring-1 ring-amber-300'
                  : 'bg-emerald-600 border-emerald-200 text-white'
                : isAlly
                  ? isBounty
                    ? 'bg-sky-600 border-yellow-300 text-white ring-1 ring-amber-300'
                    : 'bg-sky-600 border-sky-200 text-white'
                  : isBounty
                    ? 'bg-amber-950/95 border-yellow-300 text-amber-200 ring-1 ring-amber-300'
                    : 'bg-slate-900/95 border-slate-500 text-white'
            }`;
            if (f.powerCubes > 0) {
              entry.cubeBadge.style.display = 'inline-block';
              entry.cubeBadge.textContent = `⚡ ${f.powerCubes}`;
            } else {
              entry.cubeBadge.style.display = 'none';
            }
            entry.hpFill.className = `h-full ${
              isYou ? 'bg-emerald-400' : isAlly ? 'bg-sky-400' : 'bg-rose-500'
            }`;
            entry.hpFill.style.width = `${pct.toFixed(1)}%`;
            entry.hpText.textContent = String(f.hp);

            if (activeEmote) {
              entry.emoteBox.style.display = 'flex';
              entry.emoteBox.style.backgroundColor = activeEmote.bgColor;
              entry.emoteBox.style.borderColor = activeEmote.inkColor;
              entry.emoteBox.style.color = activeEmote.inkColor;
              entry.emoteSym.textContent = activeEmote.symbol;
              entry.emoteTxt.textContent = activeEmote.phrase;
            } else {
              entry.emoteBox.style.display = 'none';
            }
          }
        }

        for (const [slot, entry] of fighterDomPoolRef.current.entries()) {
          if (!seenSlots.has(slot)) {
            entry.root.style.display = 'none';
          }
        }
      }

      if (cContainer) {
        const seenCrates = new Set<string>();
        for (const cr of projected.crateLabels) {
          seenCrates.add(cr.id);
          let entry = crateDomPoolRef.current.get(cr.id);
          if (!entry) {
            const root = document.createElement('div');
            root.className =
              'absolute top-0 left-0 w-12 h-3 bg-slate-950/90 border border-amber-300 rounded overflow-hidden shadow-sm will-change-transform';
            const fill = document.createElement('div');
            fill.className = 'h-full bg-amber-400';
            const txt = document.createElement('div');
            txt.className =
              'absolute inset-0 flex items-center justify-center text-[8px] font-mono-nums font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]';
            root.appendChild(fill);
            root.appendChild(txt);
            cContainer.appendChild(root);
            entry = { root, fill, txt, lastKey: '' };
            crateDomPoolRef.current.set(cr.id, entry);
          }
          entry.root.style.transform = `translate3d(${cr.x.toFixed(1)}px, ${cr.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
          const crateKind = cr.kind || 'normal';
          const key = `${crateKind}|${cr.hp}|${cr.maxHp}`;
          if (entry.lastKey !== key) {
            entry.lastKey = key;
            const pct = Math.max(0, Math.min(100, (cr.hp / Math.max(1, cr.maxHp)) * 100));
            const isFull = cr.hp >= cr.maxHp - 0.01;
            entry.fill.style.width = `${pct.toFixed(1)}%`;
            if (crateKind === 'golden') {
              entry.root.className =
                'absolute top-0 left-0 w-13 h-3 bg-slate-950/95 border border-yellow-200 rounded overflow-hidden shadow-sm will-change-transform';
              entry.fill.className = 'h-full bg-yellow-400';
              entry.txt.textContent = isFull ? '★ ×2' : `★ ${Math.ceil(cr.hp)}`;
            } else if (crateKind === 'ink-bomb') {
              entry.root.className =
                'absolute top-0 left-0 w-13 h-3 bg-slate-950/95 border border-fuchsia-300 rounded overflow-hidden shadow-sm will-change-transform';
              entry.fill.className = 'h-full bg-fuchsia-500';
              entry.txt.textContent = isFull ? 'BUM!' : `💥 ${Math.ceil(cr.hp)}`;
            } else if (crateKind === 'mystery') {
              entry.root.className =
                'absolute top-0 left-0 w-13 h-3 bg-slate-950/95 border border-cyan-300 rounded overflow-hidden shadow-sm will-change-transform';
              entry.fill.className = 'h-full bg-gradient-to-r from-cyan-400 to-violet-500';
              entry.txt.textContent = isFull ? '? LOS' : `? ${Math.ceil(cr.hp)}`;
            } else {
              entry.root.className =
                'absolute top-0 left-0 w-12 h-3 bg-slate-950/90 border border-amber-300 rounded overflow-hidden shadow-sm will-change-transform';
              entry.fill.className = `h-full ${pct > 45 ? 'bg-amber-400' : 'bg-orange-500'}`;
              entry.txt.textContent = `⚡ ${Math.ceil(cr.hp)}`;
            }
          }
        }
        for (const [id, entry] of crateDomPoolRef.current.entries()) {
          if (!seenCrates.has(id)) {
            entry.root.remove();
            crateDomPoolRef.current.delete(id);
          }
        }
      }

      if (pContainer) {
        const seenPickups = new Set<string>();
        for (const pk of projected.pickupLabels) {
          seenPickups.add(pk.id);
          const cfg = PICKUP_TAG_CONFIG[pk.kind];
          let entry = pickupDomPoolRef.current.get(pk.id);
          if (!entry) {
            const root = document.createElement('div');
            root.className = 'absolute top-0 left-0 will-change-transform';
            const badge = document.createElement('span');
            badge.className = `inline-block ${cfg.className}`;
            badge.textContent = cfg.text;
            root.appendChild(badge);
            pContainer.appendChild(root);
            entry = { root, kind: pk.kind };
            pickupDomPoolRef.current.set(pk.id, entry);
          } else if (entry.kind !== pk.kind) {
            entry.kind = pk.kind;
            const badge = entry.root.firstElementChild as HTMLSpanElement | null;
            if (badge) {
              badge.className = `inline-block ${cfg.className}`;
              badge.textContent = cfg.text;
            }
          }
          entry.root.style.transform = `translate3d(${pk.x.toFixed(1)}px, ${pk.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
        for (const [id, entry] of pickupDomPoolRef.current.entries()) {
          if (!seenPickups.has(id)) {
            entry.root.remove();
            pickupDomPoolRef.current.delete(id);
          }
        }
      }

      if (eContainer) {
        if (!settingsRef.current.showDamageNumbers) {
          eContainer.style.display = 'none';
        } else {
          eContainer.style.display = 'block';
          const seenFx = new Set<string>();
          for (const fx of projected.effectLabels) {
            seenFx.add(fx.id);
            let el = effectDomPoolRef.current.get(fx.id);
            if (!el) {
              el = document.createElement('div');
              el.className =
                'absolute top-0 left-0 font-mono-nums font-extrabold text-sm drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)] whitespace-nowrap will-change-transform';
              eContainer.appendChild(el);
              effectDomPoolRef.current.set(fx.id, el);
            }
            el.textContent = fx.text;
            el.style.color = fx.color;
            el.style.opacity = String(fx.opacity);
            el.style.transform = `translate3d(${fx.x.toFixed(1)}px, ${fx.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
          }
          for (const [id, el] of effectDomPoolRef.current.entries()) {
            if (!seenFx.has(id)) {
              el.remove();
              effectDomPoolRef.current.delete(id);
            }
          }
        }
      }
    };

    const interpolateOnlineState = (raw: MatchState, dtSec: number): MatchState => {
      const prev = onlineSmoothRef.current;
      if (!prev || prev.mapId !== raw.mapId || prev.fighters.length !== raw.fighters.length || raw.elapsedMs < prev.elapsedMs) {
        const cloned: MatchState = {
          ...raw,
          fighters: raw.fighters.map((f) => ({
            ...f,
            perks: f.perks ? [...f.perks] : [],
            pendingPerks: f.pendingPerks ? [...f.pendingPerks] : null,
          })),
          projectiles: raw.projectiles.map((p) => ({ ...p })),
          effects: raw.effects.map((e) => ({ ...e })),
          pickups: raw.pickups.map((pk) => ({ ...pk })),
          crates: raw.crates ? raw.crates.map((c) => ({ ...c })) : [],
          hazards: raw.hazards ? raw.hazards.map((h) => ({ ...h })) : [],
          killFeed: raw.killFeed ? raw.killFeed.map((k) => ({ ...k })) : [],
          hotZone: raw.hotZone ? { ...raw.hotZone } : null,
          inkBoss: raw.inkBoss ? { ...raw.inkBoss } : null,
        };
        onlineSmoothRef.current = cloned;
        lastRawPacketRef.current = raw;
        return cloned;
      }

      const isNewPacket = raw !== lastRawPacketRef.current;
      if (isNewPacket) {
        lastRawPacketRef.current = raw;
        prev.projectiles = raw.projectiles.map((p) => ({ ...p }));
        prev.effects = raw.effects.map((e) => ({ ...e }));
        prev.pickups = raw.pickups.map((pk) => ({ ...pk }));
        prev.crates = raw.crates ? raw.crates.map((c) => ({ ...c })) : [];
        prev.hazards = raw.hazards ? raw.hazards.map((h) => ({ ...h })) : [];
        prev.killFeed = raw.killFeed ? raw.killFeed.map((k) => ({ ...k })) : [];
        prev.countdownMs = raw.countdownMs;
      } else {
        for (const p of prev.projectiles) {
          p.x += p.vx * dtSec;
          p.y += p.vy * dtSec;
          p.z += p.vz * dtSec;
        }
        for (const h of prev.hazards) {
          h.delayMs = Math.max(0, h.delayMs - dtSec * 1000);
        }
        if (prev.countdownMs > 0) {
          prev.countdownMs = Math.max(0, prev.countdownMs - dtSec * 1000);
        }
      }

      prev.status = raw.status;
      prev.elapsedMs = Math.max(prev.elapsedMs, raw.elapsedMs);
      prev.stormRadius = raw.stormRadius;
      prev.aliveCount = raw.aliveCount;
      prev.winnerSlot = raw.winnerSlot;
      prev.winnerTeamId = raw.winnerTeamId;
      prev.lastEventText = raw.lastEventText;
      prev.botDifficulty = raw.botDifficulty;
      prev.mutator = raw.mutator;
      prev.bountySlot = raw.bountySlot;
      prev.hotZone = raw.hotZone ? { ...raw.hotZone } : null;
      if (raw.inkBoss) {
        if (prev.inkBoss && prev.inkBoss.id === raw.inkBoss.id) {
          const ba = 1 - Math.exp(-18 * dtSec);
          prev.inkBoss.x += (raw.inkBoss.x - prev.inkBoss.x) * ba;
          prev.inkBoss.z += (raw.inkBoss.z - prev.inkBoss.z) * ba;
          prev.inkBoss.hp = raw.inkBoss.hp;
          prev.inkBoss.maxHp = raw.inkBoss.maxHp;
          prev.inkBoss.facingAngle = raw.inkBoss.facingAngle;
          prev.inkBoss.hitFlashMs = raw.inkBoss.hitFlashMs;
          prev.inkBoss.remainingMs = raw.inkBoss.remainingMs;
          prev.inkBoss.maxMs = raw.inkBoss.maxMs;
        } else {
          prev.inkBoss = { ...raw.inkBoss };
        }
      } else {
        prev.inkBoss = null;
      }
      prev.activeEvent = raw.activeEvent;
      prev.activeEventLabel = raw.activeEventLabel;
      prev.activeEventMs = raw.activeEventMs;
      prev.activeEventSeq = raw.activeEventSeq;
      prev.superRushMs = raw.superRushMs;

      const alpha = 1 - Math.exp(-22 * dtSec);
      for (let i = 0; i < raw.fighters.length; i++) {
        const dst = prev.fighters[i];
        const src = raw.fighters[i];
        const jumpDist = Math.hypot(src.x - dst.x, src.z - dst.z);
        if (jumpDist > 5.5) {
          dst.x = src.x;
          dst.y = src.y;
          dst.z = src.z;
          dst.facingAngle = src.facingAngle;
        } else {
          dst.x += (src.x - dst.x) * alpha;
          dst.y += (src.y - dst.y) * alpha;
          dst.z += (src.z - dst.z) * alpha;
          let angleDiff = src.facingAngle - dst.facingAngle;
          while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
          while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
          dst.facingAngle += angleDiff * alpha;
        }
        dst.vx = src.vx;
        dst.vy = src.vy;
        dst.vz = src.vz;
        dst.facing = src.facing;
        dst.hp = src.hp;
        dst.maxHp = src.maxHp;
        dst.ammo = src.ammo;
        dst.ultCharge = src.ultCharge;
        dst.shieldMs = src.shieldMs;
        dst.counterMs = src.counterMs;
        dst.stunMs = src.stunMs;
        dst.slowMs = src.slowMs;
        dst.spinMs = src.spinMs;
        dst.attackAnimMs = src.attackAnimMs;
        dst.lastAttackSlot = src.lastAttackSlot;
        dst.dashAnimMs = src.dashAnimMs;
        dst.landAnimMs = src.landAnimMs;
        dst.hitFlashMs = src.hitFlashMs;
        dst.dyingMs = src.dyingMs;
        dst.activeEmoteId = src.activeEmoteId;
        dst.activeEmoteMs = src.activeEmoteMs;
        dst.isGrounded = src.isGrounded;
        dst.jumpsRemaining = src.jumpsRemaining;
        dst.fighterId = src.fighterId;
        dst.skinId = src.skinId;
        dst.inBush = src.inBush;
        dst.powerCubes = src.powerCubes;
        dst.speedBoostMs = src.speedBoostMs;
        dst.killStreak = src.killStreak;
        dst.multiKillCount = src.multiKillCount;
        dst.bonusCoins = src.bonusCoins || 0;
        dst.portalChargeMs = src.portalChargeMs || 0;
        dst.portalCooldownMs = src.portalCooldownMs || 0;
        dst.portalId = src.portalId ?? null;
        dst.furyCharge = src.furyCharge || 0;
        dst.hyperMs = src.hyperMs || 0;
        dst.perks = src.perks ? [...src.perks] : [];
        dst.pendingPerks = src.pendingPerks ? [...src.pendingPerks] : null;
        dst.perkDraftsGranted = src.perkDraftsGranted || 0;
        dst.basicShotCounter = src.basicShotCounter || 0;
      }

      return prev;
    };

    let active = true;
    let rafId = 0;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let lastTs = performance.now();
    let hudSyncAccumMs = 0;
    let lastCountdownSec = 4;
    let sentFinishHud = false;

    const frame = () => {
      if (!active) return;
      const now = performance.now();
      const dtMs = Math.min(45, Math.max(8, now - lastTs));
      lastTs = now;

      if (mode === 'bot' && matchRef.current && matchRef.current.status === 'fighting') {
        const st = matchRef.current;
        const inputs: PlayerInputState[] = st.fighters.map((f) => {
          if (f.slot === yourSlot) return { ...inputRef.current };
          return computeBotInput(f, st);
        });
        stepMatchState(st, inputs, dtMs);
      }

      const rawState =
        mode === 'online'
          ? onlineStateRefProp?.current || onlineStateRef.current
          : matchRef.current;
      if (rawState) {
        if (mode === 'bot' || rawState !== lastSoundPacketRef.current) {
          lastSoundPacketRef.current = rawState;
          let maxDmgDrop = 0;
          let anyKo = false;
          for (const f of rawState.fighters) {
            const prev = prevHpMapRef.current.get(f.slot);
            if (typeof prev === 'number' && f.hp < prev) {
              maxDmgDrop = Math.max(maxDmgDrop, prev - f.hp);
              if (f.hp <= 0 && prev > 0) anyKo = true;
            }
            prevHpMapRef.current.set(f.slot, f.hp);
          }

          let youGotKill = false;
          let youClaimedBounty = false;
          let youStreakLevel = 0;
          let youDied = false;
          if (rawState.killFeed && rawState.killFeed.length > 0) {
            for (const entry of rawState.killFeed) {
              if (seenKillIdsRef.current.has(entry.id)) continue;
              seenKillIdsRef.current.add(entry.id);
              const isFresh = rawState.elapsedMs - (entry.timeMs || 0) <= 2400;
              if (!isFresh) continue;
              if (entry.killerSlot === yourSlot) {
                youGotKill = true;
                const multi = entry.multiKill || 0;
                const st = entry.streak || 0;
                const isStreak = multi >= 2 || st >= 3;
                if (entry.isBounty) {
                  youClaimedBounty = true;
                  const bountyCoins = rawState.mutator === 'gold-rush' ? 30 : 15;
                  setPersonalBanner({
                    id: entry.id,
                    kind: 'bounty',
                    title: `ŁOWCA NAGRÓD! · ${entry.victimName}`,
                    subtitle: `Korona Lidera zdobyta! +${bountyCoins} monet`,
                  });
                } else if (isStreak) {
                  youStreakLevel = Math.max(youStreakLevel, multi, st);
                  const streakTitle =
                    multi >= 4
                      ? `POCZWÓRNE KO! · ${entry.victimName}`
                      : multi === 3
                        ? `POTRÓJNE KO! · ${entry.victimName}`
                        : multi === 2
                          ? `PODWÓJNE KO! · ${entry.victimName}`
                          : st >= 4
                            ? `NIEPOWSTRZYMANY! · ${entry.victimName}`
                            : `SERIA x${st}! · ${entry.victimName}`;
                  setPersonalBanner({
                    id: entry.id,
                    kind: 'streak',
                    title: streakTitle,
                    subtitle: `Seria eliminacji: ${st} · +1 KO`,
                  });
                } else {
                  setPersonalBanner({
                    id: entry.id,
                    kind: 'kill',
                    title: `WYELIMINOWAŁEŚ ${entry.victimName}!`,
                    subtitle: 'Świetne trafienie · +1 KO',
                  });
                }
                if (personalBannerTimerRef.current) clearTimeout(personalBannerTimerRef.current);
                personalBannerTimerRef.current = setTimeout(
                  () => setPersonalBanner(null),
                  entry.isBounty ? 3000 : isStreak ? 2850 : 2650
                );
              } else if (entry.victimSlot === yourSlot) {
                youDied = true;
                setPersonalBanner({
                  id: entry.id,
                  kind: 'death',
                  title: `${entry.victimName} — ELIMINACJA`,
                  subtitle:
                    entry.isStorm || !entry.killerName
                      ? 'Zginąłeś w Atramentowej Burzy'
                      : `Zostałeś zabity przez ${entry.killerName}`,
                });
                if (personalBannerTimerRef.current) clearTimeout(personalBannerTimerRef.current);
                personalBannerTimerRef.current = setTimeout(() => setPersonalBanner(null), 3400);
              } else {
                // Announce every other player/bot death so players always see who killed whom
                setPersonalBanner({
                  id: entry.id,
                  kind: 'other-kill',
                  title: entry.isStorm || !entry.killerName
                    ? `${entry.victimName} zginął w burzy`
                    : `${entry.victimName} zabity przez ${entry.killerName}`,
                  subtitle: entry.isStorm || !entry.killerName
                    ? 'Atramentowa Burza'
                    : `${entry.killerName} zdobył eliminację`,
                });
                if (personalBannerTimerRef.current) clearTimeout(personalBannerTimerRef.current);
                personalBannerTimerRef.current = setTimeout(() => setPersonalBanner(null), 2600);
              }
            }
            if (seenKillIdsRef.current.size > 120) {
              const keep = Array.from(seenKillIdsRef.current).slice(-40);
              seenKillIdsRef.current = new Set(keep);
            }
          }

          let playBounce = false;
          let playSpeed = false;
          let playCrateHit = false;
          let playCrateBreak = false;
          let playGoldenCrate = false;
          let playInkBomb = false;
          let playPortalWarp = false;
          let playZoneCapture = false;
          let playBountyFx = false;
          let playMeteorBoom = false;
          let playHyperStart = false;
          let playMysteryCrate = false;
          let playRicochet = false;
          let playBossSpawn = false;
          let playBossDefeat = false;
          let playBossSlam = false;
          let hasTwinBeam = false;
          let twinBeamOwn = false;
          let twinBeamX = 0;
          let twinBeamZ = 0;
          for (const fx of rawState.effects) {
            if (seenFxIdsRef.current.has(fx.id)) continue;
            seenFxIdsRef.current.add(fx.id);
            if (fx.label === 'HOP!' && fx.ownerSlot === yourSlot) playBounce = true;
            else if (fx.label === 'TURBO!' && fx.ownerSlot === yourSlot) playSpeed = true;
            else if (fx.kind === 'twin-beam-flash') {
              hasTwinBeam = true;
              if (fx.ownerSlot === yourSlot) twinBeamOwn = true;
              twinBeamX = fx.x;
              twinBeamZ = fx.z;
            } else if (fx.kind === 'crate-hit') playCrateHit = true;
            else if (fx.kind === 'crate-break') {
              if (fx.label.includes('ZŁOTA')) playGoldenCrate = true;
              else playCrateBreak = true;
            } else if (fx.kind === 'ink-boom') playInkBomb = true;
            else if (
              fx.kind === 'portal-warp' &&
              fx.ownerSlot === yourSlot &&
              fx.label === 'PORTAL!'
            ) {
              playPortalWarp = true;
            } else if (fx.kind === 'zone-burst') playZoneCapture = true;
            else if (fx.kind === 'bounty' && fx.ownerSlot === yourSlot) playBountyFx = true;
            else if (fx.kind === 'meteor-boom') playMeteorBoom = true;
            else if (fx.kind === 'hyper-burst' && fx.ownerSlot === yourSlot) playHyperStart = true;
            else if (fx.kind === 'mystery-pop') playMysteryCrate = true;
            else if (fx.kind === 'ricochet' && fx.ownerSlot === yourSlot) playRicochet = true;
            else if (fx.kind === 'boss-slam') {
              if (fx.label === 'KRÓL POKONANY!') playBossDefeat = true;
              else if (fx.label === 'KRÓL KLEKS!') playBossSpawn = true;
              else playBossSlam = true;
            }
          }
          if (seenFxIdsRef.current.size > 160) {
            const keep = Array.from(seenFxIdsRef.current).slice(-60);
            seenFxIdsRef.current = new Set(keep);
          }

          let playMeteorWarn = false;
          if (rawState.hazards && rawState.hazards.length > 0) {
            for (const hz of rawState.hazards) {
              if (seenHazardIdsRef.current.has(hz.id)) continue;
              seenHazardIdsRef.current.add(hz.id);
              playMeteorWarn = true;
            }
            if (seenHazardIdsRef.current.size > 100) {
              const keep = Array.from(seenHazardIdsRef.current).slice(-30);
              seenHazardIdsRef.current = new Set(keep);
            }
          }

          const youRaw = rawState.fighters.find((item) => item.slot === yourSlot);
          hasPendingPerksRef.current = Boolean(
            rawState.status === 'fighting' &&
              youRaw &&
              youRaw.hp > 0 &&
              youRaw.pendingPerks &&
              youRaw.pendingPerks.length > 0
          );
          const curCubes = youRaw ? youRaw.powerCubes : 0;
          const isChargingPortal = Boolean(
            youRaw && youRaw.hp > 0 && (youRaw.portalChargeMs || 0) > 0
          );
          if (rawState.elapsedMs < 200 || rawState.countdownMs > 0) {
            prevYourCubesRef.current = curCubes;
            prevEventSeqRef.current = rawState.activeEventSeq || 0;
            prevPortalChargingRef.current = false;
          } else {
            if (curCubes > prevYourCubesRef.current) {
              soundFx.powerCube();
              setCubePopKey((k) => k + 1);
            }
            prevYourCubesRef.current = curCubes;

            if (isChargingPortal && !prevPortalChargingRef.current) {
              soundFx.portalCharge();
            }
            prevPortalChargingRef.current = isChargingPortal;

            const curEvtSeq = rawState.activeEventSeq || 0;
            if (curEvtSeq > prevEventSeqRef.current) {
              prevEventSeqRef.current = curEvtSeq;
              soundFx.eventStart();
            }
          }

          if (playBounce) soundFx.bounce();
          if (playSpeed) soundFx.speedBoost();
          if (hasTwinBeam) {
            const dist = youRaw ? Math.hypot(twinBeamX - youRaw.x, twinBeamZ - youRaw.z) : 0;
            if (twinBeamOwn) three.triggerCameraShake(0.68);
            else if (dist < 42) three.triggerCameraShake(0.42);
          }
          if (playPortalWarp) {
            soundFx.portalWarp();
            three.triggerCameraShake(0.28);
          }
          if (playZoneCapture) {
            soundFx.zoneCapture();
            three.triggerCameraShake(0.45);
          }
          if (playGoldenCrate) {
            soundFx.goldenCrate();
            three.triggerCameraShake(0.32);
          } else if (playCrateBreak) {
            soundFx.crateBreak();
            three.triggerCameraShake(0.26);
          } else if (playCrateHit) {
            soundFx.crateHit();
          }
          if (playInkBomb) {
            soundFx.inkBomb();
            three.triggerCameraShake(0.55);
          }
          if (playMeteorBoom) {
            soundFx.meteorBoom();
            three.triggerCameraShake(0.62);
          } else if (playMeteorWarn) {
            soundFx.meteorWarn();
          }
          if (playMysteryCrate) {
            soundFx.mysteryCrate();
            three.triggerCameraShake(0.32);
          }
          if (playRicochet) soundFx.ricochet();
          if (playBossDefeat) {
            soundFx.bossDefeat();
            three.triggerCameraShake(0.92);
          } else if (playBossSpawn) {
            soundFx.bossSpawn();
            three.triggerCameraShake(0.68);
          } else if (playBossSlam) {
            three.triggerCameraShake(0.55);
          }
          if (playHyperStart) {
            soundFx.hyperStart();
            three.triggerCameraShake(0.6);
            if (!youGotKill && !youDied && !youClaimedBounty) {
              setPersonalBanner({
                id: `hyper-${rawState.elapsedMs}`,
                kind: 'hyper',
                title: 'HIPER-TUSZ!',
                subtitle: '+25% obrażeń · +20% prędkości · +12 HP',
              });
              if (personalBannerTimerRef.current) clearTimeout(personalBannerTimerRef.current);
              personalBannerTimerRef.current = setTimeout(() => setPersonalBanner(null), 2200);
            }
          }

          if (youClaimedBounty || playBountyFx) {
            soundFx.bountyClaim();
            three.triggerCameraShake(0.85);
          } else if (youStreakLevel > 0) {
            soundFx.streak(youStreakLevel);
            three.triggerCameraShake(0.82);
          } else if (youGotKill) {
            soundFx.kill();
            three.triggerCameraShake(0.72);
          } else if (youDied || anyKo) {
            soundFx.ko();
            three.triggerCameraShake(0.68);
          } else if (maxDmgDrop > 0) {
            soundFx.hit();
            if (maxDmgDrop >= 20) three.triggerCameraShake(0.45);
          }
        }

        const renderState =
          mode === 'online' ? interpolateOnlineState(rawState, dtMs / 1000) : rawState;
        const projected = three.update(renderState, yourSlot, dtMs / 1000);
        updateDomOverlays(renderState, projected);

        const curCdSec = rawState.countdownMs > 0 ? Math.ceil(rawState.countdownMs / 1000) : 0;
        const cdChanged = curCdSec !== lastCountdownSec;
        lastCountdownSec = curCdSec;

        const justFinished = rawState.status === 'finished' && !sentFinishHud;
        if (justFinished) sentFinishHud = true;
        if (rawState.status !== 'finished') sentFinishHud = false;

        hudSyncAccumMs += dtMs;
        if ((!sentFinishHud && (hudSyncAccumMs >= 95 || cdChanged)) || justFinished) {
          hudSyncAccumMs = 0;
          setHudState({
            ...rawState,
            fighters: rawState.fighters.map((f) => ({
              ...f,
              perks: f.perks ? [...f.perks] : [],
              pendingPerks: f.pendingPerks ? [...f.pendingPerks] : null,
            })),
            projectiles: [...rawState.projectiles],
            effects: [...rawState.effects],
            pickups: [...rawState.pickups],
            crates: rawState.crates ? [...rawState.crates] : [],
            hazards: rawState.hazards ? [...rawState.hazards] : [],
            killFeed: rawState.killFeed ? [...rawState.killFeed] : [],
            hotZone: rawState.hotZone ? { ...rawState.hotZone } : null,
            inkBoss: rawState.inkBoss ? { ...rawState.inkBoss } : null,
          });
        }
      }

      if (three.isSoftwareGl) {
        const gl = three.renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          if (sync) {
            gl.flush();
            const poll = () => {
              if (!active) {
                gl.deleteSync(sync);
                return;
              }
              const res = gl.clientWaitSync(sync, 0, 0);
              if (res === gl.WAIT_FAILED || res === gl.ALREADY_SIGNALED || res === gl.CONDITION_SATISFIED) {
                gl.deleteSync(sync);
                timerId = setTimeout(frame, 42);
              } else {
                timerId = setTimeout(poll, 16);
              }
            };
            timerId = setTimeout(poll, 16);
            return;
          }
        }
        timerId = setTimeout(frame, 55);
      } else {
        rafId = requestAnimationFrame(frame);
      }
    };

    if (three.isSoftwareGl) {
      timerId = setTimeout(frame, 16);
    } else {
      rafId = requestAnimationFrame(frame);
    }

    const fighterPool = fighterDomPoolRef.current;
    const cratePool = crateDomPoolRef.current;
    const pickupPool = pickupDomPoolRef.current;
    const effectPool = effectDomPoolRef.current;

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      if (timerId) clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      fighterPool.forEach((entry) => entry.root.remove());
      fighterPool.clear();
      cratePool.forEach((entry) => entry.root.remove());
      cratePool.clear();
      pickupPool.forEach((entry) => entry.root.remove());
      pickupPool.clear();
      effectPool.forEach((el) => el.remove());
      effectPool.clear();
      onlineSmoothRef.current = null;
      three.dispose();
      sceneRef.current = null;
    };
  }, [activeMapId, mode, yourSlot, onlineStateRefProp]);

  const countdownMs = matchState ? matchState.countdownMs : null;

  useEffect(() => {
    if (countdownMs === null) return;
    const curSec = countdownMs > 0 ? Math.ceil(countdownMs / 1000) : 0;
    if (curSec > 0 && curSec !== prevCountdownSecRef.current) {
      soundFx.countdownTick(curSec);
      prevCountdownSecRef.current = curSec;
    } else if (curSec === 0 && !musicStartedForMatchRef.current) {
      musicStartedForMatchRef.current = true;
      const hadCountdown = prevCountdownSecRef.current > 0 && prevCountdownSecRef.current <= 3;
      prevCountdownSecRef.current = 0;
      setBgMusicMode('battle', true);
      if (hadCountdown) {
        soundFx.countdownGo();
        setCountdownGoBanner(true);
        if (goBannerTimerRef.current) clearTimeout(goBannerTimerRef.current);
        goBannerTimerRef.current = setTimeout(() => {
          goBannerTimerRef.current = null;
          setCountdownGoBanner(false);
        }, 850);
      }
    }
  }, [countdownMs]);

  useEffect(() => {
    if (!matchState) return;
    const you = matchState.fighters.find((f) => f.slot === yourSlot) || matchState.fighters[0];
    const yourTeamId = you.teamId;

    const yourTeamAliveOrDying = matchState.fighters.some(
      (f) => f.teamId === yourTeamId && (f.hp > 0 || f.dyingMs > 0)
    );
    const anyDying = matchState.fighters.some((f) => f.hp <= 0 && f.dyingMs > 0);
    const aliveTeamIds = new Set(matchState.fighters.filter((f) => f.hp > 0).map((f) => f.teamId));
    const noEnemiesLeft = matchState.countdownMs <= 0 && aliveTeamIds.size <= 1 && !anyDying;

    if (
      mode === 'bot' &&
      !finishHandledRef.current &&
      (matchState.status === 'finished' || !yourTeamAliveOrDying || noEnemiesLeft)
    ) {
      finishHandledRef.current = true;
      const won =
        (matchState.status === 'finished' &&
          (matchState.winnerTeamId === yourTeamId || matchState.winnerSlot === yourSlot)) ||
        (noEnemiesLeft && aliveTeamIds.has(yourTeamId));
      if (won) soundFx.win();
      const place = won ? 1 : you?.placement || matchState.aliveCount + 1;
      const diffSpec = getBotDifficultySpec(localConfig?.botDifficulty || matchState.botDifficulty);
      const baseReward = won ? 75 + (you?.kills || 0) * 8 : place <= 3 ? 45 : 25;
      const reward =
        Math.max(10, Math.round(baseReward * diffSpec.coinMultiplier)) + (you?.bonusCoins || 0);
      if (matchRef.current && matchRef.current.status !== 'finished') {
        matchRef.current.status = 'finished';
        if (won) {
          matchRef.current.winnerSlot = yourSlot;
          matchRef.current.winnerTeamId = yourTeamId;
        }
        setLocalEndedEarly(true);
      }
      setLocalReward(reward);
      onLocalMatchFinish?.(
        won,
        reward,
        you?.damageDealt || 0,
        place,
        matchState.fighters.length
      );
    }

    if (mode === 'online' && (matchState.status === 'finished' || noEnemiesLeft) && !finishHandledRef.current) {
      finishHandledRef.current = true;
      if (
        matchState.winnerTeamId === yourTeamId ||
        matchState.winnerSlot === yourSlot ||
        (noEnemiesLeft && aliveTeamIds.has(yourTeamId))
      ) {
        soundFx.win();
      }
    }
  }, [matchState, mode, yourSlot, onLocalMatchFinish, localConfig?.botDifficulty]);

  const setActionControl = (key: 'jump' | 'dash' | 'basic' | 'special' | 'ultimate', pressed: boolean) => {
    inputRef.current[key] = pressed;
    if (pressed) {
      if (key === 'jump') soundFx.jump();
      else if (key === 'dash') soundFx.dash();
      else if (key === 'ultimate') playAttackSfx(yourFighterIdRef.current, 'ultimate');
      else if (key === 'special') playAttackSfx(yourFighterIdRef.current, 'special');
      else playAttackSfx(yourFighterIdRef.current, 'basic');
    }
    syncOnlineNow();
  };

  const handleExitWithReward = () => {
    if (mode === 'bot' && !finishHandledRef.current && matchRef.current) {
      finishHandledRef.current = true;
      const st = matchRef.current;
      const youFighter = st.fighters.find((f) => f.slot === yourSlot) || st.fighters[0];
      const place = youFighter?.placement || st.aliveCount + 1;
      const diffSpec = getBotDifficultySpec(localConfig?.botDifficulty || st.botDifficulty);
      const baseReward = place <= 3 ? 45 : 25;
      const reward =
        Math.max(10, Math.round(baseReward * diffSpec.coinMultiplier)) +
        (youFighter?.bonusCoins || 0);
      onLocalMatchFinish?.(
        false,
        reward,
        youFighter?.damageDealt || 0,
        place,
        st.fighters.length
      );
    }
    onExitArena();
  };

  const handleRestartBot = () => {
    if (!localConfig) return;
    finishHandledRef.current = false;
    prevHpMapRef.current.clear();
    seenKillIdsRef.current.clear();
    seenFxIdsRef.current.clear();
    seenHazardIdsRef.current.clear();
    prevYourCubesRef.current = 0;
    prevEventSeqRef.current = 0;
    prevPortalChargingRef.current = false;
    prevCountdownSecRef.current = 4;
    musicStartedForMatchRef.current = false;
    pauseBgMusic(true);
    if (goBannerTimerRef.current) {
      clearTimeout(goBannerTimerRef.current);
      goBannerTimerRef.current = null;
    }
    setCountdownGoBanner(false);
    setPersonalBanner(null);
    setLocalReward(null);
    setLocalEndedEarly(false);
    onRestartMatch?.();
    const built = buildLocalLoadouts(localConfig);
    const fresh = createMatchState(
      built.loadouts,
      localConfig.mapId,
      built.teamMode,
      localConfig.botDifficulty,
      localConfig.mutator || 'random'
    );
    matchRef.current = fresh;
    setHudState(fresh);
  };

  const updateJoystickFromEvent = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = Math.max(32, rect.width / 2 - 14);
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    const nx = Math.abs(dx) < 5 ? 0 : Math.max(-1, Math.min(1, dx / maxR));
    const nz = Math.abs(dy) < 5 ? 0 : Math.max(-1, Math.min(1, dy / maxR));
    joyVecRef.current = { x: nx, z: nz };
    recomputeMoveAxes();
    syncOnlineNow();
  };

  const handleJoystickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerIdRef.current = e.pointerId;
    updateJoystickFromEvent(e);
  };

  const handleJoystickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystickFromEvent(e);
  };

  const handleJoystickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerIdRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    joyVecRef.current = { x: 0, z: 0 };
    recomputeMoveAxes();
    syncOnlineNow();
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const hit = sceneRef.current?.raycastGround(e.clientX, e.clientY);
    if (hit) {
      inputRef.current.aimX = hit.x;
      inputRef.current.aimZ = hit.z;
      if (mode === 'online') {
        const now = performance.now();
        const prev = lastAimSyncRef.current;
        if (now - prev.ts >= 45 && Math.hypot(hit.x - prev.x, hit.z - prev.z) > 0.25) {
          lastAimSyncRef.current = { ts: now, x: hit.x, z: hit.z };
          syncOnlineNow();
        }
      }
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const hit = sceneRef.current?.raycastGround(e.clientX, e.clientY);
    if (hit) {
      inputRef.current.aimX = hit.x;
      inputRef.current.aimZ = hit.z;
    }
    if (e.button === 2) {
      setActionControl('special', true);
    } else if (e.button === 0) {
      const slot = selectedSlotRef.current;
      activeLpmSlotRef.current = slot;
      setActionControl(slot, true);
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (e.button === 2) {
      setActionControl('special', false);
    } else {
      const active = activeLpmSlotRef.current || selectedSlotRef.current;
      activeLpmSlotRef.current = null;
      setActionControl(active, false);
    }
  };

  if (!matchState) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-900 text-white">
        <div className="bg-slate-800 border-2 border-slate-600 rounded-2xl p-8 text-center">
          <div className="text-lg font-bold">Łączenie z areną Brawl...</div>
        </div>
      </div>
    );
  }

  const you = matchState.fighters.find((f) => f.slot === yourSlot) || matchState.fighters[0];
  const yourTeamId = you.teamId;
  const allies = matchState.fighters.filter((f) => f.teamId === yourTeamId && f.slot !== yourSlot);
  const youDef = getFighterById(you.fighterId);
  const totalFighters = matchState.fighters.length;
  const aliveTeamSet = new Set(matchState.fighters.filter((f) => f.hp > 0).map((f) => f.teamId));
  const aliveTeamsCount = aliveTeamSet.size;
  const anyDeadDyingNow = matchState.fighters.some((f) => f.hp <= 0 && f.dyingMs > 0);
  const noOpponentsLeft = matchState.countdownMs <= 0 && aliveTeamsCount <= 1 && !anyDeadDyingNow;
  const elapsedSec = Math.floor(matchState.elapsedMs / 1000);
  const isFinished =
    matchState.status === 'finished' ||
    localEndedEarly ||
    noOpponentsLeft ||
    (mode === 'online' && onlineRewardCoins !== null);
  const won =
    isFinished &&
    (matchState.winnerTeamId === yourTeamId ||
      matchState.winnerSlot === yourSlot ||
      (noOpponentsLeft && aliveTeamSet.has(yourTeamId)));
  const displayReward =
    mode === 'online'
      ? onlineRewardCoins
      : localReward !== null
        ? doubleCoinApplied
          ? localReward * 2
          : localReward
        : null;

  const specialCdSec = Math.ceil(you.specialCooldownMs / 100) / 10;
  const dashCdSec = Math.ceil(you.dashCooldownMs / 100) / 10;
  const specialCdLabel = specialCdSec.toFixed(1);
  const dashCdLabel = dashCdSec.toFixed(1);
  const specialMaxCd = Math.max(1, youDef.powers.special.cooldownMs || 3500);
  const specialReadyPct =
    you.specialCooldownMs <= 0 ? 100 : Math.max(0, Math.min(100, (1 - you.specialCooldownMs / specialMaxCd) * 100));
  const ultPct = Math.max(0, Math.min(100, Math.round(you.ultCharge)));
  const ammoFullCount = Math.floor(you.ammo);
  const crownDeltaVal = matchCrownDelta ?? 0;
  const hpPct = Math.max(0, Math.min(100, (you.hp / you.maxHp) * 100));
  const modeLabel = matchState.teamMode === 'trio' ? 'TRIO' : matchState.teamMode === 'duo' ? 'DUO' : 'SOLO';
  const hasBots = matchState.fighters.some((f) => f.isBot);
  const diffSpec = getBotDifficultySpec(localConfig?.botDifficulty || matchState.botDifficulty);
  const mutatorSpec = getMutatorSpec(matchState.mutator);
  const isNonClassicMutator = mutatorSpec.id !== 'classic';
  const hotZone = matchState.hotZone && !isFinished ? matchState.hotZone : null;
  const inkBoss = matchState.inkBoss && !isFinished ? matchState.inkBoss : null;
  const topObjectiveCount = (hotZone ? 1 : 0) + (inkBoss ? 1 : 0);
  const hasActiveEvent = Boolean(matchState.activeEvent && matchState.activeEventMs > 0 && !isFinished);
  const activePerks = you.perks || [];
  const pendingPerks = !isFinished && you.hp > 0 && you.pendingPerks && you.pendingPerks.length > 0 ? you.pendingPerks : null;
  hasPendingPerksRef.current = Boolean(pendingPerks);
  const isHyper = (you.hyperMs || 0) > 0;
  const furyPct = isHyper
    ? Math.max(0, Math.min(100, ((you.hyperMs || 0) / 6000) * 100))
    : Math.max(0, Math.min(100, you.furyCharge || 0));
  const activeEventStyle =
    matchState.activeEvent === 'meteor'
      ? 'bg-violet-800 border-violet-300 text-white'
      : matchState.activeEvent === 'ink-boss'
        ? 'bg-purple-800 border-fuchsia-300 text-white'
        : matchState.activeEvent === 'crate-drop'
          ? 'bg-emerald-700 border-emerald-200 text-white'
          : matchState.activeEvent === 'healing-break'
            ? 'bg-green-700 border-green-200 text-white'
            : matchState.activeEvent === 'hot-zone'
              ? 'bg-amber-400 border-yellow-100 text-slate-950'
              : 'bg-amber-500 border-yellow-100 text-slate-950';

  return (
    <div className="h-screen w-full overflow-hidden flex flex-col bg-slate-950 select-none">
      {/* TOP COMPACT BRAWL HUD */}
      <header className="shrink-0 bg-slate-900 border-b-2 border-slate-700 px-3 py-1.5 flex items-center justify-between gap-2 text-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="bg-slate-800 border border-slate-600 rounded-lg p-0.5 shrink-0">
            <FighterSprite fighterId={you.fighterId} skinId={you.skinId} size={34} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold leading-tight truncate">
              <span>{you.nickname}</span>
              <span className="text-[10px] font-mono-nums text-emerald-400">Poz.{you.level}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <div className="w-24 sm:w-32 h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-600">
                <div
                  className={`h-full transition-all ${hpPct > 35 ? 'bg-emerald-500' : 'bg-red-500'}`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              <span className="text-[11px] font-mono-nums font-bold text-slate-200">
                {you.hp}/{you.maxHp}
              </span>
            </div>
          </div>

          {/* Dedicated Prominent Power Cube Counter */}
          <div
            key={cubePopKey}
            className={`shrink-0 px-2 py-1 rounded-xl border-2 flex items-center gap-1.5 ${
              you.powerCubes > 0
                ? 'bg-emerald-500 border-yellow-200 text-slate-950 shadow-[0_0_10px_rgba(16,185,129,0.55)] anim-cube-pop'
                : 'bg-slate-800 border-emerald-500/50 text-emerald-300'
            }`}
            title="Zebrane Kostki Mocy (wypadają ze skrzynek oraz 1/3 z pokonanych graczy; każda daje +12% obrażeń i +14 maks. HP)"
          >
            <Zap
              className={`w-4 h-4 shrink-0 ${
                you.powerCubes > 0 ? 'text-yellow-100 fill-current' : 'text-emerald-400'
              }`}
            />
            <div className="leading-none font-mono-nums">
              <div className="text-sm font-black">{you.powerCubes}</div>
              <div
                className={`text-[9px] font-extrabold hidden sm:block ${
                  you.powerCubes > 0 ? 'text-slate-900' : 'text-emerald-400/80'
                }`}
              >
                {you.powerCubes > 0 ? `+${you.powerCubes * 12}%` : 'KOSTKI'}
              </div>
            </div>
          </div>

          {activePerks.length > 0 && (
            <div className="flex items-center gap-1 shrink-0">
              {activePerks.map((pid) => {
                const spec = MATCH_PERK_CONFIG[pid];
                if (!spec) return null;
                return (
                  <div
                    key={pid}
                    className={`px-1.5 py-0.5 rounded-lg border text-[10px] font-extrabold inline-flex items-center gap-1 shadow-xs ${spec.accentClass}`}
                    title={`${spec.name}: ${spec.description}`}
                  >
                    <span className="text-xs leading-none">{spec.emoji}</span>
                    <span className="hidden lg:inline whitespace-nowrap">{spec.shortName}</span>
                  </div>
                );
              })}
            </div>
          )}

          {allies.length > 0 && (
            <div className="hidden xl:flex items-center gap-1.5 pl-2 border-l border-slate-700">
              {allies.map((ally) => (
                <div
                  key={ally.slot}
                  className="px-2 py-0.5 rounded-lg bg-sky-950/80 border border-sky-500/60 text-[10px] font-mono-nums"
                >
                  <div className="font-bold text-sky-200 truncate max-w-[76px]">{ally.nickname}</div>
                  <div className="text-sky-400">{ally.hp > 0 ? `${ally.hp} HP` : 'KO'}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-mono-nums shrink-0">
          <div className="px-2 py-0.5 rounded-md bg-blue-600 border-2 border-slate-950 font-black text-[11px] text-white shadow-[2px_2px_0px_#020617]">
            {modeLabel}
          </div>
          {hasBots && (
            <div
              className={`hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-md border-2 font-black text-[10px] whitespace-nowrap shadow-[1.5px_1.5px_0px_#020617] ${DIFF_BADGE_CLASS[diffSpec.id]}`}
              title={`Poziom botów: ${diffSpec.label} (mnożnik monet ×${diffSpec.coinMultiplier.toFixed(1)})`}
            >
              <span>{diffSpec.shortLabel}</span>
              <span>×{diffSpec.coinMultiplier.toFixed(1)}</span>
            </div>
          )}
          {isNonClassicMutator && (
            <div
              className={`hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-md border-2 font-black text-[10px] whitespace-nowrap shadow-[1.5px_1.5px_0px_#020617] ${MUTATOR_BADGE_CLASS[mutatorSpec.id]}`}
              title={`Modyfikator: ${mutatorSpec.label} — ${mutatorSpec.description}`}
            >
              <span>{mutatorSpec.emoji}</span>
              <span>{mutatorSpec.shortLabel}</span>
            </div>
          )}
          {(you.bonusCoins || 0) > 0 && (
            <div
              className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-300 border-2 border-slate-950 text-slate-950 font-black text-[10px] whitespace-nowrap shadow-[1.5px_1.5px_0px_#020617]"
              title="Bonusowe monety zdobyte w tym meczu (złote skrzynki, Gorąca Strefa, Korona Lidera)"
            >
              <SpinningCoinIcon size={11} />
              <span>+{you.bonusCoins}</span>
            </div>
          )}
          <div className="hidden lg:block px-2 py-0.5 rounded-md bg-white text-slate-900 border-2 border-slate-950 font-extrabold text-[11px] truncate max-w-[155px] shadow-[2px_2px_0px_#020617]">
            {map.name}
          </div>
          <div className="px-2.5 py-1 rounded-md bg-amber-300 border-2 border-slate-950 font-black text-slate-950 tabular-nums shadow-[2px_2px_0px_#020617]">
            {matchState.teamMode === 'solo'
              ? `Żywi: ${matchState.aliveCount}/${totalFighters}`
              : `Drużyny: ${aliveTeamsCount}`}
          </div>
          <div className="px-2 py-1 rounded-md bg-rose-100 border-2 border-slate-950 font-black text-rose-900 tabular-nums shadow-[2px_2px_0px_#020617]">
            KO: {you.kills}
          </div>
          <div className="hidden sm:block px-2 py-1 rounded-md bg-slate-100 border-2 border-slate-950 font-extrabold text-slate-900 tabular-nums shadow-[2px_2px_0px_#020617]">
            {elapsedSec}s
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setTouchControls((v) => !v)}
            className={`px-2 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
              touchControls
                ? 'bg-emerald-700 border-emerald-500 text-white'
                : 'bg-slate-800 border-slate-600 text-slate-300'
            }`}
            title="Pokaż lub ukryj sterowanie dotykowe na telefon"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Telefon</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (onToggleMusic) onToggleMusic();
              else toggleBgMusic();
            }}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
              musicOn
                ? 'bg-blue-700 border-blue-500 text-white'
                : 'bg-slate-800 border-slate-600 text-slate-300'
            }`}
            title="Przełącz muzykę w tle"
          >
            {musicOn ? <Music className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{musicOn ? 'Muzyka' : 'Wycisz'}</span>
          </button>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="p-1.5 sm:px-2 sm:py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-xs font-semibold text-slate-200 hover:bg-slate-700 hover:border-slate-400 inline-flex items-center gap-1 cursor-pointer"
              title="Ustawienia gry"
              aria-label="Otwórz ustawienia gry"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={you.hp <= 0 ? handleExitWithReward : onExitArena}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-xs font-semibold text-white hover:bg-red-700 hover:border-red-500 inline-flex items-center gap-1 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Wyjdź</span>
          </button>
        </div>
      </header>

      {/* CENTER ARENA VIEWPORT */}
      <div
        className="flex-1 min-h-0 relative overflow-hidden cursor-crosshair touch-none"
        onPointerMove={handleCanvasPointerMove}
        onPointerDown={handleCanvasPointerDown}
        onPointerUp={handleCanvasPointerUp}
        onPointerLeave={() => {
          sceneRef.current?.hideAimReticle();
          setActionControl('basic', false);
          setActionControl('special', false);
          setActionControl('ultimate', false);
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div ref={mountRef} className="absolute inset-0 w-full h-full" />

        {/* Imperative 60fps Overhead HP Bars, Crate Bars, Pickup Tags & Damage Popups */}
        <div ref={crateOverlayRef} className="absolute inset-0 pointer-events-none overflow-hidden" />
        <div ref={pickupOverlayRef} className="absolute inset-0 pointer-events-none overflow-hidden" />
        <div ref={fighterOverlayRef} className="absolute inset-0 pointer-events-none overflow-hidden" />
        <div ref={effectOverlayRef} className="absolute inset-0 pointer-events-none overflow-hidden" />

        {/* 3-Second Round Start Countdown Overlay */}
        {!isFinished && (matchState.countdownMs > 0 || countdownGoBanner) && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            {matchState.countdownMs > 0 ? (
              <div
                key={Math.ceil(matchState.countdownMs / 1000)}
                className="flex flex-col items-center anim-countdown-pop"
              >
                <div className="px-3.5 py-1 rounded-md bg-slate-900 border-2 border-amber-400 text-amber-300 text-xs font-extrabold shadow-md mb-2">
                  Przygotuj się do bitwy
                </div>
                <div className="w-28 h-28 rounded-3xl bg-amber-400 border-4 border-slate-950 shadow-[6px_6px_0px_#0f172a] flex items-center justify-center">
                  <span className="font-display text-6xl font-black text-slate-950">
                    {Math.ceil(matchState.countdownMs / 1000)}
                  </span>
                </div>
                <div
                  className={`mt-3 px-4 py-1.5 rounded-xl border-2 shadow-[3px_3px_0px_#0f172a] text-center max-w-xs ${MUTATOR_BADGE_CLASS[mutatorSpec.id]}`}
                >
                  <div className="text-xs font-black tracking-wide uppercase">
                    {mutatorSpec.emoji} {mutatorSpec.label}
                  </div>
                  <div className="text-[11px] font-semibold opacity-95 mt-0.5">
                    {mutatorSpec.description}
                  </div>
                </div>
              </div>
            ) : (
              <div className="anim-countdown-pop px-8 py-4 rounded-2xl bg-emerald-500 border-4 border-slate-950 shadow-[6px_6px_0px_#0f172a]">
                <span className="font-display text-4xl sm:text-5xl font-black text-white tracking-wider">
                  WALCZ!
                </span>
              </div>
            )}
          </div>
        )}

        {/* Handcrafted Notebook Event Strip */}
        <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-md bg-[#fffef8] border-2 border-slate-900 text-[11px] font-extrabold text-slate-900 whitespace-nowrap max-w-[90%] truncate shadow-[2px_2px_0px_#0f172a]">
          {matchState.lastEventText}
        </div>

        {/* Dynamic Mid-Match Arena Event Banner */}
        {hasActiveEvent && (
          <div
            key={matchState.activeEventSeq}
            className={`pointer-events-none absolute top-10 left-1/2 z-20 anim-event-banner px-4 py-1.5 rounded-xl border-2 shadow-[3px_3px_0px_#020617] flex items-center gap-2 whitespace-nowrap text-xs font-extrabold tracking-wide ${activeEventStyle}`}
          >
            {matchState.activeEvent === 'meteor' ? (
              <Flame className="w-4 h-4 shrink-0" />
            ) : matchState.activeEvent === 'ink-boss' ? (
              <Skull className="w-4 h-4 shrink-0 text-fuchsia-200" />
            ) : matchState.activeEvent === 'crate-drop' ? (
              <Package className="w-4 h-4 shrink-0" />
            ) : matchState.activeEvent === 'hot-zone' ? (
              <Crown className="w-4 h-4 shrink-0" />
            ) : matchState.activeEvent === 'healing-break' ? (
              <HeartPulse className="w-4 h-4 shrink-0" />
            ) : matchState.activeEvent === 'super-rush' ? (
              <Zap className="w-4 h-4 shrink-0 fill-current" />
            ) : (
              <Zap className="w-4 h-4 shrink-0" />
            )}
            <span>WYDARZENIE: {matchState.activeEventLabel}</span>
            <span className="font-mono-nums px-1.5 py-0.5 rounded bg-slate-950/35 text-[11px]">
              {Math.ceil(matchState.activeEventMs / 1000)}s
            </span>
          </div>
        )}

        {/* Active Hot Zone (Gorąca Strefa) Capture Progress Card */}
        {hotZone && (() => {
          const hzPct = Math.max(0, Math.min(100, Math.round(hotZone.progress)));
          const hzTone = hotZone.contested
            ? {
                box: 'border-orange-300 text-orange-200',
                bar: 'bg-orange-400',
                label: 'SPORNA!',
              }
            : hotZone.capturingTeamId === yourTeamId
              ? {
                  box: 'border-emerald-300 text-emerald-200',
                  bar: 'bg-emerald-400',
                  label: 'PRZEJMUJESZ!',
                }
              : hotZone.capturingTeamId !== null
                ? {
                    box: 'border-rose-300 text-rose-200',
                    bar: 'bg-rose-500',
                    label: 'WRÓG PRZEJMUJE!',
                  }
                : {
                    box: 'border-amber-300 text-amber-200',
                    bar: 'bg-amber-400',
                    label: 'GORĄCA STREFA',
                  };
          return (
            <div
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 w-56 px-3 py-1.5 rounded-xl bg-slate-900/95 border-2 shadow-[3px_3px_0px_#020617] ${
                hasActiveEvent ? 'top-20' : 'top-10'
              } ${hzTone.box}`}
            >
              <div className="flex items-center justify-between text-[10px] font-black tracking-wide leading-none">
                <span className="inline-flex items-center gap-1">
                  <Crown className="w-3 h-3 shrink-0" />
                  <span>{hzTone.label}</span>
                </span>
                <span className="font-mono-nums">
                  {hzPct}% · {Math.ceil(hotZone.remainingMs / 1000)}s
                </span>
              </div>
              <div className="mt-1.5 w-full h-2 rounded-full bg-slate-800 border border-slate-700 overflow-hidden">
                <div className={`h-full ${hzTone.bar}`} style={{ width: `${hzPct}%` }} />
              </div>
            </div>
          );
        })()}

        {/* Active Król Kleks Mini-Boss HP Bar */}
        {inkBoss && (() => {
          const bossPct = Math.max(0, Math.min(100, (inkBoss.hp / Math.max(1, inkBoss.maxHp)) * 100));
          const bossTopClass =
            hasActiveEvent && hotZone
              ? 'top-33'
              : hasActiveEvent || hotZone
                ? 'top-20'
                : 'top-10';
          return (
            <div
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 w-64 px-3 py-1.5 rounded-xl bg-purple-950/95 border-2 border-fuchsia-300 text-fuchsia-100 shadow-[3px_3px_0px_#020617] ${bossTopClass}`}
            >
              <div className="flex items-center justify-between text-[10px] font-black tracking-wide leading-none">
                <span className="inline-flex items-center gap-1 text-yellow-200">
                  <Crown className="w-3.5 h-3.5 shrink-0 text-amber-300 fill-amber-300/40" />
                  <span>KRÓL KLEKS</span>
                </span>
                <span className="font-mono-nums text-fuchsia-200">
                  {Math.ceil(inkBoss.hp)}/{inkBoss.maxHp} · {Math.ceil(inkBoss.remainingMs / 1000)}s
                </span>
              </div>
              <div className="mt-1.5 w-full h-2.5 rounded-full bg-slate-900 border border-purple-700 overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all duration-100"
                  style={{ width: `${bossPct}%` }}
                />
              </div>
            </div>
          );
        })()}

        {/* Live Kill Feed (Top-Left — Handcrafted Inked Paper Strips) */}
        {settings.showKillFeed && matchState.killFeed && matchState.killFeed.length > 0 && (
          <div className="pointer-events-none absolute top-11 sm:top-2.5 left-2.5 z-15 flex flex-col gap-1.5 max-w-[310px]">
            {matchState.killFeed.slice(-5).map((entry) => {
              const killerIsYou = entry.killerSlot === yourSlot;
              const killerIsAlly = !killerIsYou && entry.killerTeamId !== null && entry.killerTeamId === yourTeamId;
              const victimIsYou = entry.victimSlot === yourSlot;
              const victimIsAlly = !victimIsYou && entry.victimTeamId === yourTeamId;
              const cardStyle = killerIsYou
                ? 'bg-[#ecfdf5] border-slate-900 text-slate-900 shadow-[2px_2px_0px_#059669]'
                : victimIsYou
                  ? 'bg-[#fff1f2] border-slate-900 text-slate-900 shadow-[2px_2px_0px_#e11d48]'
                  : entry.isStorm
                    ? 'bg-[#f5f3ff] border-slate-900 text-slate-900 shadow-[2px_2px_0px_#7c3aed]'
                    : 'bg-[#fffef8] border-slate-900 text-slate-900 shadow-[2px_2px_0px_#0f172a]';

              return (
                <div
                  key={entry.id}
                  className={`anim-kill-feed-in px-2.5 py-1 rounded-md border-2 text-[11px] font-bold flex items-center gap-1.5 ${cardStyle}`}
                >
                  {entry.isStorm || !entry.killerName ? (
                    <>
                      <CloudLightning className="w-3.5 h-3.5 text-violet-700 shrink-0" />
                      <span
                        className={`truncate max-w-[96px] font-black ${
                          victimIsYou ? 'text-rose-700' : victimIsAlly ? 'text-sky-700' : 'text-slate-950'
                        }`}
                      >
                        {entry.victimName}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-600 shrink-0">padł w burzy</span>
                    </>
                  ) : (
                    <>
                      <Skull className="w-3 h-3 text-rose-600 shrink-0" />
                      <span
                        className={`truncate max-w-[82px] font-black ${
                          victimIsYou ? 'text-rose-700' : victimIsAlly ? 'text-sky-700' : 'text-slate-950'
                        }`}
                      >
                        {entry.victimName}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500 shrink-0">przez</span>
                      {entry.isBounty && (
                        <Crown className="w-3 h-3 text-amber-600 fill-amber-400 shrink-0" />
                      )}
                      <span
                        className={`truncate max-w-[86px] font-black ${
                          killerIsYou ? 'text-emerald-700' : killerIsAlly ? 'text-sky-700' : 'text-amber-800'
                        }`}
                      >
                        {entry.killerName}
                      </span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Prominent Personal Elimination / Streak / Bounty / Death Banner */}
        {personalBanner && !isFinished && (
          <div
            key={personalBanner.id}
            className={`pointer-events-none absolute left-1/2 z-25 ${
              topObjectiveCount >= 2 || (hasActiveEvent && topObjectiveCount >= 1)
                ? 'top-40'
                : hasActiveEvent || topObjectiveCount >= 1
                  ? 'top-29'
                  : 'top-17'
            } ${
              personalBanner.kind === 'streak' ||
              personalBanner.kind === 'bounty' ||
              personalBanner.kind === 'hyper'
                ? 'anim-streak-pop'
                : 'anim-kill-banner'
            }`}
          >
            <div
              className={`rounded-lg border-2 border-slate-950 shadow-[4px_4px_0px_#09090b] flex items-center gap-2.5 whitespace-nowrap ${
                personalBanner.kind === 'other-kill'
                  ? 'px-3.5 py-1.5 bg-[#fffef8] text-slate-950'
                  : personalBanner.kind === 'bounty'
                    ? 'px-5 py-2.5 bg-amber-300 text-slate-950'
                    : personalBanner.kind === 'hyper'
                      ? 'px-5 py-2.5 bg-fuchsia-700 text-white'
                      : personalBanner.kind === 'streak'
                        ? 'px-5 py-2.5 bg-orange-600 text-white'
                        : personalBanner.kind === 'kill'
                          ? 'px-5 py-2.5 bg-emerald-600 text-white'
                          : 'px-5 py-2.5 bg-rose-700 text-white'
              }`}
            >
              <div
                className={`rounded-md border border-slate-950/30 flex items-center justify-center shrink-0 ${
                  personalBanner.kind === 'other-kill'
                    ? 'w-6 h-6 bg-rose-100 text-rose-700'
                    : personalBanner.kind === 'bounty'
                      ? 'w-8 h-8 bg-slate-950/15'
                      : 'w-8 h-8 bg-slate-950/25'
                }`}
              >
                {personalBanner.kind === 'bounty' ? (
                  <Crown className="w-4 h-4 text-slate-950 fill-yellow-100" />
                ) : personalBanner.kind === 'hyper' ? (
                  <Zap className="w-4 h-4 text-yellow-200 fill-current" />
                ) : personalBanner.kind === 'streak' ? (
                  <Flame className="w-4 h-4 text-yellow-200 fill-current" />
                ) : personalBanner.kind === 'kill' ? (
                  <Swords className="w-4 h-4 text-amber-200" />
                ) : (
                  <Skull className={personalBanner.kind === 'other-kill' ? 'w-3.5 h-3.5 text-rose-700' : 'w-4 h-4 text-rose-100'} />
                )}
              </div>
              <div className="leading-tight">
                <div
                  className={`font-display font-black tracking-tight ${
                    personalBanner.kind === 'other-kill' ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
                  }`}
                >
                  {personalBanner.title}
                </div>
                <div className={`font-semibold ${personalBanner.kind === 'other-kill' ? 'text-[10px] text-slate-600' : 'text-[11px] opacity-90'}`}>
                  {personalBanner.subtitle}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Portal Charge, Hiper-Tusz, Bush Stealth, Speed Boost & 3s Auto-Heal Indicators */}
        <div
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 flex items-center gap-2 ${
            hasActiveEvent && topObjectiveCount >= 1
              ? 'top-33'
              : topObjectiveCount >= 1
                ? 'top-23'
                : hasActiveEvent
                  ? 'top-20'
                  : 'top-10'
          }`}
        >
          {isHyper && you.hp > 0 && (
            <div className="px-2.5 py-0.5 rounded-md bg-amber-300 border-2 border-slate-950 text-slate-950 text-[10px] font-black inline-flex items-center gap-1 shadow-[2px_2px_0px_#09090b]">
              <Zap className="w-3 h-3 fill-current" />
              <span className="font-mono-nums">Hiper-Tusz {((you.hyperMs || 0) / 1000).toFixed(1)}s</span>
            </div>
          )}
          {you.hp > 0 && (you.portalChargeMs || 0) > 0 && (
            <div className="px-2.5 py-0.5 rounded bg-slate-900/95 border border-cyan-300 text-cyan-200 text-[10px] font-black inline-flex items-center gap-1.5 shadow-sm">
              <span className="font-mono-nums">
                PORTAL {Math.min(100, Math.round(((you.portalChargeMs || 0) / 750) * 100))}%
              </span>
              <span className="w-12 h-1.5 rounded-full bg-slate-700 overflow-hidden inline-block">
                <span
                  className="block h-full bg-cyan-300"
                  style={{ width: `${Math.min(100, ((you.portalChargeMs || 0) / 750) * 100)}%` }}
                />
              </span>
            </div>
          )}
          {you.speedBoostMs > 0 && you.hp > 0 && (
            <div className="px-2.5 py-0.5 rounded bg-cyan-400 border border-slate-950 text-slate-950 text-[10px] font-black inline-flex items-center gap-1">
              <Wind className="w-3 h-3" />
              <span>TURBO {(you.speedBoostMs / 1000).toFixed(1)}s</span>
            </div>
          )}
          {you.inBush && you.hp > 0 && (
            <div className="px-2.5 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-bold">
              UKRYTY W KRZAKU
            </div>
          )}
          {you.hp > 0 && you.hp < you.maxHp && (
            you.outOfCombatMs >= 3000 ? (
              <div className="px-2.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold inline-flex items-center gap-1">
                <HeartPulse className="w-3 h-3" />
                <span>SAMOLECZENIE +HP</span>
              </div>
            ) : (
              <div className="px-2.5 py-0.5 rounded bg-slate-900/80 border border-slate-600 text-emerald-300 text-[10px] font-mono-nums font-semibold">
                Leczenie za {((3000 - you.outOfCombatMs) / 1000).toFixed(1)}s
              </div>
            )
          )}
        </div>

        {/* Darkened KO Spectator Overlay with immediate Wróć do lobby button */}
        {!isFinished && you.hp <= 0 && (
          <div className="absolute inset-0 z-20 bg-slate-950/60 transition-opacity duration-500 flex flex-col items-center justify-center gap-3 p-4">
            <div className="px-5 py-3 rounded-2xl bg-slate-900/95 border-2 border-slate-600 text-center shadow-xl">
              <div className="text-white text-sm font-extrabold tracking-wide">
                Zostałeś wyeliminowany!
              </div>
              <div className="text-slate-300 text-xs mt-0.5">
                Trwa końcówka bitwy na arenie — możesz poczekać albo od razu wrócić.
              </div>
              <button
                type="button"
                onClick={handleExitWithReward}
                onPointerDown={(e) => e.stopPropagation()}
                className="mt-3 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-slate-950 font-extrabold text-sm inline-flex items-center gap-2 cursor-pointer shadow-md"
              >
                <LogOut className="w-4 h-4" />
                <span>Wróć do lobby</span>
              </button>
            </div>
          </div>
        )}

        {/* Enriched Brawl Radar Minimap */}
        {settings.showMinimap && (
          <div className="pointer-events-none absolute top-2 right-2 w-40 h-28 rounded-lg bg-slate-900/90 border-2 border-slate-600 overflow-hidden hidden sm:block shadow-lg">
            {/* Arena Terrain: Bushes, Platforms, Walls & Bounce Pads */}
            {mapBoxes
              .filter((b) => b.kind === 'bush' || b.kind === 'platform' || b.kind === 'wall' || b.kind === 'bounce')
              .map((b) => {
                const left = ((b.x + ARENA_HALF_W) / (ARENA_HALF_W * 2)) * 100;
                const top = ((b.z + ARENA_HALF_D) / (ARENA_HALF_D * 2)) * 100;
                const wPct = Math.max(2.5, (b.w / (ARENA_HALF_W * 2)) * 100);
                const hPct = Math.max(2.5, (b.d / (ARENA_HALF_D * 2)) * 100);
                const kindClass =
                  b.kind === 'wall'
                    ? 'bg-slate-400/85 border border-slate-200/40 rounded-[1px]'
                    : b.kind === 'platform'
                      ? 'bg-amber-300/60 border border-amber-200/50 rounded-[1px]'
                      : b.kind === 'bush'
                        ? 'bg-emerald-500/45 rounded-xs'
                        : 'bg-pink-400/85 rounded-full border border-pink-100/70';
                return (
                  <div
                    key={b.id}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 ${kindClass}`}
                    style={{ left: `${left}%`, top: `${top}%`, width: `${wPct}%`, height: `${hPct}%` }}
                  />
                );
              })}

            {/* Speed-Boost Pads */}
            {mapBoxes
              .filter((b) => b.kind === 'speed')
              .map((b) => {
                const left = ((b.x + ARENA_HALF_W) / (ARENA_HALF_W * 2)) * 100;
                const top = ((b.z + ARENA_HALF_D) / (ARENA_HALF_D * 2)) * 100;
                const wPct = Math.max(3, (b.w / (ARENA_HALF_W * 2)) * 100);
                const hPct = Math.max(3, (b.d / (ARENA_HALF_D * 2)) * 100);
                return (
                  <div
                    key={b.id}
                    className="absolute -translate-x-1/2 -translate-y-1/2 bg-cyan-400/75 rounded-xs"
                    style={{ left: `${left}%`, top: `${top}%`, width: `${wPct}%`, height: `${hPct}%` }}
                  />
                );
              })}

            {/* Paired Hole-Punch Teleporter Portals */}
            {mapBoxes
              .filter((b) => b.kind === 'portal')
              .map((b) => {
                const left = ((b.x + ARENA_HALF_W) / (ARENA_HALF_W * 2)) * 100;
                const top = ((b.z + ARENA_HALF_D) / (ARENA_HALF_D * 2)) * 100;
                return (
                  <div
                    key={b.id}
                    className={`absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${
                      b.pairId === 'B'
                        ? 'border-fuchsia-400 bg-fuchsia-500/35 shadow-[0_0_5px_#e879f9]'
                        : 'border-cyan-300 bg-cyan-400/35 shadow-[0_0_5px_#22d3ee]'
                    }`}
                    style={{ left: `${left}%`, top: `${top}%` }}
                  />
                );
              })}

            {/* Hot Zone Capture Circle */}
            {hotZone && (
              <div
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${
                  hotZone.contested
                    ? 'border-orange-300 bg-orange-400/30'
                    : hotZone.capturingTeamId === yourTeamId
                      ? 'border-emerald-300 bg-emerald-400/30'
                      : hotZone.capturingTeamId !== null
                        ? 'border-rose-300 bg-rose-500/30'
                        : 'border-yellow-300 bg-amber-400/30'
                }`}
                style={{
                  left: `${((hotZone.x + ARENA_HALF_W) / (ARENA_HALF_W * 2)) * 100}%`,
                  top: `${((hotZone.z + ARENA_HALF_D) / (ARENA_HALF_D * 2)) * 100}%`,
                  width: `${(hotZone.radius / ARENA_HALF_W) * 100}%`,
                  height: `${(hotZone.radius / ARENA_HALF_D) * 100}%`,
                }}
              />
            )}

            {/* Closing Ink Storm Ring */}
            {matchState.stormRadius < 86 && (
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-fuchsia-400/95 shadow-[0_0_6px_rgba(217,70,239,0.75)]"
                style={{
                  width: `${(matchState.stormRadius / ARENA_HALF_W) * 100}%`,
                  height: `${(matchState.stormRadius / ARENA_HALF_D) * 100}%`,
                  boxShadow: '0 0 0 200px rgba(109, 40, 217, 0.34), inset 0 0 6px rgba(232, 121, 249, 0.55)',
                }}
              />
            )}

            {/* Destructible Power Cube Crates */}
            {(matchState.crates || []).map((cr) => {
              const left = ((cr.x + ARENA_HALF_W) / (ARENA_HALF_W * 2)) * 100;
              const top = ((cr.z + ARENA_HALF_D) / (ARENA_HALF_D * 2)) * 100;
              const crateClass =
                cr.kind === 'golden'
                  ? 'w-2 h-2 rotate-45 bg-yellow-300 border border-amber-950 shadow-[0_0_4px_#fde047]'
                  : cr.kind === 'mystery'
                    ? 'w-2 h-2 bg-cyan-300 border border-violet-950 shadow-[0_0_5px_#22d3ee] rounded-xs'
                    : cr.kind === 'ink-bomb'
                      ? 'w-2 h-2 bg-fuchsia-400 border border-purple-950 rounded-xs'
                      : 'w-1.5 h-1.5 bg-amber-500 border border-amber-950 rounded-xs';
              return (
                <div
                  key={cr.id}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 ${crateClass}`}
                  style={{ left: `${left}%`, top: `${top}%` }}
                />
              );
            })}

            {/* Król Kleks Mini-Boss Marker */}
            {inkBoss && (
              <div
                className="absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-700 border-2 border-yellow-300 ring-2 ring-fuchsia-400/80 shadow-[0_0_8px_#e879f9] z-20 animate-pulse"
                style={{
                  left: `${((inkBoss.x + ARENA_HALF_W) / (ARENA_HALF_W * 2)) * 100}%`,
                  top: `${((inkBoss.z + ARENA_HALF_D) / (ARENA_HALF_D * 2)) * 100}%`,
                }}
              />
            )}

            {/* Meteor & Boss-Slam Hazards */}
            {(matchState.hazards || []).map((hz) => {
              const left = ((hz.x + ARENA_HALF_W) / (ARENA_HALF_W * 2)) * 100;
              const top = ((hz.z + ARENA_HALF_D) / (ARENA_HALF_D * 2)) * 100;
              return (
                <div
                  key={hz.id}
                  className={`absolute w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full border ${
                    hz.kind === 'boss-slam'
                      ? 'border-fuchsia-300 bg-purple-600/50'
                      : 'border-rose-400 bg-rose-500/35'
                  }`}
                  style={{ left: `${left}%`, top: `${top}%` }}
                />
              );
            })}

            {/* Pickups (Power Cubes prominently displayed as large luminous diamonds) */}
            {matchState.pickups.map((pk) => {
              const left = ((pk.x + ARENA_HALF_W) / (ARENA_HALF_W * 2)) * 100;
              const top = ((pk.z + ARENA_HALF_D) / (ARENA_HALF_D * 2)) * 100;
              if (pk.kind === 'cube') {
                return (
                  <div
                    key={pk.id}
                    className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-emerald-300 border border-white shadow-[0_0_5px_#34d399]"
                    style={{ left: `${left}%`, top: `${top}%` }}
                  />
                );
              }
              return (
                <div
                  key={pk.id}
                  className={`absolute w-1.5 h-1.5 -translate-x-1/2 -translate-y-1/2 rounded-xs ${
                    pk.kind === 'speed'
                      ? 'bg-cyan-300'
                      : pk.kind === 'shield'
                        ? 'bg-sky-300'
                        : pk.kind === 'heal'
                          ? 'bg-amber-400'
                          : 'bg-violet-400'
                  }`}
                  style={{ left: `${left}%`, top: `${top}%` }}
                />
              );
            })}

            {/* Fighters */}
            {matchState.fighters.map((f) => {
              if (f.hp <= 0) return null;
              const isYou = f.slot === yourSlot;
              const isAlly = !isYou && f.teamId === yourTeamId;
              const isBounty = matchState.bountySlot === f.slot;
              if (!isYou && !isAlly && f.inBush && Math.hypot(f.x - you.x, f.z - you.z) > 5.2) return null;
              const left = ((f.x + ARENA_HALF_W) / (ARENA_HALF_W * 2)) * 100;
              const top = ((f.z + ARENA_HALF_D) / (ARENA_HALF_D * 2)) * 100;
              return (
                <div
                  key={f.slot}
                  className={`absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white ${
                    isBounty
                      ? isYou
                        ? 'bg-emerald-400 ring-2 ring-yellow-300 scale-125 z-10'
                        : isAlly
                          ? 'bg-sky-400 ring-2 ring-yellow-300 scale-125 z-10'
                          : 'bg-amber-400 ring-2 ring-yellow-200 scale-125 z-10'
                      : isYou
                        ? 'bg-emerald-400 scale-110'
                        : isAlly
                          ? 'bg-sky-400'
                          : 'bg-red-500'
                  }`}
                  style={{ left: `${left}%`, top: `${top}%` }}
                />
              );
            })}
          </div>
        )}

        {/* Ściągi Mocy — Non-blocking In-Match Perk Draft */}
        {pendingPerks && (
          <div
            className={`absolute left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex flex-col items-center gap-1.5 max-w-[96%] ${
              touchControls ? 'bottom-36 sm:bottom-3' : 'bottom-3'
            }`}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
          >
            <div className="px-3 py-0.5 rounded-md bg-slate-950/95 border border-amber-300 text-amber-200 text-[11px] font-bold shadow-md flex items-center gap-1.5">
              <span>Ściąga mocy · wybierz ulepszenie (Z / X / C)</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {pendingPerks.map((perkId, idx) => {
                const spec = MATCH_PERK_CONFIG[perkId];
                if (!spec) return null;
                const keycap = idx === 0 ? 'Z' : idx === 1 ? 'X' : 'C';
                return (
                  <button
                    key={perkId}
                    type="button"
                    onClick={() => pickPerk(idx)}
                    className={`w-28 sm:w-44 px-2 sm:px-2.5 py-2 rounded-xl border-2 text-left shadow-[3px_3px_0px_#020617] hover:-translate-y-0.5 active:translate-y-0 transition-transform cursor-pointer ${spec.accentClass}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-base sm:text-lg leading-none">{spec.emoji}</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-950/75 border border-white/30 text-[9px] font-mono-nums font-black text-white leading-none">
                        {keycap}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] sm:text-xs font-extrabold leading-tight truncate">
                      {spec.name}
                    </div>
                    <div className="mt-0.5 text-[9px] sm:text-[10px] leading-snug opacity-90 line-clamp-2">
                      {spec.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Mobile Virtual Analog Joystick + Ergonomic Thumb Buttons */}
        {touchControls && !isFinished && you.hp > 0 && (
          <>
            <div
              className="absolute bottom-4 left-4 z-25 w-28 h-28 rounded-full bg-slate-900/75 border-2 border-white/50 touch-none flex items-center justify-center shadow-xl"
              onPointerDown={handleJoystickDown}
              onPointerMove={handleJoystickMove}
              onPointerUp={handleJoystickUp}
              onPointerCancel={handleJoystickUp}
            >
              <div className="w-20 h-20 rounded-full border border-dashed border-white/25 pointer-events-none" />
              <div
                className="absolute w-11 h-11 rounded-full bg-white/90 border-2 border-slate-900 shadow-md pointer-events-none"
                style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
              />
            </div>

            <div
              className="absolute bottom-3 right-3 z-25 flex items-end gap-2.5 touch-none"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div className="flex flex-col gap-2 items-end">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onPointerDown={() => triggerEmote()}
                    className="w-11 h-11 rounded-full bg-amber-300/95 border-2 border-slate-900 text-slate-950 font-extrabold text-[10px] flex flex-col items-center justify-center shadow-lg active:scale-90 touch-none"
                    aria-label="Emotka"
                  >
                    <Smile className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={you.dashCooldownMs > 0}
                    onPointerDown={() => setActionControl('dash', true)}
                    onPointerUp={() => setActionControl('dash', false)}
                    onPointerCancel={() => setActionControl('dash', false)}
                    className="w-12 h-12 rounded-full bg-slate-800/90 border-2 border-slate-300 text-white font-bold text-[10px] disabled:opacity-45 flex flex-col items-center justify-center shadow-lg active:scale-90 touch-none"
                  >
                    <IconDash size={16} />
                    <span>{you.dashCooldownMs > 0 ? `${dashCdSec}s` : 'Unik'}</span>
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => setActionControl('jump', true)}
                    onPointerUp={() => setActionControl('jump', false)}
                    onPointerCancel={() => setActionControl('jump', false)}
                    className="w-12 h-12 rounded-full bg-emerald-600/95 border-2 border-white text-white font-bold text-[10px] flex flex-col items-center justify-center shadow-lg active:scale-90 touch-none"
                  >
                    <IconJump size={14} />
                    <span>Skok</span>
                    {getFighterMaxJumps(youDef) > 1 && <span className="text-[8px]">x{getFighterMaxJumps(youDef)}</span>}
                  </button>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={you.specialCooldownMs > 0}
                    onPointerDown={() => setActionControl('special', true)}
                    onPointerUp={() => setActionControl('special', false)}
                    onPointerCancel={() => setActionControl('special', false)}
                    className={`w-16 h-16 rounded-full border-3 font-black text-[10px] flex flex-col items-center justify-center shadow-xl active:scale-90 touch-none leading-tight ${
                      you.specialCooldownMs <= 0
                        ? 'bg-amber-400 border-yellow-100 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.65)]'
                        : 'bg-slate-900/95 border-slate-500 text-slate-300'
                    }`}
                  >
                    <IconBolt size={18} className="mb-0.5" />
                    <span>{you.specialCooldownMs > 0 ? `${specialCdLabel}s` : 'SPEC'}</span>
                    <span className="text-[8px] font-bold opacity-80">
                      {you.specialCooldownMs > 0 ? 'Ładuje' : 'MOC 2'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={you.ultCharge < 100}
                    onPointerDown={() => setActionControl('ultimate', true)}
                    onPointerUp={() => setActionControl('ultimate', false)}
                    onPointerCancel={() => setActionControl('ultimate', false)}
                    className={`w-16 h-16 rounded-full border-3 font-black text-[10px] flex flex-col items-center justify-center shadow-xl active:scale-90 touch-none leading-tight ${
                      you.ultCharge >= 100
                        ? 'bg-yellow-400 border-yellow-50 text-slate-950 ring-3 ring-amber-300/80 shadow-[0_0_16px_rgba(250,204,21,0.9)] animate-pulse'
                        : 'bg-indigo-950/95 border-indigo-400/70 text-indigo-200'
                    }`}
                  >
                    <IconSupernova size={19} className="mb-0.5" />
                    <span>{you.ultCharge >= 100 ? 'SUPER!' : `${ultPct}%`}</span>
                    <span className="text-[8px] font-bold opacity-85">
                      {you.ultCharge >= 100 ? 'GOTOWY' : 'SUPER'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={ammoFullCount < 1}
                    onPointerDown={() => setActionControl('basic', true)}
                    onPointerUp={() => setActionControl('basic', false)}
                    onPointerCancel={() => setActionControl('basic', false)}
                    className={`w-20 h-20 rounded-full border-3 font-black text-xs flex flex-col items-center justify-center shadow-xl active:scale-90 touch-none leading-tight ${
                      ammoFullCount >= 1
                        ? 'bg-blue-600 border-sky-100 text-white shadow-[0_0_14px_rgba(37,99,235,0.75)]'
                        : 'bg-slate-900/95 border-slate-500 text-slate-400'
                    }`}
                  >
                    <IconSword size={22} className="mb-0.5" />
                    <span>ATAK</span>
                    <span className="font-mono-nums text-[10px]">{ammoFullCount}/3</span>
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Finish Overlay with rich Victory celebration animation */}
        {isFinished && (
          <div
            className={`absolute inset-0 z-30 flex items-center justify-center p-4 overflow-hidden transition-colors duration-300 ${
              won ? 'bg-slate-950/55 backdrop-blur-[2px]' : 'bg-slate-950/75'
            }`}
          >
            {/* Full-screen sunburst + confetti rain on Victory */}
            {won && (
              <>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
                >
                  <div
                    className="w-[160vmax] h-[160vmax] anim-sunburst-spin opacity-35"
                    style={{
                      background:
                        'repeating-conic-gradient(from 0deg, rgba(250,204,21,0.75) 0deg 12deg, transparent 12deg 24deg)',
                      maskImage: 'radial-gradient(circle, black 10%, transparent 66%)',
                      WebkitMaskImage: 'radial-gradient(circle, black 10%, transparent 66%)',
                    }}
                  />
                </div>
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                  {Array.from({ length: 34 }).map((_, i) => {
                    const palette = ['#facc15', '#f97316', '#38bdf8', '#f43f5e', '#4ade80', '#c084fc', '#fde047'];
                    const left = (i * 29 + 7) % 98;
                    const delay = ((i * 0.19) % 2.4).toFixed(2);
                    const duration = (2.1 + (i % 5) * 0.35).toFixed(2);
                    const size = 7 + (i % 4) * 3;
                    const isCircle = i % 4 === 0;
                    return (
                      <span
                        key={i}
                        className="absolute -top-6 anim-confetti-fall"
                        style={{
                          left: `${left}%`,
                          width: `${size}px`,
                          height: `${isCircle ? size : size * 0.55}px`,
                          borderRadius: isCircle ? '9999px' : '2px',
                          backgroundColor: palette[i % palette.length],
                          animationDelay: `${delay}s`,
                          animationDuration: `${duration}s`,
                          animationIterationCount: 'infinite',
                          boxShadow: '0 0 6px rgba(255,255,255,0.45)',
                        }}
                      />
                    );
                  })}
                </div>
              </>
            )}

            <div
              className={`relative z-10 max-w-md w-full p-6 text-center rounded-xl border-2 text-slate-900 anim-reveal-pop ${
                won
                  ? 'bg-amber-50 border-slate-900 shadow-[5px_5px_0px_#0f172a]'
                  : 'bg-white border-slate-900 shadow-[5px_5px_0px_#0f172a]'
              }`}
            >
              {won && (
                <div className="flex flex-col items-center -mt-12 mb-1">
                  <div className="relative anim-victory-crown bg-amber-300 border-2 border-slate-900 rounded-xl p-2.5 shadow-[3px_3px_0px_#0f172a]">
                    <IconCrown size={38} />
                  </div>
                </div>
              )}

              <div className={`text-xs font-bold ${won ? 'text-amber-800' : 'text-blue-700'}`}>
                {mode === 'online'
                  ? `Bitwa Online · ${modeLabel}`
                  : `Bitwa ${modeLabel} (${totalFighters} os.)`}
              </div>
              <h2
                className={`text-3xl sm:text-4xl font-black mt-1 tracking-tight ${
                  won
                    ? 'bg-gradient-to-r from-amber-600 via-orange-500 to-amber-600 bg-clip-text text-transparent'
                    : 'text-slate-900'
                }`}
              >
                {won
                  ? matchState.teamMode === 'solo'
                    ? 'Zwycięstwo!'
                    : 'Zwycięstwo Drużyny!'
                  : `Miejsce #${you.placement || matchState.aliveCount + 1}`}
              </h2>
              <p className="text-sm text-slate-600 mt-1 font-medium">
                {onlineEndReason || matchState.lastEventText}
              </p>

              {/* Celebratory champion sprite on victory */}
              {won && (
                <div className="mt-3 mb-1 flex items-center justify-center">
                  <div className="relative flex items-center justify-center rounded-2xl border-2 border-amber-400/70 bg-gradient-to-br from-amber-100/70 via-white to-orange-100/70 px-6 py-2 shadow-inner">
                    <FighterSprite
                      fighterId={you.fighterId}
                      skinId={you.skinId}
                      size={92}
                      motion="run"
                      isAttacking
                      attackLoop
                      showStageVfx
                    />
                  </div>
                </div>
              )}

              {promotedRankTitle && (
                <div className="mt-2.5 px-3 py-1.5 rounded-xl bg-amber-100 border-2 border-amber-500 text-xs font-extrabold text-amber-950 inline-flex items-center gap-1.5 anim-reveal-pop">
                  <Crown className="w-4 h-4 text-amber-600" />
                  <span>Awans! Nowa ranga: {promotedRankTitle}</span>
                </div>
              )}

              <div className="my-4 py-3 px-3 rounded-xl bg-white/90 border-2 border-slate-200 grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs anim-reveal-pop" style={{ animationDelay: '0.12s' }}>
                <div>
                  <div className="text-slate-500 font-semibold">Obrażenia</div>
                  <div className="font-mono-nums font-black text-base">{you.damageDealt}</div>
                </div>
                <div>
                  <div className="text-slate-500 font-semibold">KO</div>
                  <div className="font-mono-nums font-black text-base">{you.kills}</div>
                </div>
                <div>
                  <div className="text-slate-500 font-semibold">Kostki</div>
                  <div className="font-mono-nums font-black text-base text-emerald-700 inline-flex items-center justify-center gap-0.5">
                    <Zap className="w-3.5 h-3.5 fill-current" />
                    <span>{you.powerCubes}</span>
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 font-semibold">Monety</div>
                  <div className="font-mono-nums font-black text-base text-amber-700 inline-flex items-center justify-center gap-1 flex-wrap">
                    <SpinningCoinIcon size={14} />
                    <span>+{displayReward ?? 0}</span>
                    {hasBots && diffSpec.coinMultiplier !== 1 && (
                      <span
                        className={`px-1 py-0.5 rounded border text-[9px] font-black leading-none ${DIFF_BADGE_CLASS[diffSpec.id]}`}
                      >
                        ×{diffSpec.coinMultiplier.toFixed(1)}
                      </span>
                    )}
                    {doubleCoinApplied && (
                      <span className="px-1 py-0.5 rounded bg-violet-600 text-white text-[9px] font-black leading-none">
                        x2
                      </span>
                    )}
                  </div>
                  {(you.bonusCoins || 0) > 0 && (
                    <div className="text-[10px] font-mono-nums font-bold text-amber-600 mt-0.5">
                      +{you.bonusCoins} bonus
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-slate-500 font-semibold">Koronki</div>
                  <div
                    className={`font-mono-nums font-black text-base inline-flex items-center justify-center gap-1 ${
                      crownDeltaVal > 0
                        ? 'text-amber-600'
                        : crownDeltaVal < 0
                          ? 'text-rose-600'
                          : 'text-slate-500'
                    }`}
                  >
                    <Crown className="w-3.5 h-3.5" />
                    <span>
                      {crownDeltaVal > 0 ? `+${crownDeltaVal}` : crownDeltaVal}
                    </span>
                  </div>
                  {crownDeltaVal < 0 && (
                    <div className="text-[10px] font-bold text-rose-600 mt-0.5">
                      Strata
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 justify-center anim-reveal-pop" style={{ animationDelay: '0.22s' }}>
                {mode === 'bot' && (
                  <button
                    type="button"
                    onClick={handleRestartBot}
                    className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 border-2 border-slate-900 text-white text-sm font-black rounded-xl inline-flex items-center gap-1.5 cursor-pointer shadow-[2px_2px_0px_#0f172a]"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Zagraj ponownie</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onGoToChests}
                  className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-black rounded-xl border-2 border-slate-900 cursor-pointer shadow-[2px_2px_0px_#0f172a]"
                >
                  Śniadaniówka Antek
                </button>
                <button
                  type="button"
                  onClick={onExitArena}
                  className="px-4 py-2.5 bg-white border-2 border-slate-300 hover:border-slate-900 text-slate-800 text-sm font-bold rounded-xl hover:bg-slate-100 cursor-pointer"
                >
                  Wróć do lobby
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM ZERO-SCROLL BRAWL ACTION & 1/2/3 + LPM/PPM CONTROLS BAR */}
      <footer className="shrink-0 bg-slate-950 border-t-2 border-slate-700 px-2.5 sm:px-3.5 py-2 flex items-center justify-between gap-2.5 text-white">
        <div className="hidden lg:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onPointerDown={() => setActionControl('jump', true)}
            onPointerUp={() => setActionControl('jump', false)}
            onPointerLeave={() => setActionControl('jump', false)}
            onPointerCancel={() => setActionControl('jump', false)}
            className="px-2.5 py-2 rounded-xl bg-slate-800 border-2 border-slate-600 text-[11px] font-extrabold hover:bg-slate-700 hover:border-emerald-400 active:bg-emerald-600 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <kbd className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-500 font-mono-nums text-[10px] text-emerald-300">
              Spacja
            </kbd>
            <IconJump size={15} className="shrink-0" />
            <span>{getFighterMaxJumps(youDef) > 1 ? `Skok ×${getFighterMaxJumps(youDef)}` : 'Skok'}</span>
          </button>
          <button
            type="button"
            disabled={you.dashCooldownMs > 0}
            onPointerDown={() => setActionControl('dash', true)}
            onPointerUp={() => setActionControl('dash', false)}
            onPointerLeave={() => setActionControl('dash', false)}
            onPointerCancel={() => setActionControl('dash', false)}
            className="px-2.5 py-2 rounded-xl bg-slate-800 border-2 border-slate-600 text-[11px] font-extrabold hover:bg-slate-700 hover:border-sky-400 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <kbd className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-500 font-mono-nums text-[10px] text-sky-300">
              Shift
            </kbd>
            <IconDash size={15} className="shrink-0" />
            <span className="font-mono-nums">{you.dashCooldownMs > 0 ? `${dashCdLabel}s` : 'Unik'}</span>
          </button>
          <button
            type="button"
            onClick={triggerEmote}
            className="px-2.5 py-2 rounded-xl bg-amber-400/15 border-2 border-amber-400/60 text-amber-200 text-[11px] font-extrabold hover:bg-amber-400/25 inline-flex items-center gap-1.5 cursor-pointer"
            title="Wyślij emotkę (klawisz 4)"
          >
            <kbd className="px-1.5 py-0.5 rounded bg-slate-950 border border-amber-400/70 font-mono-nums text-[10px] text-amber-300">
              4
            </kbd>
            <Smile className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="hidden md:flex flex-col items-center gap-1 min-w-[148px] max-w-[190px] flex-1">
          <div className="w-full flex items-center justify-between text-[10px] font-mono-nums leading-none">
            <span className="font-bold text-slate-300">WASD · Ruch</span>
            <span className="font-extrabold text-amber-300">AMMO {ammoFullCount}/3</span>
          </div>
          <div className="flex items-center gap-1 w-full">
            {[0, 1, 2].map((idx) => {
              const fill = Math.max(0, Math.min(1, you.ammo - idx));
              return (
                <div key={idx} className="flex-1 h-2 bg-slate-800 border border-slate-600 rounded-sm overflow-hidden">
                  <div
                    className={`h-full ${fill >= 1 ? 'bg-amber-400' : 'bg-amber-200/45'}`}
                    style={{ width: `${fill * 100}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="w-full h-2 bg-slate-800 border border-slate-600 rounded-full overflow-hidden" title="Pasek Furii — przy 100% automatycznie uruchamia Hiper-Tusz!">
            <div
              className={`h-full transition-all duration-100 ${
                isHyper
                  ? 'bg-amber-300'
                  : 'bg-amber-500'
              }`}
              style={{ width: `${furyPct}%` }}
            />
          </div>
          <div className="w-full flex items-center justify-between text-[10px] font-mono-nums leading-none">
            <span className={isHyper ? 'font-black text-fuchsia-300' : 'font-bold text-fuchsia-300/90'}>
              {isHyper ? `HIPER ${((you.hyperMs || 0) / 1000).toFixed(1)}s` : `FURIA ${Math.round(furyPct)}%`}
            </span>
            <span className="font-bold text-slate-400 hidden xl:inline">Spacja · Shift</span>
          </div>
        </div>

        <div className="flex items-stretch gap-2 sm:gap-2.5 w-full md:w-auto justify-center md:justify-end">
          {/* 1: BASIC ATTACK */}
          <button
            type="button"
            onClick={() => selectAttackSlot('basic')}
            onPointerDown={() => setActionControl('basic', true)}
            onPointerUp={() => setActionControl('basic', false)}
            onPointerLeave={() => setActionControl('basic', false)}
            onPointerCancel={() => setActionControl('basic', false)}
            title="Atak podstawowy: kliknij 1 + LPM (Lewy Przycisk Myszy) albo klawisz J"
            className={`relative overflow-hidden flex-1 md:flex-none md:min-w-[154px] lg:min-w-[168px] px-2.5 sm:px-3 pt-1.5 pb-2.5 rounded-xl border-2 text-left cursor-pointer active:scale-95 transition-all ${
              selectedSlot === 'basic'
                ? 'bg-blue-600 border-sky-100 ring-2 ring-sky-300/90 text-white -translate-y-0.5 shadow-[0_0_14px_rgba(56,189,248,0.55)]'
                : ammoFullCount >= 1
                  ? 'bg-blue-700 border-blue-400 text-white hover:bg-blue-600'
                  : 'bg-slate-800 border-slate-600 text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-slate-950 border border-sky-300 text-sky-200 font-mono-nums text-[10px] leading-none">
                  1
                </kbd>
                <IconSword size={15} className="shrink-0" />
                <span>Atak</span>
              </span>
              <span className="font-mono-nums text-[11px] font-black">
                {ammoFullCount}/3
              </span>
            </div>
            <div className="text-xs sm:text-[13px] font-black truncate mt-0.5 leading-tight">
              {youDef.powers.basic.name}
            </div>
            <div className="mt-1 flex items-center gap-1 text-[10px] font-mono-nums font-extrabold leading-none">
              <kbd className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-sky-200/80 text-white">
                LPM
              </kbd>
              <span className="opacity-85">lub</span>
              <kbd className="px-1 py-0.5 rounded bg-slate-950/80 border border-sky-200/60 text-sky-200">
                J
              </kbd>
              {selectedSlot === 'basic' && (
                <span className="ml-auto hidden sm:inline text-[9px] font-black text-sky-100 uppercase">
                  Aktywny
                </span>
              )}
            </div>
            <div className="absolute bottom-0 inset-x-0 h-1.5 bg-slate-950/70 flex gap-0.5 p-[1px]">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="flex-1 bg-slate-800 overflow-hidden rounded-[1px]">
                  <div
                    className={`h-full ${you.ammo - idx >= 1 ? 'bg-sky-200' : 'bg-sky-400/50'}`}
                    style={{ width: `${Math.max(0, Math.min(1, you.ammo - idx)) * 100}%` }}
                  />
                </div>
              ))}
            </div>
          </button>

          {/* 2: SPECIAL ATTACK */}
          <button
            type="button"
            onClick={() => selectAttackSlot('special')}
            onPointerDown={() => {
              if (you.specialCooldownMs <= 0) setActionControl('special', true);
            }}
            onPointerUp={() => setActionControl('special', false)}
            onPointerLeave={() => setActionControl('special', false)}
            onPointerCancel={() => setActionControl('special', false)}
            title="Atak specjalny: PPM (Prawy Przycisk Myszy), klawisz K, albo 2 + LPM"
            className={`relative overflow-hidden flex-1 md:flex-none md:min-w-[154px] lg:min-w-[168px] px-2.5 sm:px-3 pt-1.5 pb-2.5 rounded-xl border-2 text-left cursor-pointer active:scale-95 transition-all ${
              selectedSlot === 'special'
                ? you.specialCooldownMs <= 0
                  ? 'bg-amber-400 border-yellow-50 ring-2 ring-amber-200 text-slate-950 -translate-y-0.5 shadow-[0_0_14px_rgba(251,191,36,0.65)]'
                  : 'bg-slate-800 border-amber-300 ring-2 ring-amber-300/60 text-amber-100 -translate-y-0.5'
                : you.specialCooldownMs <= 0
                  ? 'bg-amber-500 border-amber-200 text-slate-950 hover:bg-amber-400'
                  : 'bg-slate-800 border-slate-600 text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-slate-950 border border-amber-300 text-amber-200 font-mono-nums text-[10px] leading-none">
                  2
                </kbd>
                <IconBolt size={15} className="shrink-0" />
                <span className="truncate">Specjalny</span>
              </span>
              <span className="font-mono-nums text-[11px] font-black shrink-0">
                {you.specialCooldownMs > 0 ? `${specialCdLabel}s` : 'GOTOWY'}
              </span>
            </div>
            <div className="text-xs sm:text-[13px] font-black truncate mt-0.5 leading-tight">
              {youDef.powers.special.name}
            </div>
            <div className="mt-1 flex items-center gap-1 text-[10px] font-mono-nums font-extrabold leading-none">
              <kbd className="px-1.5 py-0.5 rounded bg-slate-950 border border-amber-200 text-amber-200">
                PPM
              </kbd>
              <span className="opacity-85">lub</span>
              <kbd className="px-1 py-0.5 rounded bg-slate-950/90 border border-amber-200/70 text-amber-200">
                K
              </kbd>
              {selectedSlot === 'special' && (
                <span className="ml-auto hidden sm:inline text-[9px] font-black uppercase">
                  + LPM
                </span>
              )}
            </div>
            <div className="absolute bottom-0 inset-x-0 h-1.5 bg-slate-950/75">
              <div
                className={`h-full transition-all duration-100 ${
                  you.specialCooldownMs <= 0 ? 'bg-yellow-100' : 'bg-amber-400'
                }`}
                style={{ width: `${specialReadyPct}%` }}
              />
            </div>
          </button>

          {/* 3: SUPER / ULTIMATE ATTACK */}
          <button
            type="button"
            onClick={() => selectAttackSlot('ultimate')}
            onPointerDown={() => {
              if (you.ultCharge >= 100) setActionControl('ultimate', true);
            }}
            onPointerUp={() => setActionControl('ultimate', false)}
            onPointerLeave={() => setActionControl('ultimate', false)}
            onPointerCancel={() => setActionControl('ultimate', false)}
            title="Super atak (przy 100%): klawisz Q, E, L albo 3 + LPM"
            className={`relative overflow-hidden flex-1 md:flex-none md:min-w-[154px] lg:min-w-[168px] px-2.5 sm:px-3 pt-1.5 pb-2.5 rounded-xl border-2 text-left cursor-pointer active:scale-95 transition-all ${
              you.ultCharge >= 100
                ? 'bg-yellow-400 border-yellow-50 ring-2 ring-yellow-200 text-slate-950 -translate-y-0.5 shadow-[0_0_18px_rgba(250,204,21,0.85)]'
                : selectedSlot === 'ultimate'
                  ? 'bg-indigo-950 border-yellow-300 ring-2 ring-yellow-300/70 text-yellow-100 -translate-y-0.5'
                  : 'bg-indigo-950/90 border-indigo-400/70 text-indigo-100 hover:border-yellow-300/80'
            }`}
          >
            <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-slate-950 border border-yellow-300 text-yellow-200 font-mono-nums text-[10px] leading-none">
                  3
                </kbd>
                <IconSupernova size={16} className={`shrink-0 ${you.ultCharge >= 100 ? 'animate-bounce' : ''}`} />
                <span>Super</span>
              </span>
              <span className="font-mono-nums text-[11px] font-black shrink-0">
                {you.ultCharge >= 100 ? '100%!' : `${ultPct}%`}
              </span>
            </div>
            <div className="text-xs sm:text-[13px] font-black truncate mt-0.5 leading-tight">
              {youDef.powers.ultimate.name}
            </div>
            <div className="mt-1 flex items-center gap-1 text-[10px] font-mono-nums font-extrabold leading-none">
              <kbd className="px-1.5 py-0.5 rounded bg-slate-950 border border-yellow-300 text-yellow-200">
                Q
              </kbd>
              <span className="opacity-85">lub</span>
              <kbd className="px-1 py-0.5 rounded bg-slate-950/90 border border-yellow-300/70 text-yellow-200">
                E
              </kbd>
              <span className="ml-auto hidden sm:inline text-[9px] font-black uppercase">
                {you.ultCharge >= 100 ? (selectedSlot === 'ultimate' ? '+ LPM' : 'GOTOWY!') : 'Ładuje'}
              </span>
            </div>
            <div className="absolute bottom-0 inset-x-0 h-1.5 bg-slate-950/80">
              <div
                className={`h-full transition-all duration-100 ${
                  you.ultCharge >= 100 ? 'bg-amber-500' : 'bg-yellow-400'
                }`}
                style={{ width: `${ultPct}%` }}
              />
            </div>
          </button>
        </div>
      </footer>
    </div>
  );
};

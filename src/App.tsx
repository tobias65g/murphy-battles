import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Users,
  ChevronRight,
  X,
  Bot,
  Music,
  VolumeX,
  Crown,
  Gift,
  LogIn,
  Megaphone,
  Moon,
  Settings,
  Shield,
  Sun,
  User,
} from 'lucide-react';
import {
  ARENA_MAPS,
  ArenaMapDefinition,
  BATTLE_PASS_TIERS,
  BOT_DIFFICULTY_ORDER,
  BotDifficulty,
  ChestDefinition,
  FIGHTERS,
  FighterRarity,
  MATCH_MUTATOR_CONFIG,
  MATCH_MUTATOR_ORDER,
  MatchMutatorChoice,
  getBotDifficultySpec,
  getCrownRank,
  getEmoteById,
  getFighterById,
  getFighterMaxJumps,
  getSkinForFighter,
  getWeaponById,
  normalizeMutatorChoice,
} from './shared/gameData';
import { MatchState, PlayerInputState, TeamMode } from './shared/combatEngine';
import {
  ChestRewardResult,
  DEFAULT_SETTINGS,
  FriendEntry,
  GameSettings,
  PlayerSaveData,
  applyAccountGrants,
  buyOrEquipWeapon,
  calculateCrownDelta,
  claimBattlePassTier,
  claimDailyBonus,
  claimDailyQuest,
  claimQuest,
  claimWeeklyBonus,
  claimWeeklyQuest,
  getActiveDailyState,
  getClaimableQuestCount,
  getDailyQuestsForDate,
  getTotalCrowns,
  incrementDailyProgress,
  incrementWeeklyProgress,
  loadPlayerSave,
  normalizePlayerSave,
  rollAntekLunchbox,
  savePlayerSave,
  upgradeFighter,
} from './utils/playerStore';
import { getSkinTheme, isNonDefaultTheme } from './shared/skinThemes';
import { FighterAnimMotion, FighterSprite } from './components/FighterSprite';
import { LunchboxShop } from './components/LunchboxShop';
import { CollectionView } from './components/CollectionView';
import { BattlePassView } from './components/BattlePassView';
import { FriendsView, SquadLobbyState } from './components/FriendsView';
import { QuestsView } from './components/QuestsView';
import { BattleArena } from './components/BattleArena';
import { SettingsModal } from './components/SettingsModal';
import { AuthModal, AuthModalMode, AuthUser } from './components/AuthModal';
import { AccountModal } from './components/AccountModal';
import { AdminPanelModal, ServerConfigState } from './components/AdminPanelModal';
import { RarityEmblem } from './components/RarityEmblem';
import { CoinBurstOverlay, SpinningCoinIcon } from './components/CoinBadge';
import {
  IconBolt,
  IconCrown,
  IconDash,
  IconFighters,
  IconFriends,
  IconGlobe,
  IconLunchbox,
  IconMap,
  IconPass,
  IconQuests,
  IconRun,
  IconStand,
  IconSword,
  IconWalk,
} from './components/GameIcons';
import {
  resumeAudioIfNeeded,
  setAudioSettings,
  setCustomTrack,
  soundFx,
  startBgMusic,
} from './utils/sound';
import {
  AudioTrackSlot,
  deleteCustomAudioTrack,
  loadAllCustomAudioTracks,
  saveCustomAudioTrack,
} from './utils/customAudioDb';

type ActiveTab = 'arena' | 'pass' | 'chests' | 'collection' | 'quests' | 'friends';

const RARITY_TIERS: FighterRarity[] = ['Zwykły', 'Rzadki', 'Bardzo Rzadki', 'Epicki', 'Legendarny'];

interface IncomingChallenge {
  challengeId: string;
  fromPlayer: FriendEntry;
}

interface IncomingSquadInvite {
  squadId: string;
  code: string;
  teamMode: TeamMode;
  fromPlayer: FriendEntry;
}

interface ToastMessage {
  id: number;
  level: 'info' | 'error';
  text: string;
}

const RECENT_USERS_STORAGE_KEY = 'bitwa_w_zeszycie_recent_users_v1';

function loadRecentUsernames(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_USERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const trimmed = item.trim().slice(0, 24);
      if (trimmed.length < 3) continue;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(trimmed);
      if (out.length >= 6) break;
    }
    return out;
  } catch {
    return [];
  }
}

function saveRecentUsernames(names: string[]): void {
  try {
    window.localStorage.setItem(RECENT_USERS_STORAGE_KEY, JSON.stringify(names.slice(0, 6)));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const [save, setSave] = useState<PlayerSaveData>(() => loadPlayerSave());
  const [tab, setTab] = useState<ActiveTab>('arena');
  const [lobbyMotion, setLobbyMotion] = useState<'idle' | 'walk' | 'run' | 'dash' | 'attack'>('idle');
  const [lobbyAttackKey, setLobbyAttackKey] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const saveRef = useRef<PlayerSaveData>(save);
  saveRef.current = save;

  const prevCoinsRef = useRef<number>(save.coins);
  const [coinBurst, setCoinBurst] = useState<number | null>(null);

  const [wsConnected, setWsConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [queueWaiting, setQueueWaiting] = useState(false);
  const [privateRoomCode, setPrivateRoomCode] = useState<string | null>(null);
  const [squad, setSquad] = useState<SquadLobbyState | null>(null);
  const [incomingChallenge, setIncomingChallenge] = useState<IncomingChallenge | null>(null);
  const [incomingSquadInvite, setIncomingSquadInvite] = useState<IncomingSquadInvite | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [arenaMode, setArenaMode] = useState<'none' | 'bot' | 'online'>('none');
  const [botOpponentId, setBotOpponentId] = useState<string>('none');
  const [onlineSlot, setOnlineSlot] = useState<number>(1);
  const [onlineMatchNonce, setOnlineMatchNonce] = useState<number>(0);
  const onlineStateRef = useRef<MatchState | null>(null);
  const [onlineMatchState, setOnlineMatchState] = useState<MatchState | null>(null);
  const [onlineRewardCoins, setOnlineRewardCoins] = useState<number | null>(null);
  const [onlineEndReason, setOnlineEndReason] = useState<string | null>(null);
  const [matchCrownDelta, setMatchCrownDelta] = useState<number | null>(null);
  const [promotedRankTitle, setPromotedRankTitle] = useState<string | null>(null);
  const [matchDoubleCoinApplied, setMatchDoubleCoinApplied] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode | undefined>(undefined);
  const [authPrefillUsername, setAuthPrefillUsername] = useState<string>('');
  const [accountModalOpen, setAccountModalOpen] = useState<boolean>(false);
  const [recentUsernames, setRecentUsernames] = useState<string[]>(() => loadRecentUsernames());
  const [adminPanelOpen, setAdminPanelOpen] = useState<boolean>(false);
  // Bearer token held strictly in JS memory (never stored in localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [adminSetupRequired, setAdminSetupRequired] = useState<boolean>(false);
  const [serverConfig, setServerConfig] = useState<ServerConfigState>({
    announcement: '',
    doubleCoinsEvent: false,
    skinDropMultiplier: 1,
    maintenanceMode: false,
  });
  const authTokenRef = useRef<string | null>(null);
  authTokenRef.current = authToken;
  const serverSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const serverConfigRef = useRef<ServerConfigState>(serverConfig);
  serverConfigRef.current = serverConfig;
  const [customTrackNames, setCustomTrackNames] = useState<Record<AudioTrackSlot, string | null>>({
    lobby: null,
    battle: null,
  });
  const customTrackUrlsRef = useRef<Record<AudioTrackSlot, string | null>>({
    lobby: null,
    battle: null,
  });
  const arenaModeRef = useRef<'none' | 'bot' | 'online'>(arenaMode);
  arenaModeRef.current = arenaMode;
  const bgStartedRef = useRef<boolean>(false);

  const musicOn = save.settings.musicEnabled;

  // Apply light/dark theme to <html>
  useEffect(() => {
    document.documentElement.classList.toggle('theme-dark', save.settings.theme === 'dark');
  }, [save.settings.theme]);

  // Apply pure black/white backdrop class during character selection
  useEffect(() => {
    const active = arenaMode === 'none' && tab === 'collection';
    document.documentElement.classList.toggle('view-collection', active);
    return () => {
      document.documentElement.classList.remove('view-collection');
    };
  }, [arenaMode, tab]);

  // Sync audio settings with sound engine
  useEffect(() => {
    setAudioSettings({
      musicEnabled: save.settings.musicEnabled,
      sfxEnabled: save.settings.sfxEnabled,
      musicVolume: save.settings.musicVolume / 100,
      sfxVolume: save.settings.sfxVolume / 100,
      slowedReverb: save.settings.slowedReverb,
      bassBoost: save.settings.bassBoost,
      musicSpeed: save.settings.musicSpeed / 100,
      musicReverb: save.settings.musicReverb / 100,
      musicBass: save.settings.musicBass / 100,
      musicWarmth: save.settings.musicWarmth / 100,
    });
  }, [
    save.settings.musicEnabled,
    save.settings.sfxEnabled,
    save.settings.musicVolume,
    save.settings.sfxVolume,
    save.settings.slowedReverb,
    save.settings.bassBoost,
    save.settings.musicSpeed,
    save.settings.musicReverb,
    save.settings.musicBass,
    save.settings.musicWarmth,
  ]);

  // Hydrate locally saved custom audio tracks from IndexedDB
  useEffect(() => {
    let cancelled = false;
    loadAllCustomAudioTracks().then((tracks) => {
      if (cancelled) return;
      const nextNames: Record<AudioTrackSlot, string | null> = { lobby: null, battle: null };
      (['lobby', 'battle'] as const).forEach((slot) => {
        const stored = tracks[slot];
        if (stored && stored.blob) {
          const url = URL.createObjectURL(stored.blob);
          if (customTrackUrlsRef.current[slot]) {
            URL.revokeObjectURL(customTrackUrlsRef.current[slot]!);
          }
          customTrackUrlsRef.current[slot] = url;
          nextNames[slot] = stored.name;
          setCustomTrack(slot, url);
        }
      });
      setCustomTrackNames(nextNames);
    });

    return () => {
      cancelled = true;
      (['lobby', 'battle'] as const).forEach((slot) => {
        if (customTrackUrlsRef.current[slot]) {
          URL.revokeObjectURL(customTrackUrlsRef.current[slot]!);
          customTrackUrlsRef.current[slot] = null;
        }
      });
    };
  }, []);

  // Unlock browser WebAudio / custom HTMLAudio on user interaction
  useEffect(() => {
    const onInteract = () => {
      resumeAudioIfNeeded();
      if (!bgStartedRef.current && arenaModeRef.current === 'none') {
        bgStartedRef.current = true;
        if (saveRef.current.settings.musicEnabled) {
          startBgMusic('lobby');
        }
      }
    };
    window.addEventListener('pointerdown', onInteract, { passive: true });
    window.addEventListener('keydown', onInteract, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onInteract);
      window.removeEventListener('keydown', onInteract);
    };
  }, []);

  useEffect(() => {
    if (save.coins > prevCoinsRef.current) {
      const diff = save.coins - prevCoinsRef.current;
      setCoinBurst(diff);
      const timer = setTimeout(() => setCoinBurst(null), 1300);
      prevCoinsRef.current = save.coins;
      return () => clearTimeout(timer);
    }
    prevCoinsRef.current = save.coins;
    return undefined;
  }, [save.coins]);

  const pushToast = useCallback((text: string, level: 'info' | 'error' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, level, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const scheduleServerSave = useCallback((data: PlayerSaveData) => {
    const token = authTokenRef.current;
    if (!token) return;
    if (serverSaveTimerRef.current) clearTimeout(serverSaveTimerRef.current);
    serverSaveTimerRef.current = setTimeout(() => {
      serverSaveTimerRef.current = null;
      const activeTok = authTokenRef.current;
      if (!activeTok) return;
      fetch('/api/save', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeTok}`,
        },
        body: JSON.stringify({ save: data }),
      }).catch(() => {});
    }, 700);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/status')
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data || typeof data !== 'object') return;
        setAdminSetupRequired(Boolean(data.adminSetupRequired));
        setServerConfig({
          announcement: typeof data.announcement === 'string' ? data.announcement : '',
          doubleCoinsEvent: Boolean(data.doubleCoinsEvent),
          skinDropMultiplier: typeof data.skinDropMultiplier === 'number' ? data.skinDropMultiplier : 1,
          maintenanceMode: Boolean(data.maintenanceMode),
        });
      })
      .catch(() => {});
    return () => {
      active = false;
      if (serverSaveTimerRef.current) clearTimeout(serverSaveTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const RESTORE_KEY = 'bitwa_w_zeszycie_aistudio_restore_tobias65g_v1';
    try {
      const host = window.location.hostname || '';
      const isAiStudioOnly =
        host.includes('ais-dev-') ||
        host.includes('ais-pre-') ||
        host === 'localhost' ||
        host === '127.0.0.1';
      if (!isAiStudioOnly || authTokenRef.current || localStorage.getItem(RESTORE_KEY)) {
        return;
      }

      const cur = saveRef.current;
      const curCrowns = getTotalCrowns(cur);

      const backupRaw = localStorage.getItem('bitwa_w_zeszycie_save_backup_v1');
      if (backupRaw) {
        try {
          const parsedBackup = normalizePlayerSave(JSON.parse(backupRaw) as PlayerSaveData);
          if (getTotalCrowns(parsedBackup) > curCrowns) {
            const restored = { ...parsedBackup, settings: cur.settings };
            savePlayerSave(restored);
            setSave(restored);
            localStorage.setItem(RESTORE_KEY, 'backup');
            pushToast('Przywrócono kopię lokalnego zapisu w AI Studio!');
            return;
          }
        } catch {
          // Fall back to Tobias65g profile reconstruction below
        }
      }

      if (curCrowns >= 50) {
        localStorage.setItem(RESTORE_KEY, 'skipped');
        return;
      }

      const reconstructed = applyAccountGrants(
        normalizePlayerSave({
          ...cur,
          playerId: 'p-c1df7e6b9a92',
          nickname: 'Tobias65g',
          friendCode: 'ANTEK-GY6E',
          coins: Math.max(cur.coins || 0, 1200),
          selectedFighterId: 'doublemark',
          unlockedFighters: Array.from(new Set([...(cur.unlockedFighters || ['woren']), 'woren', 'doublemark'])),
          unlockedWeapons: Array.from(
            new Set([...(cur.unlockedWeapons || ['olowek-hb']), 'olowek-hb', 'gumka-pancerna'])
          ),
          equippedWeapons: {
            ...(cur.equippedWeapons || {}),
            doublemark: 'gumka-pancerna',
          },
          equippedSkins: {
            ...(cur.equippedSkins || {}),
            woren: cur.equippedSkins?.woren || 'default',
            doublemark: 'doublemark-hyper',
          },
          fighterLevels: {
            ...(cur.fighterLevels || {}),
            woren: Math.max(4, cur.fighterLevels?.woren || 1),
            doublemark: 10,
          },
          fighterCrowns: {
            ...(cur.fighterCrowns || {}),
            woren: Math.max(90, cur.fighterCrowns?.woren || 0),
            doublemark: Math.max(260, cur.fighterCrowns?.doublemark || 0),
          },
          settings: cur.settings,
        })
      );

      savePlayerSave(reconstructed);
      setSave(reconstructed);
      localStorage.setItem(RESTORE_KEY, '1');
      pushToast('Przywrócono lokalny zapis Tobias65g (Doublemark Poz. 10, 350 koronek — tylko AI Studio).');
    } catch {
      // Ignore storage errors
    }
  }, [pushToast]);

  const updateSave = useCallback(
    (updater: (prev: PlayerSaveData) => PlayerSaveData) => {
      setSave((prev) => {
        const next = updater(prev);
        savePlayerSave(next);
        scheduleServerSave(next);
        return next;
      });
    },
    [scheduleServerSave]
  );

  const sendWs = useCallback((payload: unknown) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(payload));
      } catch {
        // Ignore send failure while socket is closing
      }
    }
  }, []);

  const onlineSlotRef = useRef<number>(1);
  onlineSlotRef.current = onlineSlot;

  useEffect(() => {
    let closedByUnmount = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;
    let reconnectDelay = 800;
    let lastPongAt = Date.now();

    const clearReconnect = () => {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
    };

    const stopPing = () => {
      if (pingTimer) {
        clearInterval(pingTimer);
        pingTimer = null;
      }
    };

    const scheduleReconnect = (delayMs: number) => {
      if (closedByUnmount) return;
      clearReconnect();
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connect();
      }, delayMs);
    };

    const enterOnlineMatch = (msg: any) => {
      setQueueWaiting(false);
      setPrivateRoomCode(null);
      setIncomingChallenge(null);
      setIncomingSquadInvite(null);
      setOnlineRewardCoins(null);
      setOnlineEndReason(null);
      setMatchCrownDelta(null);
      setPromotedRankTitle(null);
      setMatchDoubleCoinApplied(false);
      const slot = Math.max(1, Number(msg.yourSlot) || 1);
      onlineSlotRef.current = slot;
      onlineStateRef.current = msg.state;
      setOnlineSlot(slot);
      setOnlineMatchNonce((n) => n + 1);
      setOnlineMatchState(msg.state);
      setArenaMode('online');
      setTab('arena');
    };

    const connect = () => {
      if (closedByUnmount) return;
      const existing = wsRef.current;
      if (
        existing &&
        (existing.readyState === WebSocket.OPEN || existing.readyState === WebSocket.CONNECTING)
      ) {
        return;
      }
      clearReconnect();

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      let ws: WebSocket;
      try {
        ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      } catch {
        scheduleReconnect(reconnectDelay);
        reconnectDelay = Math.min(5000, Math.round(reconnectDelay * 1.6));
        return;
      }
      wsRef.current = ws;
      const isCurrent = () => wsRef.current === ws;

      ws.onopen = () => {
        if (closedByUnmount || !isCurrent()) {
          try {
            ws.close();
          } catch {
            // Ignore close error
          }
          return;
        }
        lastPongAt = Date.now();
        setWsConnected(true);
        const cur = saveRef.current;
        try {
          ws.send(
            JSON.stringify({
              type: 'hello',
              playerId: cur.playerId,
              nickname: cur.nickname,
              friendCode: cur.friendCode,
              fighterId: cur.selectedFighterId,
              skinId: cur.equippedSkins[cur.selectedFighterId] || 'default',
              level: cur.fighterLevels[cur.selectedFighterId] || 1,
              weaponId: cur.equippedWeapons[cur.selectedFighterId] || 'olowek-hb',
              friendIds: cur.friendIds,
            })
          );
        } catch {
          // Ignore send failure
        }

        stopPing();
        pingTimer = setInterval(() => {
          if (!isCurrent() || closedByUnmount) {
            stopPing();
            return;
          }
          if (Date.now() - lastPongAt > 60_000) {
            stopPing();
            try {
              ws.close();
            } catch {
              // Ignore close error
            }
            return;
          }
          if (ws.readyState === WebSocket.OPEN) {
            try {
              ws.send(JSON.stringify({ type: 'ping', t: Date.now() }));
            } catch {
              // Ignore send failure
            }
          }
        }, 15_000);
      };

      ws.onmessage = (event) => {
        if (!isCurrent()) return;
        lastPongAt = Date.now();
        let msg: any;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'pong') return;

        if (msg.type === 'welcome') {
          reconnectDelay = 800;
          setOnlineCount(msg.onlineCount || 1);
          if (!msg.hasSquad) setSquad(null);
          if (!msg.inQueue) setQueueWaiting(false);
          setPrivateRoomCode(typeof msg.roomCode === 'string' && msg.roomCode ? msg.roomCode : null);
        } else if (msg.type === 'presence:count') {
          setOnlineCount(msg.onlineCount || 1);
        } else if (msg.type === 'friends:update') {
          setFriends(Array.isArray(msg.friends) ? msg.friends : []);
          if (typeof msg.onlineCount === 'number') setOnlineCount(msg.onlineCount);
        } else if (msg.type === 'friend:added' && msg.friend) {
          const addedId = String(msg.friend.playerId);
          updateSave((prev) => ({
            ...prev,
            friendIds: prev.friendIds.includes(addedId) ? prev.friendIds : [...prev.friendIds, addedId],
          }));
          pushToast(`Dodano znajomego: ${msg.friend.nickname}`);
        } else if (msg.type === 'friend:added_you' && msg.friend) {
          const addedId = String(msg.friend.playerId);
          updateSave((prev) => ({
            ...prev,
            friendIds: prev.friendIds.includes(addedId) ? prev.friendIds : [...prev.friendIds, addedId],
          }));
          pushToast(`${msg.friend.nickname} dodał Cię do znajomych!`);
        } else if (msg.type === 'challenge:incoming') {
          setIncomingChallenge({
            challengeId: msg.challengeId,
            fromPlayer: msg.fromPlayer,
          });
        } else if (msg.type === 'squad:incoming_invite') {
          setIncomingSquadInvite({
            squadId: msg.squadId,
            code: msg.code,
            teamMode: msg.teamMode || 'duo',
            fromPlayer: msg.fromPlayer,
          });
        } else if (msg.type === 'squad:update') {
          setSquad(msg.squad || null);
        } else if (msg.type === 'queue:waiting') {
          setQueueWaiting(true);
        } else if (msg.type === 'queue:left') {
          setQueueWaiting(false);
        } else if (msg.type === 'room:created') {
          setPrivateRoomCode(msg.code);
        } else if (msg.type === 'room:cancelled') {
          setPrivateRoomCode(null);
        } else if (msg.type === 'match:start') {
          enterOnlineMatch(msg);
        } else if (msg.type === 'match:rejoin') {
          if (arenaModeRef.current === 'online') {
            const slot = Math.max(1, Number(msg.yourSlot) || 1);
            onlineSlotRef.current = slot;
            onlineStateRef.current = msg.state;
            setOnlineSlot(slot);
          } else {
            enterOnlineMatch(msg);
          }
        } else if (msg.type === 'match:state') {
          onlineStateRef.current = msg.state;
        } else if (msg.type === 'match:over') {
          const reward = Number(msg.rewardCoins || 0);
          const dmg = Number(msg.damageDealt || 0);
          const curFighter = onlineStateRef.current?.fighters.find(
            (f) => f.slot === onlineSlotRef.current
          );
          const curTeamId = curFighter?.teamId ?? onlineSlotRef.current;
          const won =
            typeof msg.won === 'boolean'
              ? msg.won
              : msg.winnerSlot === onlineSlotRef.current || msg.winnerTeamId === curTeamId;
          if (onlineStateRef.current && onlineStateRef.current.status !== 'finished') {
            onlineStateRef.current = { ...onlineStateRef.current, status: 'finished' };
          }
          const place = Number(msg.placement || (won ? 1 : 2));
          const totalF = Number(msg.totalFighters || 2);
          const cur = saveRef.current;
          const hasBooster = (cur.doubleCoinMatches || 0) > 0 && reward > 0;
          const finalReward = hasBooster ? reward * 2 : reward;
          setMatchDoubleCoinApplied(hasBooster);
          setOnlineRewardCoins(finalReward);
          setOnlineEndReason(msg.reason || null);
          const fId = cur.selectedFighterId;
          const oldCrowns = cur.fighterCrowns?.[fId] || 0;
          const rawDelta = calculateCrownDelta(won, place, totalF, oldCrowns);
          const shieldTriggered = rawDelta < 0 && (cur.crownShieldMatches || 0) > 0;
          const delta = shieldTriggered ? 0 : rawDelta;
          const nextCrowns = Math.max(0, oldCrowns + delta);
          const actualDelta = nextCrowns - oldCrowns;
          const oldRank = getCrownRank(oldCrowns);
          const newRank = getCrownRank(nextCrowns);
          setMatchCrownDelta(actualDelta);
          setPromotedRankTitle(newRank.rank > oldRank.rank ? `Ranga ${newRank.rank} · ${newRank.title}` : null);
          if (shieldTriggered) {
            pushToast('Tarcza Koronek obroniła Twoje koronki!');
          }
          updateSave((prev) => {
            const prevCrowns = prev.fighterCrowns?.[prev.selectedFighterId] || 0;
            const rawD = calculateCrownDelta(won, place, totalF, prevCrowns);
            const useShield = rawD < 0 && (prev.crownShieldMatches || 0) > 0;
            const d = useShield ? 0 : rawD;
            const useBooster = (prev.doubleCoinMatches || 0) > 0 && reward > 0;
            const eventMult = serverConfigRef.current.doubleCoinsEvent ? 2 : 1;
            const earned = (useBooster ? reward * 2 : reward) * eventMult;
            return {
              ...prev,
              coins: prev.coins + earned,
              doubleCoinMatches: useBooster
                ? Math.max(0, prev.doubleCoinMatches - 1)
                : prev.doubleCoinMatches || 0,
              crownShieldMatches: useShield
                ? Math.max(0, (prev.crownShieldMatches || 0) - 1)
                : prev.crownShieldMatches || 0,
              matchesPlayed: prev.matchesPlayed + 1,
              onlineMatchesPlayed: prev.onlineMatchesPlayed + 1,
              totalDamageDealt: prev.totalDamageDealt + dmg,
              wins: won ? prev.wins + 1 : prev.wins,
              worenWins: won && prev.selectedFighterId === 'woren' ? prev.worenWins + 1 : prev.worenWins,
              repeatableWinProgress: won ? prev.repeatableWinProgress + 1 : prev.repeatableWinProgress,
              daily: incrementDailyProgress(prev, {
                matchesPlayed: 1,
                wins: won ? 1 : 0,
                damageDealt: dmg,
              }),
              weekly: incrementWeeklyProgress(prev, {
                matchesPlayed: 1,
                wins: won ? 1 : 0,
                damageDealt: dmg,
              }),
              fighterCrowns: {
                ...(prev.fighterCrowns || {}),
                [prev.selectedFighterId]: Math.max(0, prevCrowns + d),
              },
            };
          });
        } else if (msg.type === 'toast') {
          pushToast(msg.message, msg.level === 'error' ? 'error' : 'info');
        }
      };

      ws.onerror = () => {
        // Close event handles clean backoff & reconnect
      };

      ws.onclose = (event) => {
        if (!isCurrent()) return;
        wsRef.current = null;
        stopPing();
        setWsConnected(false);
        if (closedByUnmount) return;

        // Avoid ping-pong reconnect loops when another tab replaced this session
        if (event.code === 4001) {
          if (document.visibilityState === 'visible') {
            scheduleReconnect(15_000);
          }
          return;
        }
        const delay = reconnectDelay;
        reconnectDelay = Math.min(5000, Math.round(reconnectDelay * 1.6));
        scheduleReconnect(delay);
      };
    };

    const handleWake = () => {
      if (closedByUnmount) return;
      if (document.visibilityState === 'hidden') return;
      const cur = wsRef.current;
      if (!cur || cur.readyState === WebSocket.CLOSED || cur.readyState === WebSocket.CLOSING) {
        reconnectDelay = 800;
        connect();
      } else if (cur.readyState === WebSocket.OPEN) {
        // Give suspended background sockets 15s to answer a fresh ping before recycling
        lastPongAt = Math.max(lastPongAt, Date.now() - 45_000);
        try {
          cur.send(JSON.stringify({ type: 'ping', t: Date.now() }));
        } catch {
          // Ignore send failure
        }
      }
    };

    window.addEventListener('online', handleWake);
    document.addEventListener('visibilitychange', handleWake);
    connect();

    return () => {
      closedByUnmount = true;
      window.removeEventListener('online', handleWake);
      document.removeEventListener('visibilitychange', handleWake);
      clearReconnect();
      stopPing();
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws) {
        if (ws.readyState === WebSocket.CONNECTING) {
          ws.onopen = () => {
            try {
              ws.close();
            } catch {
              // Ignore close error
            }
          };
          ws.onmessage = null;
          ws.onclose = null;
          ws.onerror = null;
        } else if (ws.readyState === WebSocket.OPEN) {
          try {
            ws.close();
          } catch {
            // Ignore close error
          }
        }
      }
    };
  }, [pushToast, updateSave]);

  const syncActiveProfile = (nextSave: PlayerSaveData) => {
    const fId = nextSave.selectedFighterId;
    sendWs({
      type: 'profile:update',
      fighterId: fId,
      skinId: nextSave.equippedSkins[fId] || 'default',
      level: nextSave.fighterLevels[fId] || 1,
      weaponId: nextSave.equippedWeapons[fId] || 'olowek-hb',
    });
  };

  const handleSelectFighter = (fighterId: string) => {
    const skinId = save.equippedSkins[fighterId] || 'default';
    const level = save.fighterLevels[fighterId] || 1;
    const weaponId = save.equippedWeapons[fighterId] || 'olowek-hb';
    updateSave((prev) => ({ ...prev, selectedFighterId: fighterId }));
    sendWs({ type: 'profile:update', fighterId, skinId, level, weaponId });
    pushToast(`Wybrano postać: ${getFighterById(fighterId).name}`);
  };

  const handleEquipSkin = (fighterId: string, skinId: string) => {
    updateSave((prev) => ({
      ...prev,
      equippedSkins: { ...prev.equippedSkins, [fighterId]: skinId },
    }));
    if (save.selectedFighterId === fighterId) {
      sendWs({ type: 'profile:update', fighterId, skinId });
    }
    const skin = getSkinForFighter(fighterId, skinId);
    pushToast(`Założono skin: ${skin.name}`);
  };

  const handleUpgradeFighter = (fighterId: string) => {
    const next = upgradeFighter(save, fighterId);
    if (!next) return;
    soundFx.win();
    setSave(next);
    savePlayerSave(next);
    if (next.selectedFighterId === fighterId) {
      syncActiveProfile(next);
    }
    pushToast(`Ulepszono ${getFighterById(fighterId).name} na poziom ${next.fighterLevels[fighterId]}!`);
  };

  const handleEquipEmote = (emoteId: string) => {
    if (!save.unlockedEmotes.includes(emoteId)) return;
    updateSave((prev) => ({ ...prev, equippedEmoteId: emoteId }));
    soundFx.emote();
    pushToast(`Wyposażono emotkę: ${getEmoteById(emoteId).name}`);
  };

  const handlePlayWithFighter = (fighterId: string) => {
    handleSelectFighter(fighterId);
    setTab('arena');
  };

  const handleClaimPassTier = (tierNumber: number) => {
    const res = claimBattlePassTier(save, tierNumber);
    if (!res) return null;
    if (res.chestReward) soundFx.chestOpen();
    else soundFx.win();
    setSave(res.nextSave);
    savePlayerSave(res.nextSave);
    syncActiveProfile(res.nextSave);
    pushToast(res.message);
    return res;
  };

  const handleBuyOrEquipWeapon = (fighterId: string, weaponId: string) => {
    const wasOwned = save.unlockedWeapons.includes(weaponId);
    const next = buyOrEquipWeapon(save, fighterId, weaponId);
    if (!next) return;
    soundFx.chestOpen();
    setSave(next);
    savePlayerSave(next);
    if (next.selectedFighterId === fighterId) {
      syncActiveProfile(next);
    }
    const w = getWeaponById(weaponId);
    pushToast(wasOwned ? `Założono broń: ${w.name}` : `Kupiono i założono: ${w.name}`);
  };

  const handleOpenChest = (chestId: ChestDefinition['id']): ChestRewardResult | null => {
    const res = rollAntekLunchbox(save, chestId);
    if (!res) return null;
    setSave(res.nextSave);
    savePlayerSave(res.nextSave);
    syncActiveProfile(res.nextSave);
    return res.reward;
  };

  const handleClaimQuest = (questId: string) => {
    const next = claimQuest(save, questId);
    if (!next) return;
    soundFx.win();
    setSave(next);
    savePlayerSave(next);
    scheduleServerSave(next);
    pushToast('Odebrano nagrodę za zadanie!');
  };

  const handleClaimDailyQuest = (questId: string) => {
    const next = claimDailyQuest(save, questId);
    if (!next) return;
    soundFx.win();
    setSave(next);
    savePlayerSave(next);
    scheduleServerSave(next);
    pushToast('Zaliczono zadanie dnia! Monety dodane.');
  };

  const handleClaimDailyBonus = () => {
    const next = claimDailyBonus(save);
    if (!next) return;
    soundFx.chestBurst('Legendarny');
    setSave(next);
    savePlayerSave(next);
    scheduleServerSave(next);
    pushToast('Odebrano premię dnia: +120 monet!');
  };

  const handleClaimWeeklyQuest = (questId: string) => {
    const next = claimWeeklyQuest(save, questId);
    if (!next) return;
    soundFx.win();
    setSave(next);
    savePlayerSave(next);
    scheduleServerSave(next);
    pushToast('Zaliczono zadanie tygodniowe! Monety dodane.');
  };

  const handleClaimWeeklyBonus = () => {
    const next = claimWeeklyBonus(save);
    if (!next) return;
    soundFx.chestBurst('Legendarny');
    setSave(next);
    savePlayerSave(next);
    scheduleServerSave(next);
    pushToast('Odebrano premię tygodnia: +320 monet!');
  };

  const rememberUsername = (name: string) => {
    const trimmed = name.trim().slice(0, 24);
    if (trimmed.length < 3) return;
    setRecentUsernames((prev) => {
      const next = [
        trimmed,
        ...prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase()),
      ].slice(0, 6);
      saveRecentUsernames(next);
      return next;
    });
  };

  const handleAuthenticated = (token: string, user: AuthUser, serverSave: PlayerSaveData | null) => {
    if (serverSaveTimerRef.current) {
      clearTimeout(serverSaveTimerRef.current);
      serverSaveTimerRef.current = null;
    }
    const prevToken = authTokenRef.current;
    const prevUser = authUser;
    if (prevToken && prevToken !== token) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${prevToken}` },
      }).catch(() => {});
    }
    setAuthToken(token);
    setAuthUser(user);
    setAccountModalOpen(false);
    setAuthModalMode(undefined);
    setAuthPrefillUsername('');
    rememberUsername(user.username);
    if (user.isAdmin) {
      setAdminSetupRequired(false);
    } else {
      setAdminPanelOpen(false);
    }
    if (serverSave) {
      const normalized = normalizePlayerSave(serverSave);
      try {
        const cur = saveRef.current;
        const sumCrowns = (s: PlayerSaveData) =>
          Object.values(s.fighterCrowns || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
        const curScore = sumCrowns(cur) * 100 + (cur.unlockedFighters?.length || 0) * 10 + (cur.coins || 0);
        const nextScore =
          sumCrowns(normalized) * 100 + (normalized.unlockedFighters?.length || 0) * 10 + (normalized.coins || 0);
        if (curScore > nextScore) {
          localStorage.setItem('bitwa_w_zeszycie_save_backup_v1', JSON.stringify(cur));
        }
      } catch {
        // Ignore storage quota errors
      }
      setSave(normalized);
      savePlayerSave(normalized);
    }
    const switched = prevUser && prevUser.username.toLowerCase() !== user.username.toLowerCase();
    pushToast(
      user.isAdmin
        ? `Zalogowano jako Admin (${user.username})`
        : switched
          ? `Przełączono konto na: ${user.username}`
          : `Witaj, ${user.username}!`
    );
  };

  const handleSwitchAccount = (mode: 'login' | 'register', prefill?: string) => {
    setAuthModalMode(mode);
    setAuthPrefillUsername(prefill || '');
    setAuthModalOpen(true);
  };

  const handleLogout = async () => {
    if (serverSaveTimerRef.current) {
      clearTimeout(serverSaveTimerRef.current);
      serverSaveTimerRef.current = null;
    }
    const tok = authTokenRef.current;
    setAuthToken(null);
    setAuthUser(null);
    setAccountModalOpen(false);
    setAdminPanelOpen(false);
    if (tok) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${tok}` },
      }).catch(() => {});
    }
    pushToast('Wylogowano z konta.');
  };

  const handleLocalMatchFinish = useCallback(
    (
      won: boolean,
      rewardCoins: number,
      damageDealt: number,
      placement: number,
      totalFighters: number
    ) => {
      const cur = saveRef.current;
      const hasBooster = (cur.doubleCoinMatches || 0) > 0 && rewardCoins > 0;
      setMatchDoubleCoinApplied(hasBooster);
      const oldCrowns = cur.fighterCrowns?.[cur.selectedFighterId] || 0;
      const rawDelta = calculateCrownDelta(won, placement, totalFighters, oldCrowns);
      const shieldTriggered = rawDelta < 0 && (cur.crownShieldMatches || 0) > 0;
      const delta = shieldTriggered ? 0 : rawDelta;
      const nextCrowns = Math.max(0, oldCrowns + delta);
      const actualDelta = nextCrowns - oldCrowns;
      const oldRank = getCrownRank(oldCrowns);
      const newRank = getCrownRank(nextCrowns);
      setMatchCrownDelta(actualDelta);
      setPromotedRankTitle(newRank.rank > oldRank.rank ? `Ranga ${newRank.rank} · ${newRank.title}` : null);
      if (shieldTriggered) {
        pushToast('Tarcza Koronek obroniła Twoje koronki!');
      }

      updateSave((prev) => {
        const prevCrowns = prev.fighterCrowns?.[prev.selectedFighterId] || 0;
        const rawD = calculateCrownDelta(won, placement, totalFighters, prevCrowns);
        const useShield = rawD < 0 && (prev.crownShieldMatches || 0) > 0;
        const d = useShield ? 0 : rawD;
        const useBooster = (prev.doubleCoinMatches || 0) > 0 && rewardCoins > 0;
        const eventMult = serverConfigRef.current.doubleCoinsEvent ? 2 : 1;
        const earned = (useBooster ? rewardCoins * 2 : rewardCoins) * eventMult;
        return {
          ...prev,
          coins: prev.coins + earned,
          doubleCoinMatches: useBooster
            ? Math.max(0, prev.doubleCoinMatches - 1)
            : prev.doubleCoinMatches || 0,
          crownShieldMatches: useShield
            ? Math.max(0, (prev.crownShieldMatches || 0) - 1)
            : prev.crownShieldMatches || 0,
          matchesPlayed: prev.matchesPlayed + 1,
          totalDamageDealt: prev.totalDamageDealt + damageDealt,
          wins: won ? prev.wins + 1 : prev.wins,
          worenWins: won && prev.selectedFighterId === 'woren' ? prev.worenWins + 1 : prev.worenWins,
          repeatableWinProgress: won ? prev.repeatableWinProgress + 1 : prev.repeatableWinProgress,
          daily: incrementDailyProgress(prev, {
            matchesPlayed: 1,
            wins: won ? 1 : 0,
            damageDealt,
          }),
          weekly: incrementWeeklyProgress(prev, {
            matchesPlayed: 1,
            wins: won ? 1 : 0,
            damageDealt,
          }),
          fighterCrowns: {
            ...(prev.fighterCrowns || {}),
            [prev.selectedFighterId]: Math.max(0, prevCrowns + d),
          },
        };
      });
    },
    [updateSave, pushToast]
  );

  const handleExitArena = () => {
    if (arenaMode === 'online' && onlineRewardCoins === null) {
      sendWs({ type: 'match:leave' });
    }
    onlineStateRef.current = null;
    setArenaMode('none');
    setOnlineMatchState(null);
    setOnlineRewardCoins(null);
    setOnlineEndReason(null);
    setMatchCrownDelta(null);
    setPromotedRankTitle(null);
    setMatchDoubleCoinApplied(false);
  };

  const handleUpdateSettings = useCallback(
    (patch: Partial<GameSettings>) => {
      updateSave((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [updateSave]
  );

  const handleResetSettings = useCallback(() => {
    updateSave((prev) => ({
      ...prev,
      settings: { ...DEFAULT_SETTINGS },
    }));
    pushToast('Przywrócono domyślne ustawienia.');
  }, [pushToast, updateSave]);

  const handleToggleMusic = useCallback(() => {
    bgStartedRef.current = true;
    handleUpdateSettings({ musicEnabled: !saveRef.current.settings.musicEnabled });
    resumeAudioIfNeeded();
  }, [handleUpdateSettings]);

  const handleUploadCustomTrack = useCallback(
    async (slot: AudioTrackSlot, file: File) => {
      const ok = await saveCustomAudioTrack(slot, file);
      if (!ok) {
        throw new Error('save_failed');
      }
      if (customTrackUrlsRef.current[slot]) {
        URL.revokeObjectURL(customTrackUrlsRef.current[slot]!);
      }
      const url = URL.createObjectURL(file);
      customTrackUrlsRef.current[slot] = url;
      setCustomTrackNames((prev) => ({ ...prev, [slot]: file.name }));
      setCustomTrack(slot, url);
      resumeAudioIfNeeded();
      pushToast(
        slot === 'lobby'
          ? `Ustawiono muzykę w lobby: ${file.name}`
          : `Ustawiono muzykę w bitwie: ${file.name}`
      );
    },
    [pushToast]
  );

  const handleClearCustomTrack = useCallback(
    async (slot: AudioTrackSlot) => {
      await deleteCustomAudioTrack(slot);
      if (customTrackUrlsRef.current[slot]) {
        URL.revokeObjectURL(customTrackUrlsRef.current[slot]!);
        customTrackUrlsRef.current[slot] = null;
      }
      setCustomTrackNames((prev) => ({ ...prev, [slot]: null }));
      setCustomTrack(slot, null);
      pushToast(
        slot === 'lobby'
          ? 'Przywrócono domyślną muzykę w lobby.'
          : 'Przywrócono domyślną muzykę w bitwie.'
      );
    },
    [pushToast]
  );

  const handleUpdateNickname = (nickname: string) => {
    updateSave((prev) => applyAccountGrants({ ...prev, nickname }));
    sendWs({ type: 'profile:update', nickname });
    pushToast(`Zmieniono nick na ${nickname}`);
  };

  const handleRemoveFriend = (targetPlayerId: string) => {
    updateSave((prev) => ({
      ...prev,
      friendIds: prev.friendIds.filter((id) => id !== targetPlayerId),
    }));
    sendWs({ type: 'friend:remove', targetPlayerId });
  };

  const handleStartOnlineBotMatch = (
    botFighterId: string,
    mapId: ArenaMapDefinition['id'],
    fighterCount = save.selectedBotCount,
    teamMode: TeamMode = save.selectedTeamMode || 'solo',
    botDifficulty: BotDifficulty = save.selectedBotDifficulty || 'normal',
    mutator: MatchMutatorChoice = normalizeMutatorChoice(save.selectedMutator)
  ) => {
    sendWs({
      type: 'room:create_bot',
      botFighterId,
      mapId,
      fighterCount,
      teamMode,
      botDifficulty,
      mutator,
    });
  };

  const handleSelectTeamMode = (mode: TeamMode) => {
    updateSave((prev) => {
      let count = prev.selectedBotCount;
      if (mode === 'duo') {
        count = count < 4 ? 4 : count % 2 === 0 ? count : count + 1;
        if (count > 10) count = 10;
      } else if (mode === 'trio') {
        count = count >= 8 ? 9 : 6;
      }
      return { ...prev, selectedTeamMode: mode, selectedBotCount: count };
    });
  };

  const activeFighter = getFighterById(save.selectedFighterId);
  const activeSkin = getSkinForFighter(
    activeFighter.id,
    save.equippedSkins[activeFighter.id] || 'default'
  );
  const activeSkinTheme = getSkinTheme(activeFighter.id, activeSkin.id);
  const isActiveSkinThemed = isNonDefaultTheme(activeSkinTheme);
  const activeLevel = save.fighterLevels[activeFighter.id] || 1;
  const activeCrowns = save.fighterCrowns?.[activeFighter.id] || 0;
  const activeCrownRank = getCrownRank(activeCrowns);
  const totalCrowns = getTotalCrowns(save);
  const activeWeaponId = save.equippedWeapons[activeFighter.id] || 'olowek-hb';
  const activeWeapon = getWeaponById(activeWeaponId);
  const equippedEmote = getEmoteById(save.equippedEmoteId || 'gg-antek');
  const scaledActiveHp = Math.round(activeFighter.maxHp * (1 + (activeLevel - 1) * 0.08)) + activeWeapon.hpBonus;

  const claimableQuests = getClaimableQuestCount(save);
  const dailyState = getActiveDailyState(save);
  const dailyQuestsList = getDailyQuestsForDate();
  const dailyClaimedCount = dailyQuestsList.filter((q) => dailyState.claimedIds.includes(q.id)).length;

  const claimablePassTiers = BATTLE_PASS_TIERS.filter(
    (t) => totalCrowns >= t.requiredCrowns && !save.claimedPassTiers.includes(t.tier)
  ).length;
  const nextPassTier =
    BATTLE_PASS_TIERS.find((t) => !save.claimedPassTiers.includes(t.tier)) ||
    BATTLE_PASS_TIERS[BATTLE_PASS_TIERS.length - 1];
  const passProgressPct = Math.max(
    0,
    Math.min(100, Math.round((totalCrowns / nextPassTier.requiredCrowns) * 100))
  );

  const currentTeamMode = save.selectedTeamMode || 'solo';
  const currentBotDifficulty: BotDifficulty = save.selectedBotDifficulty || 'normal';
  const currentMutator: MatchMutatorChoice = normalizeMutatorChoice(save.selectedMutator);
  const activeDiff = getBotDifficultySpec(currentBotDifficulty);
  const playerCountOptions =
    currentTeamMode === 'trio' ? [6, 9] : currentTeamMode === 'duo' ? [4, 6, 8, 10] : [2, 3, 4, 6, 8, 10];
  const rootSurfaceClass =
    arenaMode !== 'none'
      ? 'h-screen overflow-hidden flex flex-col'
      : tab === 'collection'
        ? 'min-h-screen collection-stage-bg text-slate-900 flex flex-col'
        : 'min-h-screen notebook-grid-bg text-slate-900 flex flex-col';

  return (
    <div className={rootSurfaceClass}>
      {arenaMode === 'none' && (
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b-2 border-slate-900/15">
          <div className="max-w-6xl mx-auto px-3 sm:px-6 pt-2.5 pb-2 md:py-0 md:h-16 flex flex-wrap md:flex-nowrap items-center justify-between gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => setTab('arena')}
              className="game-brand-title px-2.5 sm:px-3 py-1 rounded-lg text-sm sm:text-lg font-black tracking-tight whitespace-nowrap shrink-0 cursor-pointer font-display"
            >
              Bitwa w Zeszycie
            </button>

            <div className="shrink-0 flex items-center gap-1.5 sm:gap-2 md:order-3">
              <div
                className="inline-flex items-center gap-1 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg bg-amber-50 border border-amber-300"
                title="Łączna liczba koronek ze wszystkich postaci"
              >
                <IconCrown size={15} className="shrink-0" />
                <span className="font-mono-nums font-bold text-xs text-slate-900">{totalCrowns}</span>
              </div>
              <div className="inline-flex items-center gap-1 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg bg-amber-50 border border-amber-300">
                <SpinningCoinIcon size={15} />
                <span className="font-mono-nums font-bold text-xs text-slate-900">{save.coins}</span>
              </div>
              {(save.doubleCoinMatches || 0) > 0 && (
                <div
                  className="inline-flex items-center gap-1 px-2 py-1 sm:py-1.5 rounded-lg bg-violet-50 border border-violet-300"
                  title="Aktywny Mnożnik Monet x2 na kolejne bitwy"
                >
                  <IconBolt size={15} className="shrink-0" />
                  <span className="font-mono-nums font-bold text-xs text-violet-950">
                    x2 ({save.doubleCoinMatches})
                  </span>
                </div>
              )}
              {(save.crownShieldMatches || 0) > 0 && (
                <div
                  className="inline-flex items-center gap-1 px-2 py-1 sm:py-1.5 rounded-lg bg-sky-50 border border-sky-300"
                  title="Tarcza Koronek chroni Twoje koronki przy przegranej"
                >
                  <Shield className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                  <span className="font-mono-nums font-bold text-xs text-sky-950">
                    {save.crownShieldMatches}
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={handleToggleMusic}
                className={`p-1.5 sm:p-2 rounded-lg border cursor-pointer transition-colors ${
                  musicOn
                    ? 'bg-blue-50 border-blue-300 text-blue-700'
                    : 'bg-slate-100 border-slate-300 text-slate-500'
                }`}
                title={musicOn ? 'Wyłącz muzykę w tle' : 'Włącz muzykę w tle'}
                aria-label="Przełącz muzykę w tle"
              >
                {musicOn ? <Music className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() =>
                  handleUpdateSettings({ theme: save.settings.theme === 'dark' ? 'light' : 'dark' })
                }
                className={`p-1.5 sm:p-2 rounded-lg border cursor-pointer transition-colors ${
                  save.settings.theme === 'dark'
                    ? 'bg-amber-300 border-slate-900 text-slate-950'
                    : 'bg-slate-100 border-slate-300 text-slate-700 hover:border-slate-900'
                }`}
                title={save.settings.theme === 'dark' ? 'Przełącz na jasny motyw' : 'Przełącz na ciemny motyw'}
                aria-label="Przełącz motyw jasny lub ciemny"
              >
                {save.settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="p-1.5 sm:p-2 rounded-lg border bg-slate-100 border-slate-300 text-slate-700 hover:border-slate-900 cursor-pointer transition-colors"
                title="Ustawienia gry (motyw, muzyka, własne audio)"
                aria-label="Otwórz ustawienia gry"
              >
                <Settings className="w-4 h-4" />
              </button>
              {authUser?.isAdmin && (
                <button
                  type="button"
                  onClick={() => setAdminPanelOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-amber-300 border-2 border-slate-900 text-xs font-black hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  title="Otwórz Panel Administratora"
                  aria-label="Panel Administratora"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </button>
              )}
              {authUser ? (
                <button
                  type="button"
                  onClick={() => setAccountModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-500 text-emerald-950 text-xs font-bold hover:bg-emerald-100 cursor-pointer whitespace-nowrap shrink-0"
                  title={`Konto ${authUser.username} — zmień hasło, przełącz konto lub wyloguj`}
                >
                  <User className="w-3.5 h-3.5 text-emerald-700" />
                  <span className="hidden sm:inline max-w-[96px] truncate">{authUser.username}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalMode(undefined);
                    setAuthPrefillUsername('');
                    setAuthModalOpen(true);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                    adminSetupRequired
                      ? 'bg-emerald-600 text-white border-slate-900 hover:bg-emerald-700'
                      : 'bg-white border-slate-900 text-slate-900 hover:bg-amber-50'
                  }`}
                  title={adminSetupRequired ? 'Zaloguj się lub skonfiguruj konto Admina' : 'Zaloguj się'}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{adminSetupRequired ? 'Konto / Admin' : 'Zaloguj'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setTab(tab === 'chests' ? 'arena' : 'chests')}
                className="hidden lg:inline-flex px-3.5 py-2 bg-blue-700 text-white text-xs font-bold rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[2px_2px_0px_#0f172a]"
              >
                {tab === 'chests' ? 'Wejdź na Arenę' : 'Otwórz Skrzynki'}
              </button>
            </div>

            <nav className="w-full md:w-auto md:order-2 flex items-center gap-3.5 sm:gap-5 text-xs sm:text-sm font-medium overflow-x-auto pb-0.5 md:pb-0">
              {(
                [
                  ['arena', 'Arena', <IconSword key="i" size={16} />],
                  ['pass', claimablePassTiers > 0 ? `Karnet (${claimablePassTiers})` : 'Karnet', <IconPass key="i" size={16} />],
                  ['chests', 'Śniadaniówka Antek', <IconLunchbox key="i" size={16} />],
                  ['collection', 'Postacie', <IconFighters key="i" size={16} />],
                  ['quests', claimableQuests > 0 ? `Zadania (${claimableQuests})` : 'Zadania', <IconQuests key="i" size={16} />],
                  ['friends', squad ? `Drużyna (${squad.members.length})` : 'Drużyna i Znajomi', <IconFriends key="i" size={16} />],
                ] as const
              ).map(([key, label, icon]) => {
                const active = tab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                      active
                        ? 'border-blue-700 text-blue-700 font-bold'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {icon}
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </header>
      )}

      <CoinBurstOverlay amount={coinBurst} />

      {arenaMode === 'none' && (serverConfig.announcement || serverConfig.doubleCoinsEvent) && (
        <div className="bg-amber-300 border-b-2 border-slate-900 px-4 py-2">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-3 text-xs font-black text-slate-950">
            {serverConfig.announcement && (
              <span className="inline-flex items-center gap-1.5">
                <Megaphone className="w-3.5 h-3.5" />
                <span>{serverConfig.announcement}</span>
              </span>
            )}
            {serverConfig.doubleCoinsEvent && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-amber-300">
                Event: Monety x2!
              </span>
            )}
          </div>
        </div>
      )}

      {incomingSquadInvite && (
        <div className="bg-emerald-50 border-b-2 border-emerald-500 px-4 py-3">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm font-semibold text-slate-900">
              {incomingSquadInvite.fromPlayer.nickname} zaprasza Cię do wspólnej drużyny ({incomingSquadInvite.teamMode.toUpperCase()} · kod {incomingSquadInvite.code})!
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sendWs({
                    type: 'squad:accept_invite',
                    squadId: incomingSquadInvite.squadId,
                    accepted: true,
                  });
                  setIncomingSquadInvite(null);
                  setTab('friends');
                }}
                className="px-4 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 cursor-pointer"
              >
                Dołącz do drużyny
              </button>
              <button
                type="button"
                onClick={() => {
                  sendWs({
                    type: 'squad:accept_invite',
                    squadId: incomingSquadInvite.squadId,
                    accepted: false,
                  });
                  setIncomingSquadInvite(null);
                }}
                className="px-4 py-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                Odrzuć
              </button>
            </div>
          </div>
        </div>
      )}

      {incomingChallenge && (
        <div className="bg-amber-50 border-b-2 border-amber-500 px-4 py-3">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm font-semibold text-slate-900">
              {incomingChallenge.fromPlayer.nickname} wyzywa Cię na pojedynek 1v1 na mapie!
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sendWs({
                    type: 'friend:challenge_reply',
                    challengeId: incomingChallenge.challengeId,
                    accepted: true,
                  });
                  setIncomingChallenge(null);
                }}
                className="px-4 py-1.5 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 cursor-pointer"
              >
                Akceptuj walkę
              </button>
              <button
                type="button"
                onClick={() => {
                  sendWs({
                    type: 'friend:challenge_reply',
                    challengeId: incomingChallenge.challengeId,
                    accepted: false,
                  });
                  setIncomingChallenge(null);
                }}
                className="px-4 py-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                Odrzuć
              </button>
            </div>
          </div>
        </div>
      )}

      <main className={arenaMode !== 'none' ? 'flex-1 h-screen overflow-hidden' : 'flex-1'}>
        {arenaMode !== 'none' ? (
          <BattleArena
            key={arenaMode === 'online' ? `online-${onlineMatchNonce}` : `bot-${save.selectedMapId}`}
            mode={arenaMode}
            yourSlot={arenaMode === 'online' ? onlineSlot : 1}
            localConfig={
              arenaMode === 'bot'
                ? {
                    playerId: save.playerId,
                    nickname: save.nickname,
                    fighterId: activeFighter.id,
                    skinId: activeSkin.id,
                    level: activeLevel,
                    weaponId: activeWeaponId,
                    botFighterId: botOpponentId,
                    botSkinId: 'random',
                    botCount: save.selectedBotCount,
                    botDifficulty: currentBotDifficulty,
                    mutator: currentMutator,
                    teamMode: currentTeamMode,
                    mapId: save.selectedMapId,
                  }
                : undefined
            }
            onlineState={onlineMatchState}
            onlineStateRefProp={onlineStateRef}
            onlineRewardCoins={onlineRewardCoins}
            onlineEndReason={onlineEndReason}
            matchCrownDelta={matchCrownDelta}
            promotedRankTitle={promotedRankTitle}
            equippedEmoteId={save.equippedEmoteId}
            onSendOnlineInput={(input: PlayerInputState) => sendWs({ type: 'match:input', input })}
            onLocalMatchFinish={handleLocalMatchFinish}
            settings={save.settings}
            doubleCoinApplied={matchDoubleCoinApplied}
            onOpenSettings={() => setSettingsOpen(true)}
            onToggleMusic={handleToggleMusic}
            onRestartMatch={() => {
              setMatchDoubleCoinApplied(false);
              setMatchCrownDelta(null);
              setPromotedRankTitle(null);
            }}
            onExitArena={handleExitArena}
            onGoToChests={() => {
              handleExitArena();
              setTab('chests');
            }}
          />
        ) : tab === 'pass' ? (
          <BattlePassView
            save={save}
            onClaimTier={handleClaimPassTier}
            onGoToArena={() => setTab('arena')}
          />
        ) : tab === 'chests' ? (
          <LunchboxShop
            save={save}
            onOpenChest={handleOpenChest}
            onGoToArena={() => setTab('arena')}
          />
        ) : tab === 'collection' ? (
          <CollectionView
            save={save}
            onSelectFighter={handleSelectFighter}
            onPlayWithFighter={handlePlayWithFighter}
            onEquipSkin={handleEquipSkin}
            onUpgradeFighter={handleUpgradeFighter}
            onEquipEmote={handleEquipEmote}
            onBuyOrEquipWeapon={handleBuyOrEquipWeapon}
            onOpenChests={() => setTab('chests')}
          />
        ) : tab === 'quests' ? (
          <QuestsView
            save={save}
            onClaimQuest={handleClaimQuest}
            onClaimDailyQuest={handleClaimDailyQuest}
            onClaimDailyBonus={handleClaimDailyBonus}
            onClaimWeeklyQuest={handleClaimWeeklyQuest}
            onClaimWeeklyBonus={handleClaimWeeklyBonus}
            onGoToArena={() => setTab('arena')}
          />
        ) : tab === 'friends' ? (
          <FriendsView
            save={save}
            wsConnected={wsConnected}
            onlineCount={onlineCount}
            friends={friends}
            queueWaiting={queueWaiting}
            privateRoomCode={privateRoomCode}
            squad={squad}
            onUpdateNickname={handleUpdateNickname}
            onAddFriend={(codeOrName) => sendWs({ type: 'friend:add', codeOrName })}
            onRemoveFriend={handleRemoveFriend}
            onChallengeFriend={(targetPlayerId) =>
              sendWs({ type: 'friend:challenge', targetPlayerId })
            }
            onInviteToSquad={(targetPlayerId) =>
              sendWs({ type: 'squad:invite_friend', targetPlayerId })
            }
            onCreateSquad={(teamMode, mapId) =>
              sendWs({ type: 'squad:create', teamMode, mapId })
            }
            onJoinSquad={(code) => sendWs({ type: 'squad:join', code })}
            onLeaveSquad={() => sendWs({ type: 'squad:leave' })}
            onAddBotToSquad={(fighterId) => sendWs({ type: 'squad:add_bot', fighterId })}
            onRemoveSquadMember={(targetPlayerId) =>
              sendWs({ type: 'squad:remove_member', targetPlayerId })
            }
            onSetSquadConfig={(teamMode, mapId) =>
              sendWs({ type: 'squad:set_config', teamMode, mapId })
            }
            onStartSquadMatch={(fighterCount) =>
              sendWs({
                type: 'squad:start',
                fighterCount,
                botDifficulty: currentBotDifficulty,
                mutator: currentMutator,
              })
            }
            onJoinQueue={() => sendWs({ type: 'queue:join' })}
            onLeaveQueue={() => sendWs({ type: 'queue:leave' })}
            onCreateRoom={() => sendWs({ type: 'room:create', mapId: save.selectedMapId })}
            onJoinRoom={(code) => sendWs({ type: 'room:join', code })}
            onCancelRoom={() => sendWs({ type: 'room:cancel' })}
            onSelectBotDifficulty={(botDifficulty) =>
              updateSave((prev) => ({ ...prev, selectedBotDifficulty: botDifficulty }))
            }
            onSelectMutator={(selectedMutator) =>
              updateSave((prev) => ({ ...prev, selectedMutator }))
            }
            onStartOnlineBotMatch={handleStartOnlineBotMatch}
          />
        ) : (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Left Focal Anchor: Fighter Spotlight & Brawl Map Launcher */}
              <div className="lg:col-span-7 bg-white border-2 border-slate-900 rounded-xl p-5 sm:p-6 shadow-[4px_4px_0px_#0f172a] flex flex-col justify-between relative overflow-hidden">
                <div className="relative z-10">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs font-medium text-slate-600 flex flex-wrap items-center gap-2">
                      <RarityEmblem rarity={activeFighter.rarity} size={18} />
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-nums font-bold text-slate-900">Poz. {activeLevel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-800">{activeSkin.name}</span>
                      {getFighterMaxJumps(activeFighter) > 1 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-blue-700 font-bold">
                            {getFighterMaxJumps(activeFighter) >= 3 ? 'Skok x3' : 'Skok x2'}
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setTab('collection')}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-[2px_2px_0px_#2563eb] hover:translate-y-[-1px]"
                    >
                      <IconFighters size={15} className="shrink-0" />
                      <span>Zmień postać</span>
                    </button>
                  </div>

                  {/* Hero Fighter Showcase Stage */}
                  <div
                    className="mt-4 flex flex-col sm:flex-row items-center gap-5 rounded-xl p-4 sm:p-5 overflow-hidden relative border border-slate-200"
                    style={{
                      background: isActiveSkinThemed
                        ? `linear-gradient(135deg, ${activeSkinTheme.stageTint} 0%, rgba(255,255,255,0.96) 65%)`
                        : 'linear-gradient(135deg, rgba(219,234,254,0.65) 0%, rgba(248,250,252,0.95) 65%)',
                    }}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-[0.06]"
                      style={{
                        backgroundImage:
                          'linear-gradient(to right, #1e3a8a 1px, transparent 1px), linear-gradient(to bottom, #1e3a8a 1px, transparent 1px)',
                        backgroundSize: '20px 20px',
                      }}
                    />
                    <div className="flex flex-col items-center gap-2.5 shrink-0 relative z-10">
                      <button
                        type="button"
                        onClick={() => {
                          setLobbyMotion('attack');
                          setLobbyAttackKey((k) => k + 1);
                        }}
                        title="Kliknij, aby zobaczyć atak postaci"
                        className="group bg-white border-2 border-slate-900 rounded-xl w-[176px] h-[170px] flex items-center justify-center shrink-0 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-transform cursor-pointer relative overflow-visible"
                        style={
                          isActiveSkinThemed
                            ? {
                                boxShadow: `3px 3px 0px ${activeSkinTheme.darkColor || '#0f172a'}`,
                              }
                            : undefined
                        }
                      >
                        <div
                          aria-hidden="true"
                          className="absolute bottom-2.5 w-28 h-3.5 rounded-full opacity-20 transition-transform duration-200 group-hover:scale-105"
                          style={{
                            backgroundColor: isActiveSkinThemed
                              ? activeSkinTheme.glowColor
                              : '#0f172a',
                          }}
                        />
                        <div
                          className={`relative z-10 transition-transform duration-200 ${
                            lobbyMotion === 'attack'
                              ? '-translate-x-5 scale-105'
                              : lobbyMotion === 'dash'
                                ? '-translate-x-2 scale-[1.03]'
                                : 'translate-x-0'
                          }`}
                        >
                          <FighterSprite
                            key={`${activeFighter.id}-${activeSkin.id}-${lobbyMotion === 'attack' ? lobbyAttackKey : lobbyMotion}`}
                            fighterId={activeFighter.id}
                            skinId={activeSkin.id}
                            size={138}
                            motion={
                              lobbyMotion === 'dash'
                                ? 'dash'
                                : lobbyMotion === 'run'
                                  ? 'run'
                                  : lobbyMotion === 'walk'
                                    ? 'walk'
                                    : ('idle' as FighterAnimMotion)
                            }
                            isAttacking={lobbyMotion === 'attack'}
                            attackLoop={lobbyMotion === 'attack'}
                            showStageVfx
                          />
                        </div>
                      </button>
                      <div className="inline-flex flex-wrap items-center justify-center gap-0.5 p-1 rounded-xl bg-white border border-slate-900/20 shadow-xs">
                        {(
                          [
                            ['idle', 'Stój', <IconStand key="s" size={13} />],
                            ['walk', 'Chód', <IconWalk key="w" size={13} />],
                            ['run', 'Bieg', <IconRun key="r" size={13} />],
                            ['dash', 'Uskok', <IconDash key="d" size={13} />],
                            ['attack', 'Atak', <IconSword key="a" size={13} />],
                          ] as const
                        ).map(([modeKey, label, icon]) => (
                          <button
                            key={modeKey}
                            type="button"
                            onClick={() => {
                              resumeAudioIfNeeded();
                              setLobbyMotion(modeKey);
                              if (modeKey === 'attack') {
                                setLobbyAttackKey((k) => k + 1);
                                soundFx.shoot();
                              } else if (modeKey === 'dash') {
                                soundFx.dash();
                              } else if (modeKey === 'run') {
                                soundFx.jump();
                              }
                            }}
                            className={`px-2 py-1 rounded-lg text-[10px] font-extrabold transition-all whitespace-nowrap cursor-pointer inline-flex items-center gap-1 ${
                              lobbyMotion === modeKey
                                ? 'bg-slate-900 text-white shadow-xs'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {icon}
                            <span>{label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1 text-center sm:text-left relative z-10">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs font-extrabold">
                        <span className={`px-2.5 py-0.5 rounded-lg border ${activeCrownRank.bgClass} ${activeCrownRank.borderClass} ${activeCrownRank.textClass}`}>
                          Ranga {activeCrownRank.rank} · {activeCrownRank.title}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono-nums text-amber-700">
                          <IconCrown size={15} className="shrink-0" />
                          {activeCrowns}
                        </span>
                      </div>

                      <h1 className="arena-name-bw inline-block px-3.5 py-1 rounded-xl text-2xl sm:text-3xl font-black tracking-tight mt-2.5">
                        {activeFighter.name}
                      </h1>
                      <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                        {activeFighter.description}
                      </p>

                      <div className="mt-3.5 pt-3 border-t border-slate-200/80 grid grid-cols-3 gap-3 max-w-sm mx-auto sm:mx-0">
                        <div className="text-center sm:text-left">
                          <div className="text-[11px] font-semibold text-slate-500">Zdrowie</div>
                          <div className="font-mono-nums text-sm font-black text-emerald-700">{scaledActiveHp} HP</div>
                        </div>
                        <div className="text-center sm:text-left">
                          <div className="text-[11px] font-semibold text-slate-500">Broń</div>
                          <div className="text-xs font-black text-slate-900 truncate">{activeWeapon.name.split(' ')[0]}</div>
                        </div>
                        <div className="text-center sm:text-left">
                          <div className="text-[11px] font-semibold text-slate-500">Emotka</div>
                          <div className="text-xs font-black text-slate-900 truncate">
                            {equippedEmote.symbol} {equippedEmote.name.split(' ')[0]}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Visual Map Picker, Mode Controls & Primary Launch Buttons */}
                <div className="mt-5 pt-5 border-t border-slate-200 space-y-4 relative z-10">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                        <IconMap size={16} className="shrink-0" />
                        <span>Arena bitwy</span>
                      </div>
                      <span className="text-[11px] font-medium text-slate-500">
                        Skrzynki mocy · pasy turbo · portale
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                      {ARENA_MAPS.map((m) => {
                        const selected = save.selectedMapId === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => updateSave((prev) => ({ ...prev, selectedMapId: m.id }))}
                            className={`rounded-xl border-2 text-left transition-all cursor-pointer overflow-hidden group ${
                              selected
                                ? 'border-slate-900 bg-amber-50 text-slate-950 shadow-[3px_3px_0px_#0f172a] -translate-y-0.5'
                                : 'border-slate-900/25 bg-white hover:border-slate-900 text-slate-800 hover:shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5'
                            }`}
                          >
                            {/* Mini visual SVG thumbnail per arena */}
                            <div className="h-16 w-full relative overflow-hidden border-b-2 border-slate-900/15">
                              {m.id === 'zeszyt' ? (
                                <svg viewBox="0 0 180 72" className="w-full h-full block" preserveAspectRatio="xMidYMid slice">
                                  <rect width="180" height="72" fill="#f8fafc" />
                                  {[12, 24, 36, 48, 60].map((y) => (
                                    <line key={`h${y}`} x1="0" y1={y} x2="180" y2={y} stroke="#bfdbfe" strokeWidth="1" />
                                  ))}
                                  {[20, 40, 60, 80, 100, 120, 140, 160].map((x) => (
                                    <line key={`v${x}`} x1={x} y1="0" x2={x} y2="72" stroke="#bfdbfe" strokeWidth="1" />
                                  ))}
                                  <line x1="22" y1="0" x2="22" y2="72" stroke="#ef4444" strokeWidth="2" />
                                  <circle cx="10" cy="18" r="3.5" fill="#cbd5e1" />
                                  <circle cx="10" cy="36" r="3.5" fill="#cbd5e1" />
                                  <circle cx="10" cy="54" r="3.5" fill="#cbd5e1" />
                                  <rect x="46" y="18" width="24" height="12" rx="2" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
                                  <rect x="112" y="40" width="34" height="12" rx="2" fill="#3b82f6" stroke="#0f172a" strokeWidth="1.5" />
                                  <circle cx="90" cy="36" r="9" fill="none" stroke="#1d4ed8" strokeWidth="2" strokeDasharray="3 2" />
                                  <path d="M142 18 L162 12 L158 24 Z" fill="#facc15" stroke="#0f172a" strokeWidth="1.2" />
                                </svg>
                              ) : m.id === 'biurko' ? (
                                <svg viewBox="0 0 180 72" className="w-full h-full block" preserveAspectRatio="xMidYMid slice">
                                  <rect width="180" height="72" fill="#d97706" />
                                  <rect y="0" width="180" height="18" fill="#c28344" />
                                  <rect y="18" width="180" height="18" fill="#b47539" />
                                  <rect y="36" width="180" height="18" fill="#c98b4d" />
                                  <rect y="54" width="180" height="18" fill="#a86a31" />
                                  <line x1="0" y1="18" x2="180" y2="18" stroke="#78350f" strokeWidth="0.9" opacity="0.55" />
                                  <line x1="0" y1="36" x2="180" y2="36" stroke="#78350f" strokeWidth="0.9" opacity="0.55" />
                                  <line x1="0" y1="54" x2="180" y2="54" stroke="#78350f" strokeWidth="0.9" opacity="0.55" />
                                  <rect x="26" y="42" width="64" height="10" rx="2" fill="#fde047" stroke="#0f172a" strokeWidth="1.3" />
                                  {[34, 42, 50, 58, 66, 74, 82].map((x) => (
                                    <line key={x} x1={x} y1="42" x2={x} y2="46" stroke="#0f172a" strokeWidth="1" />
                                  ))}
                                  <rect x="118" y="14" width="28" height="26" rx="1" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.2" transform="rotate(6 132 27)" />
                                  <circle cx="48" cy="20" r="10" fill="none" stroke="#451a03" strokeWidth="2" opacity="0.35" />
                                  <rect x="92" y="24" width="18" height="18" rx="4" fill="#fb923c" stroke="#0f172a" strokeWidth="1.3" />
                                </svg>
                              ) : m.id === 'dojo' ? (
                                <svg viewBox="0 0 180 72" className="w-full h-full block" preserveAspectRatio="xMidYMid slice">
                                  <rect width="180" height="72" fill="#1e293b" />
                                  <rect x="6" y="6" width="52" height="28" rx="2" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
                                  <rect x="64" y="6" width="52" height="28" rx="2" fill="#3f4f63" stroke="#0f172a" strokeWidth="1.5" />
                                  <rect x="122" y="6" width="52" height="28" rx="2" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
                                  <rect x="6" y="38" width="52" height="28" rx="2" fill="#3f4f63" stroke="#0f172a" strokeWidth="1.5" />
                                  <rect x="64" y="38" width="52" height="28" rx="2" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
                                  <rect x="122" y="38" width="52" height="28" rx="2" fill="#3f4f63" stroke="#0f172a" strokeWidth="1.5" />
                                  <circle cx="90" cy="36" r="15" fill="none" stroke="#e11d48" strokeWidth="2.5" opacity="0.85" />
                                  <rect x="74" y="13" width="32" height="4" rx="1" fill="#dc2626" />
                                  <rect x="79" y="17" width="3.5" height="10" fill="#dc2626" />
                                  <rect x="97.5" y="17" width="3.5" height="10" fill="#dc2626" />
                                  <circle cx="28" cy="22" r="2.8" fill="#f9a8d4" />
                                  <circle cx="152" cy="18" r="2.5" fill="#fbcfe8" />
                                  <circle cx="140" cy="52" r="2.8" fill="#f9a8d4" />
                                  <circle cx="38" cy="54" r="2.4" fill="#fbcfe8" />
                                </svg>
                              ) : m.id === 'boisko' ? (
                                <svg viewBox="0 0 180 72" className="w-full h-full block" preserveAspectRatio="xMidYMid slice">
                                  <rect width="180" height="72" fill="#eab36c" />
                                  {[12, 24, 36, 48, 60].map((y) => (
                                    <line key={`b${y}`} x1="0" y1={y} x2="180" y2={y} stroke="#c28344" strokeWidth="0.9" opacity="0.6" />
                                  ))}
                                  <rect x="6" y="6" width="168" height="60" fill="none" stroke="#f8fafc" strokeWidth="2" />
                                  <line x1="90" y1="6" x2="90" y2="66" stroke="#f8fafc" strokeWidth="1.8" />
                                  <circle cx="90" cy="36" r="13" fill="#16a34a" opacity="0.82" stroke="#f8fafc" strokeWidth="2" />
                                  <path d="M6 16 A24 24 0 0 1 6 56" fill="none" stroke="#f97316" strokeWidth="2" />
                                  <path d="M174 16 A24 24 0 0 0 174 56" fill="none" stroke="#f97316" strokeWidth="2" />
                                  <rect x="6" y="24" width="24" height="24" fill="#ea580c" opacity="0.55" stroke="#f8fafc" strokeWidth="1.5" />
                                  <rect x="150" y="24" width="24" height="24" fill="#ea580c" opacity="0.55" stroke="#f8fafc" strokeWidth="1.5" />
                                  <circle cx="132" cy="20" r="5" fill="#ea580c" stroke="#0f172a" strokeWidth="1.2" />
                                  <rect x="38" y="14" width="20" height="8" rx="2" fill="#16a34a" stroke="#0f172a" strokeWidth="1.2" />
                                </svg>
                              ) : (
                                <svg viewBox="0 0 180 72" className="w-full h-full block" preserveAspectRatio="xMidYMid slice">
                                  <rect width="180" height="72" fill="#ecfeff" />
                                  {[18, 36, 54].map((y) => (
                                    <line key={`lh${y}`} x1="0" y1={y} x2="180" y2={y} stroke="#a5f3fc" strokeWidth="1" />
                                  ))}
                                  {[22.5, 45, 67.5, 90, 112.5, 135, 157.5].map((x) => (
                                    <line key={`lv${x}`} x1={x} y1="0" x2={x} y2="72" stroke="#a5f3fc" strokeWidth="1" />
                                  ))}
                                  <circle cx="90" cy="36" r="14" fill="#0891b2" opacity="0.18" stroke="#0891b2" strokeWidth="2" strokeDasharray="4 2" />
                                  <rect x="26" y="18" width="28" height="12" rx="2" fill="#334155" stroke="#0f172a" strokeWidth="1.4" />
                                  <rect x="126" y="42" width="28" height="12" rx="2" fill="#334155" stroke="#0f172a" strokeWidth="1.4" />
                                  <path d="M86 24 L94 24 L94 31 L101 44 Q102 47 98 47 L82 47 Q78 47 79 44 L86 31 Z" fill="#22d3ee" stroke="#0f172a" strokeWidth="1.3" />
                                  <circle cx="91" cy="18" r="2.2" fill="#facc15" stroke="#0f172a" strokeWidth="0.9" />
                                  <circle cx="144" cy="20" r="4" fill="#a3e635" stroke="#0f172a" strokeWidth="1.2" />
                                  <circle cx="38" cy="50" r="3.5" fill="#facc15" stroke="#0f172a" strokeWidth="1.1" />
                                </svg>
                              )}
                              {selected && (
                                <span
                                  className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-slate-900 text-amber-300 text-[10px] font-extrabold"
                                >
                                  Aktywna
                                </span>
                              )}
                            </div>
                            <div className="px-2.5 py-2">
                              <div className="text-xs font-extrabold truncate text-slate-900">{m.name}</div>
                              <div className="text-[10px] text-slate-600 truncate mt-0.5 font-semibold">
                                {m.platforms.length} platform · {m.obstacles.length} osłon
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mode / Players / Difficulty / Mutator Strip */}
                  <div className="space-y-3 pt-4 border-t border-slate-200">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700">
                        Tryb drużyny
                      </span>
                      <div className="flex gap-1.5">
                        {(
                          [
                            ['solo', 'Solo (1)'],
                            ['duo', 'Duo (2)'],
                            ['trio', 'Trio (3)'],
                          ] as [TeamMode, string][]
                        ).map(([modeKey, label]) => (
                          <button
                            key={modeKey}
                            type="button"
                            onClick={() => handleSelectTeamMode(modeKey)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                              currentTeamMode === modeKey
                                ? 'bg-slate-900 border-slate-900 text-white'
                                : 'bg-white border-slate-300 text-slate-700 hover:border-slate-900'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700">
                        Liczba graczy
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {playerCountOptions.map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => updateSave((prev) => ({ ...prev, selectedBotCount: cnt }))}
                            className={`px-2.5 py-1 rounded-lg text-xs font-mono-nums font-bold border transition-colors cursor-pointer ${
                              save.selectedBotCount === cnt
                                ? 'bg-blue-700 border-blue-700 text-white'
                                : 'bg-white border-slate-300 text-slate-700 hover:border-slate-900'
                            }`}
                          >
                            {cnt} os.
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-700">
                          Poziom botów
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {BOT_DIFFICULTY_ORDER.map((diffId) => {
                            const spec = getBotDifficultySpec(diffId);
                            const selected = currentBotDifficulty === diffId;
                            const activeTone =
                              diffId === 'easy'
                                ? 'bg-emerald-600 border-emerald-800 text-white shadow-[2px_2px_0px_#064e3b]'
                                : diffId === 'normal'
                                  ? 'bg-blue-700 border-blue-900 text-white shadow-[2px_2px_0px_#1e3a8a]'
                                  : diffId === 'hard'
                                    ? 'bg-amber-400 border-amber-700 text-slate-950 shadow-[2px_2px_0px_#78350f]'
                                    : 'bg-rose-600 border-rose-800 text-white shadow-[2px_2px_0px_#881337]';
                            return (
                              <button
                                key={diffId}
                                type="button"
                                onClick={() =>
                                  updateSave((prev) => ({ ...prev, selectedBotDifficulty: diffId }))
                                }
                                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border-2 transition-all cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                                  selected
                                    ? activeTone
                                    : 'bg-white border-slate-300 text-slate-700 hover:border-slate-900'
                                }`}
                              >
                                <span>{spec.shortLabel}</span>
                                <span className="font-mono-nums text-[10px] opacity-90">
                                  ×{spec.coinMultiplier.toFixed(1)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-600 sm:text-right">
                        {activeDiff.description}{' '}
                        <span className="font-mono-nums font-bold text-amber-700">
                          Monety ×{activeDiff.coinMultiplier.toFixed(1)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/80">
                      <label className="block">
                        <span className="text-[11px] font-bold text-slate-600 block mb-1">
                          Modyfikator bitwy
                        </span>
                        <select
                          id="mutator-select"
                          value={currentMutator}
                          onChange={(e) =>
                            updateSave((prev) => ({
                              ...prev,
                              selectedMutator: normalizeMutatorChoice(e.target.value),
                            }))
                          }
                          title={
                            currentMutator === 'random'
                              ? 'Co bitwę losuje się szalony modyfikator areny'
                              : MATCH_MUTATOR_CONFIG[currentMutator].description
                          }
                          className="w-full px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-blue-700"
                        >
                          <option value="random">Losowy (niespodzianka)</option>
                          {MATCH_MUTATOR_ORDER.map((mId) => {
                            const spec = MATCH_MUTATOR_CONFIG[mId];
                            return (
                              <option key={mId} value={mId}>
                                {spec.label}
                              </option>
                            );
                          })}
                        </select>
                      </label>

                      <label className="block">
                        <span className="text-[11px] font-bold text-slate-600 block mb-1">
                          Główny rywal
                        </span>
                        <select
                          id="bot-select"
                          value={botOpponentId}
                          onChange={(e) => setBotOpponentId(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-blue-700"
                        >
                          <option value="none">Bez (losowi rywale)</option>
                          {RARITY_TIERS.map((tier) => {
                            const group = FIGHTERS.filter((f) => f.rarity === tier);
                            if (group.length === 0) return null;
                            return (
                              <optgroup key={tier} label={tier}>
                                {group.map((f) => (
                                  <option key={f.id} value={f.id}>
                                    {f.name} — {f.subtitle}
                                  </option>
                                ))}
                              </optgroup>
                            );
                          })}
                        </select>
                      </label>
                    </div>
                  </div>

                  {/* Solid Ink-Printed Play Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMatchCrownDelta(null);
                        setPromotedRankTitle(null);
                        setMatchDoubleCoinApplied(false);
                        setArenaMode('bot');
                      }}
                      className="py-3 px-4 bg-blue-700 hover:bg-blue-800 text-white border-2 border-slate-900 rounded-xl font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 active:translate-y-0 transition-transform"
                    >
                      <IconSword size={18} className="shrink-0" />
                      <span>Graj {currentTeamMode.toUpperCase()} ({save.selectedBotCount})</span>
                    </button>

                    <button
                      type="button"
                      disabled={!wsConnected || queueWaiting}
                      onClick={() =>
                        handleStartOnlineBotMatch(
                          botOpponentId,
                          save.selectedMapId,
                          save.selectedBotCount,
                          currentTeamMode,
                          currentBotDifficulty,
                          currentMutator
                        )
                      }
                      className="py-3 px-4 bg-white hover:bg-slate-50 text-slate-900 border-2 border-slate-900 rounded-xl font-extrabold text-sm disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-300 disabled:shadow-none inline-flex items-center justify-center gap-2 cursor-pointer shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-transform"
                    >
                      <Bot className="w-4 h-4 shrink-0" />
                      <span>Online {currentTeamMode.toUpperCase()}</span>
                    </button>

                    {!queueWaiting ? (
                      <button
                        type="button"
                        disabled={!wsConnected}
                        onClick={() => sendWs({ type: 'queue:join' })}
                        className="py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white border-2 border-slate-900 rounded-xl font-extrabold text-sm disabled:bg-slate-200 disabled:text-slate-400 disabled:border-slate-300 disabled:shadow-none inline-flex items-center justify-center gap-2 cursor-pointer shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-transform"
                      >
                        <IconGlobe size={18} className="shrink-0" />
                        <span>PvP (+95)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => sendWs({ type: 'queue:leave' })}
                        className="py-3 px-4 bg-amber-100 border-2 border-slate-900 text-amber-950 rounded-xl font-extrabold text-sm hover:bg-amber-200 inline-flex items-center justify-center gap-2 cursor-pointer shadow-[3px_3px_0px_#b45309]"
                      >
                        <span>Szukam... (Anuluj)</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Clean Ink-Printed Hub Cards */}
              <div className="lg:col-span-5 flex flex-col gap-4 justify-between">
                {/* Karnet Koronek */}
                <div className="arcade-card bg-amber-100 border-2 border-slate-900 rounded-xl p-5 shadow-[4px_4px_0px_#0f172a] relative overflow-hidden">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-amber-900 inline-flex items-center gap-1.5">
                        <Gift className="w-3.5 h-3.5 text-amber-700" />
                        <span>Karnet Koronek · Próg {nextPassTier.tier}</span>
                      </div>
                      <div className="mt-1.5 flex items-baseline gap-2">
                        <IconCrown size={24} className="shrink-0 self-center" />
                        <span className="text-3xl font-black font-mono-nums text-slate-900">
                          {totalCrowns}
                        </span>
                        <span className="text-xs font-bold text-slate-700">
                          / {nextPassTier.requiredCrowns}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('collection')}
                      className="px-3 py-1.5 bg-white border-2 border-slate-900 text-slate-900 text-xs font-extrabold rounded-lg hover:bg-amber-200 shrink-0 cursor-pointer shadow-[2px_2px_0px_#0f172a]"
                    >
                      Rangi
                    </button>
                  </div>

                  <div className="mt-3.5">
                    <div className="h-3 bg-white border-2 border-slate-900 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 transition-all duration-500"
                        style={{ width: `${passProgressPct}%` }}
                      />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-900 font-semibold truncate">
                        Cel: <span className="font-black">{nextPassTier.title}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setTab('pass')}
                        className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 border-2 border-slate-900 text-amber-300 font-black rounded-lg shrink-0 cursor-pointer inline-flex items-center gap-1"
                      >
                        <span>{claimablePassTiers > 0 ? `Odbierz (${claimablePassTiers})` : 'Karnet'}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Śniadaniówka Antek */}
                <div className="arcade-card bg-[#fffef8] border-2 border-slate-900 rounded-xl p-5 shadow-[4px_4px_0px_#0f172a] flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-bold text-amber-800 inline-flex items-center gap-1.5">
                      <SpinningCoinIcon size={15} />
                      <span>Portfel: <strong className="font-mono-nums">{save.coins}</strong> monet</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                      Śniadaniówka Antek
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-700 mt-1.5 leading-relaxed">
                      Kolorowe gumki Mysi Ninja, skiny legendarne i mityczne, emotki, tarcze koronek i mnożniki monet.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setTab('chests')}
                    className="mt-4 w-full py-2.5 px-4 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm rounded-lg border-2 border-slate-900 inline-flex items-center justify-between cursor-pointer shadow-[2px_2px_0px_#0f172a] transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <IconLunchbox size={19} className="shrink-0" />
                      <span>Otwórz skrzynki</span>
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Zadania Dzienne & Stałe */}
                <div className="arcade-card bg-sky-50 border-2 border-slate-900 rounded-xl p-5 shadow-[4px_4px_0px_#0f172a] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-blue-800">
                      <span>Dzienne: {dailyClaimedCount}/3</span>
                      <span>Do odbioru: {claimableQuests}</span>
                    </div>
                    <h2 className="text-xl font-black text-slate-900 mt-1">
                      Zadania z Zeszytu
                    </h2>
                    <div className="mt-2 flex items-center gap-1.5">
                      {[0, 1, 2].map((i) => (
                        <span
                          key={i}
                          className={`h-2 flex-1 rounded-sm border border-slate-900 ${
                            i < dailyClaimedCount ? 'bg-emerald-500' : 'bg-white'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-slate-700 mt-2 font-medium">
                      Trzy nowe cele codziennie o północy i premia +120 monet za komplet.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setTab('quests')}
                    className="mt-3.5 w-full py-2.5 px-4 bg-white border-2 border-slate-900 text-slate-900 font-black text-sm rounded-lg hover:bg-blue-700 hover:text-white transition-colors inline-flex items-center justify-between cursor-pointer shadow-[2px_2px_0px_#0f172a]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <IconQuests size={18} className="shrink-0" />
                      <span>{claimableQuests > 0 ? `Odbierz nagrody (${claimableQuests})` : 'Zobacz zadania'}</span>
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Drużyna & Postacie */}
                <div className="bg-white border-2 border-slate-900 rounded-xl p-4 sm:p-5 shadow-[4px_4px_0px_#0f172a] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      Kod: <span className="font-mono-nums font-black text-slate-900">{save.friendCode}</span>
                    </div>
                    <div className="text-sm font-black text-slate-900 mt-0.5">
                      Drużyna · Postacie ({save.unlockedFighters.length}/{FIGHTERS.length})
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setTab('friends')}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 border-2 border-slate-900 text-white text-xs font-extrabold rounded-lg inline-flex items-center gap-1.5 cursor-pointer shadow-[2px_2px_0px_#0f172a]"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Drużyna</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('collection')}
                      className="px-3.5 py-2 bg-white border-2 border-slate-900 text-slate-900 text-xs font-extrabold rounded-lg hover:bg-slate-100 cursor-pointer shadow-[2px_2px_0px_#0f172a]"
                    >
                      Postacie
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 4-column summary strip */}
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white border-2 border-slate-900 rounded-xl p-5 shadow-[3px_3px_0px_#0f172a]">
              <div>
                <div className="text-xs text-slate-500">Ogólne Koronki</div>
                <div className="text-xl font-bold font-mono-nums text-slate-900 mt-0.5 flex items-center gap-1.5">
                  <Crown className="w-5 h-5 text-amber-500" />
                  <span>{totalCrowns}</span>
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Monety</div>
                <div className="text-xl font-bold font-mono-nums text-slate-900 mt-0.5 flex items-center gap-1.5">
                  <SpinningCoinIcon size={18} />
                  <span>{save.coins}</span>
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Odblokowane postacie</div>
                <div className="text-xl font-bold font-mono-nums text-slate-900 mt-0.5">
                  {save.unlockedFighters.length} / {FIGHTERS.length}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Wygrane · Online</div>
                <div className="text-xl font-bold font-mono-nums text-slate-900 mt-0.5">
                  {save.wins} · {wsConnected ? `${onlineCount} os.` : '...'}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={save.settings}
        onUpdateSettings={handleUpdateSettings}
        onResetSettings={handleResetSettings}
        nickname={save.nickname}
        onChangeNickname={handleUpdateNickname}
        customTrackNames={customTrackNames}
        onUploadTrack={handleUploadCustomTrack}
        onClearTrack={handleClearCustomTrack}
        inBattle={arenaMode !== 'none'}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        adminSetupRequired={adminSetupRequired}
        currentSave={save}
        initialMode={authModalMode}
        prefillUsername={authPrefillUsername}
        recentUsernames={recentUsernames}
        onAuthenticated={handleAuthenticated}
      />

      {authUser && authToken && (
        <AccountModal
          open={accountModalOpen}
          onClose={() => setAccountModalOpen(false)}
          user={authUser}
          authToken={authToken}
          recentUsernames={recentUsernames}
          onTokenRotated={(newToken) => setAuthToken(newToken)}
          onSwitchAccount={handleSwitchAccount}
          onOpenAdminPanel={() => setAdminPanelOpen(true)}
          onLogout={handleLogout}
          onToast={pushToast}
        />
      )}

      {authUser?.isAdmin && authToken && (
        <AdminPanelModal
          open={adminPanelOpen}
          onClose={() => setAdminPanelOpen(false)}
          authToken={authToken}
          currentUsername={authUser.username}
          onOwnSaveUpdated={(nextSave) => {
            const normalized = normalizePlayerSave(nextSave);
            setSave(normalized);
            savePlayerSave(normalized);
          }}
          onServerConfigUpdated={(cfg) => setServerConfig(cfg)}
          onToast={pushToast}
        />
      )}

      {/* Toasts */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-3 rounded-xl border-2 shadow-md text-xs font-medium flex items-center justify-between gap-2 ${
              t.level === 'error'
                ? 'bg-red-50 border-red-400 text-red-900'
                : 'bg-white border-slate-900 text-slate-900'
            }`}
          >
            <span>{t.text}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label="Zamknij powiadomienie"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

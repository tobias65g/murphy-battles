import {
  ArenaMapDefinition,
  BATTLE_PASS_TIERS,
  BattlePassTier,
  BotDifficulty,
  CHEST_TYPES,
  ChestDefinition,
  EMOTES,
  EmoteDefinition,
  FIGHTERS,
  FighterDefinition,
  FighterRarity,
  FighterSkin,
  ItemRarity,
  MatchMutatorChoice,
  SKIN_RARITY_ORDER,
  WEAPONS,
  getEmoteById,
  getFighterById,
  getSkinForFighter,
  normalizeBotDifficulty,
  normalizeMutatorChoice,
} from '../shared/gameData';

export interface FriendEntry {
  playerId: string;
  nickname: string;
  friendCode: string;
  fighterId: string;
  skinId: string;
  wins: number;
  online: boolean;
  inMatch: boolean;
}

export type TeamMode = 'solo' | 'duo' | 'trio';

export interface GameSettings {
  theme: 'light' | 'dark';
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number; // 0..100
  sfxVolume: number; // 0..100
  slowedReverb: boolean;
  bassBoost: boolean;
  musicSpeed: number; // 70..125 (0.70x..1.25x tempo & pitch)
  musicReverb: number; // 0..100
  musicBass: number; // 0..100
  musicWarmth: number; // 0..100
  cameraShake: boolean;
  showDamageNumbers: boolean;
  showKillFeed: boolean;
  showNicknames: boolean;
  showMinimap: boolean;
  fighterHighlight: boolean;
  graphicsQuality: 'high' | 'medium' | 'low';
  touchMode: 'auto' | 'on' | 'off';
}

export const DEFAULT_SETTINGS: GameSettings = {
  theme: 'light',
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 72,
  sfxVolume: 80,
  slowedReverb: true,
  bassBoost: true,
  musicSpeed: 84,
  musicReverb: 62,
  musicBass: 55,
  musicWarmth: 60,
  cameraShake: true,
  showDamageNumbers: true,
  showKillFeed: true,
  showNicknames: true,
  showMinimap: true,
  fighterHighlight: true,
  graphicsQuality: 'high',
  touchMode: 'auto',
};

export interface PlayerSaveData {
  playerId: string;
  nickname: string;
  friendCode: string;
  coins: number;
  wins: number;
  worenWins: number;
  matchesPlayed: number;
  onlineMatchesPlayed: number;
  totalDamageDealt: number;
  chestsOpened: number;
  unlockedFighters: string[];
  unlockedSkins: Record<string, string[]>;
  equippedSkins: Record<string, string>;
  unlockedWeapons: string[];
  equippedWeapons: Record<string, string>;
  unlockedEmotes: string[];
  equippedEmoteId: string;
  doubleCoinMatches: number;
  crownShieldMatches: number;
  claimedPassTiers: number[];
  selectedFighterId: string;
  selectedMapId: ArenaMapDefinition['id'];
  selectedBotCount: number;
  selectedTeamMode: TeamMode;
  selectedBotDifficulty: BotDifficulty;
  selectedMutator: MatchMutatorChoice;
  fighterLevels: Record<string, number>;
  fighterCrowns: Record<string, number>;
  friendIds: string[];
  claimedQuests: string[];
  repeatableWinProgress: number;
  daily?: DailyQuestState;
  weekly?: WeeklyQuestState;
  settings: GameSettings;
  swappedWatermelonToRoyal?: boolean;
}

export interface DailyQuestState {
  dateKey: string;
  matchesPlayed: number;
  wins: number;
  damageDealt: number;
  chestsOpened: number;
  claimedIds: string[];
  bonusClaimed: boolean;
}

export interface DailyQuestDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  target: number;
  getProgress: (d: DailyQuestState) => number;
}

export const DAILY_BONUS_COINS = 120;

export function getTodayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMsUntilNextDailyReset(now = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, next.getTime() - now.getTime());
}

export function createFreshDailyState(dateKey = getTodayDateKey()): DailyQuestState {
  return {
    dateKey,
    matchesPlayed: 0,
    wins: 0,
    damageDealt: 0,
    chestsOpened: 0,
    claimedIds: [],
    bonusClaimed: false,
  };
}

const DAILY_QUEST_POOL: DailyQuestDef[] = [
  {
    id: 'd-play-2',
    title: 'Rozgrzewka na Przerwie',
    description: 'Rozegraj dzisiaj 2 bitwy na dowolnej arenie.',
    rewardCoins: 55,
    target: 2,
    getProgress: (d) => d.matchesPlayed,
  },
  {
    id: 'd-win-1',
    title: 'Szybkie Zwycięstwo',
    description: 'Wygraj dzisiaj 1 bitwę (z botami lub online).',
    rewardCoins: 75,
    target: 1,
    getProgress: (d) => d.wins,
  },
  {
    id: 'd-dmg-320',
    title: 'Atramentowy Szturm',
    description: 'Zadaj dzisiaj łącznie 320 obrażeń.',
    rewardCoins: 70,
    target: 320,
    getProgress: (d) => d.damageDealt,
  },
  {
    id: 'd-chest-1',
    title: 'Codzienna Śniadaniówka',
    description: 'Otwórz dzisiaj 1 skrzynkę Śniadaniówka Antek.',
    rewardCoins: 60,
    target: 1,
    getProgress: (d) => d.chestsOpened,
  },
  {
    id: 'd-play-3',
    title: 'Trzy Rundy w Zeszycie',
    description: 'Rozegraj dzisiaj 3 bitwy.',
    rewardCoins: 80,
    target: 3,
    getProgress: (d) => d.matchesPlayed,
  },
  {
    id: 'd-win-2',
    title: 'Podwójna Korona Dnia',
    description: 'Wygraj dzisiaj 2 bitwy na dowolnej mapie.',
    rewardCoins: 105,
    target: 2,
    getProgress: (d) => d.wins,
  },
  {
    id: 'd-dmg-600',
    title: 'Ogień na Kartce',
    description: 'Zadaj dzisiaj łącznie 600 obrażeń.',
    rewardCoins: 95,
    target: 600,
    getProgress: (d) => d.damageDealt,
  },
  {
    id: 'd-chest-2',
    title: 'Podwójny Otwieracz',
    description: 'Otwórz dzisiaj 2 skrzynki Śniadaniówka Antek.',
    rewardCoins: 85,
    target: 2,
    getProgress: (d) => d.chestsOpened,
  },
];

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getDailyQuestsForDate(dateKey = getTodayDateKey()): DailyQuestDef[] {
  const seed = hashDateKey(dateKey);
  const byCat = new Map<string, DailyQuestDef[]>();
  for (const q of DAILY_QUEST_POOL) {
    const cat = q.id.split('-')[1] || q.id;
    const arr = byCat.get(cat) || [];
    arr.push(q);
    byCat.set(cat, arr);
  }
  const cats = Array.from(byCat.keys());
  let s = seed || 1;
  const nextRand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s;
  };
  for (let i = cats.length - 1; i > 0; i--) {
    const j = nextRand() % (i + 1);
    const tmp = cats[i];
    cats[i] = cats[j];
    cats[j] = tmp;
  }
  return cats.slice(0, 3).map((cat) => {
    const arr = byCat.get(cat)!;
    return arr[nextRand() % arr.length];
  });
}

export function getActiveDailyState(save: PlayerSaveData, dateKey = getTodayDateKey()): DailyQuestState {
  if (save.daily && save.daily.dateKey === dateKey) return save.daily;
  return createFreshDailyState(dateKey);
}

export function incrementDailyProgress(
  save: PlayerSaveData,
  delta: Partial<Pick<DailyQuestState, 'matchesPlayed' | 'wins' | 'damageDealt' | 'chestsOpened'>>
): DailyQuestState {
  const cur = getActiveDailyState(save);
  return {
    ...cur,
    matchesPlayed: cur.matchesPlayed + (delta.matchesPlayed || 0),
    wins: cur.wins + (delta.wins || 0),
    damageDealt: cur.damageDealt + (delta.damageDealt || 0),
    chestsOpened: cur.chestsOpened + (delta.chestsOpened || 0),
  };
}

export function claimDailyQuest(save: PlayerSaveData, questId: string): PlayerSaveData | null {
  const dateKey = getTodayDateKey();
  const daily = getActiveDailyState(save, dateKey);
  const q = getDailyQuestsForDate(dateKey).find((item) => item.id === questId);
  if (!q) return null;
  if (daily.claimedIds.includes(questId)) return null;
  if (q.getProgress(daily) < q.target) return null;
  return {
    ...save,
    coins: save.coins + q.rewardCoins,
    daily: {
      ...daily,
      claimedIds: [...daily.claimedIds, questId],
    },
  };
}

export function claimDailyBonus(save: PlayerSaveData): PlayerSaveData | null {
  const dateKey = getTodayDateKey();
  const daily = getActiveDailyState(save, dateKey);
  if (daily.bonusClaimed) return null;
  const todays = getDailyQuestsForDate(dateKey);
  if (!todays.every((q) => daily.claimedIds.includes(q.id))) return null;
  return {
    ...save,
    coins: save.coins + DAILY_BONUS_COINS,
    daily: {
      ...daily,
      bonusClaimed: true,
    },
  };
}

export interface WeeklyQuestState {
  weekKey: string;
  matchesPlayed: number;
  wins: number;
  damageDealt: number;
  chestsOpened: number;
  claimedIds: string[];
  bonusClaimed: boolean;
}

export interface WeeklyQuestDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  target: number;
  getProgress: (w: WeeklyQuestState) => number;
}

export const WEEKLY_BONUS_COINS = 320;

export function getWeekKey(now = new Date()): string {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getMsUntilNextWeeklyReset(now = new Date()): number {
  const day = now.getDay(); // 0=Sun, 1=Mon
  const daysUntilMonday = day === 0 ? 1 : 8 - day;
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntilMonday, 0, 0, 0, 0);
  return Math.max(0, next.getTime() - now.getTime());
}

export function createFreshWeeklyState(weekKey = getWeekKey()): WeeklyQuestState {
  return {
    weekKey,
    matchesPlayed: 0,
    wins: 0,
    damageDealt: 0,
    chestsOpened: 0,
    claimedIds: [],
    bonusClaimed: false,
  };
}

const WEEKLY_QUEST_POOL: WeeklyQuestDef[] = [
  {
    id: 'w-play-10',
    title: 'Tydzień w Zeszycie',
    description: 'Rozegraj 10 bitew w tym tygodniu.',
    rewardCoins: 150,
    target: 10,
    getProgress: (w) => w.matchesPlayed,
  },
  {
    id: 'w-play-14',
    title: 'Maraton na Przerwach',
    description: 'Rozegraj 14 bitew na dowolnych mapach.',
    rewardCoins: 190,
    target: 14,
    getProgress: (w) => w.matchesPlayed,
  },
  {
    id: 'w-win-5',
    title: 'Pięć Wygranych Tygodnia',
    description: 'Wygraj 5 bitew (z botami lub online).',
    rewardCoins: 185,
    target: 5,
    getProgress: (w) => w.wins,
  },
  {
    id: 'w-win-8',
    title: 'Król Szkolnego Zeszytu',
    description: 'Wygraj 8 bitew w tym tygodniu.',
    rewardCoins: 245,
    target: 8,
    getProgress: (w) => w.wins,
  },
  {
    id: 'w-dmg-2200',
    title: 'Atramentowa Lawina',
    description: 'Zadaj łącznie 2 200 obrażeń w bitwach.',
    rewardCoins: 175,
    target: 2200,
    getProgress: (w) => w.damageDealt,
  },
  {
    id: 'w-dmg-3600',
    title: 'Burza w Piórniku',
    description: 'Zadaj łącznie 3 600 obrażeń w tym tygodniu.',
    rewardCoins: 230,
    target: 3600,
    getProgress: (w) => w.damageDealt,
  },
  {
    id: 'w-chest-4',
    title: 'Tygodniowy Zapasy Antka',
    description: 'Otwórz 4 skrzynki Śniadaniówka Antek.',
    rewardCoins: 165,
    target: 4,
    getProgress: (w) => w.chestsOpened,
  },
  {
    id: 'w-chest-6',
    title: 'Kolekcjoner Tygodnia',
    description: 'Otwórz 6 skrzynek Śniadaniówka Antek.',
    rewardCoins: 215,
    target: 6,
    getProgress: (w) => w.chestsOpened,
  },
];

export function getWeeklyQuestsForWeek(weekKey = getWeekKey()): WeeklyQuestDef[] {
  const seed = hashDateKey(`weekly-${weekKey}`);
  const byCat = new Map<string, WeeklyQuestDef[]>();
  for (const q of WEEKLY_QUEST_POOL) {
    const cat = q.id.split('-')[1] || q.id;
    const arr = byCat.get(cat) || [];
    arr.push(q);
    byCat.set(cat, arr);
  }
  const cats = Array.from(byCat.keys());
  let s = seed || 7;
  const nextRand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s;
  };
  return cats.slice(0, 4).map((cat) => {
    const arr = byCat.get(cat)!;
    return arr[nextRand() % arr.length];
  });
}

export function getActiveWeeklyState(save: PlayerSaveData, weekKey = getWeekKey()): WeeklyQuestState {
  if (save.weekly && save.weekly.weekKey === weekKey) return save.weekly;
  return createFreshWeeklyState(weekKey);
}

export function incrementWeeklyProgress(
  save: PlayerSaveData,
  delta: Partial<Pick<WeeklyQuestState, 'matchesPlayed' | 'wins' | 'damageDealt' | 'chestsOpened'>>
): WeeklyQuestState {
  const cur = getActiveWeeklyState(save);
  return {
    ...cur,
    matchesPlayed: cur.matchesPlayed + (delta.matchesPlayed || 0),
    wins: cur.wins + (delta.wins || 0),
    damageDealt: cur.damageDealt + (delta.damageDealt || 0),
    chestsOpened: cur.chestsOpened + (delta.chestsOpened || 0),
  };
}

export function claimWeeklyQuest(save: PlayerSaveData, questId: string): PlayerSaveData | null {
  const weekKey = getWeekKey();
  const weekly = getActiveWeeklyState(save, weekKey);
  const q = getWeeklyQuestsForWeek(weekKey).find((item) => item.id === questId);
  if (!q) return null;
  if (weekly.claimedIds.includes(questId)) return null;
  if (q.getProgress(weekly) < q.target) return null;
  return {
    ...save,
    coins: save.coins + q.rewardCoins,
    weekly: {
      ...weekly,
      claimedIds: [...weekly.claimedIds, questId],
    },
  };
}

export function claimWeeklyBonus(save: PlayerSaveData): PlayerSaveData | null {
  const weekKey = getWeekKey();
  const weekly = getActiveWeeklyState(save, weekKey);
  if (weekly.bonusClaimed) return null;
  const weekQuests = getWeeklyQuestsForWeek(weekKey);
  if (!weekQuests.every((q) => weekly.claimedIds.includes(q.id))) return null;
  return {
    ...save,
    coins: save.coins + WEEKLY_BONUS_COINS,
    weekly: {
      ...weekly,
      bonusClaimed: true,
    },
  };
}

export function getClaimableQuestCount(save: PlayerSaveData): number {
  const staticCount = QUESTS.filter((q) => {
    const done = q.getProgress(save) >= q.target;
    return done && (q.repeatable || !save.claimedQuests.includes(q.id));
  }).length;
  const dateKey = getTodayDateKey();
  const daily = getActiveDailyState(save, dateKey);
  const todays = getDailyQuestsForDate(dateKey);
  const dailyCount = todays.filter(
    (q) => !daily.claimedIds.includes(q.id) && q.getProgress(daily) >= q.target
  ).length;
  const dailyBonusReady =
    !daily.bonusClaimed && todays.every((q) => daily.claimedIds.includes(q.id)) ? 1 : 0;

  const weekKey = getWeekKey();
  const weekly = getActiveWeeklyState(save, weekKey);
  const weekQuests = getWeeklyQuestsForWeek(weekKey);
  const weeklyCount = weekQuests.filter(
    (q) => !weekly.claimedIds.includes(q.id) && q.getProgress(weekly) >= q.target
  ).length;
  const weeklyBonusReady =
    !weekly.bonusClaimed && weekQuests.every((q) => weekly.claimedIds.includes(q.id)) ? 1 : 0;

  return staticCount + dailyCount + dailyBonusReady + weeklyCount + weeklyBonusReady;
}

export interface QuestDefinition {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  target: number;
  repeatable?: boolean;
  getProgress: (save: PlayerSaveData) => number;
}

export const QUESTS: QuestDefinition[] = [
  {
    id: 'q-repeat-wins',
    title: 'Powtarzalne: Seria 3 Zwycięstw',
    description: 'Wygraj 3 dowolne bitwy, aby stale zbierać monety na skrzynki!',
    rewardCoins: 65,
    target: 3,
    repeatable: true,
    getProgress: (s) => s.repeatableWinProgress,
  },
];

export interface ChestRewardResult {
  chest: ChestDefinition;
  kind: 'fighter' | 'skin' | 'emote' | 'crown-pack' | 'snack-coins' | 'coin-booster' | 'crown-shield';
  fighter?: FighterDefinition;
  skin?: FighterSkin;
  emote?: EmoteDefinition;
  crownCount?: number;
  snackCoins?: number;
  boosterMatches?: number;
  shieldMatches?: number;
  isDuplicate: boolean;
  bonusCoins: number;
  newLevel?: number;
}

const STORAGE_KEY = 'bitwa_w_zeszycie_save_v3';

function randomTag(len = 4): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function normalizeSettings(raw?: Partial<GameSettings> | null): GameSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  return {
    theme: raw.theme === 'dark' ? 'dark' : 'light',
    musicEnabled: typeof raw.musicEnabled === 'boolean' ? raw.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
    sfxEnabled: typeof raw.sfxEnabled === 'boolean' ? raw.sfxEnabled : DEFAULT_SETTINGS.sfxEnabled,
    musicVolume:
      typeof raw.musicVolume === 'number' && Number.isFinite(raw.musicVolume)
        ? Math.max(0, Math.min(100, Math.round(raw.musicVolume)))
        : DEFAULT_SETTINGS.musicVolume,
    sfxVolume:
      typeof raw.sfxVolume === 'number' && Number.isFinite(raw.sfxVolume)
        ? Math.max(0, Math.min(100, Math.round(raw.sfxVolume)))
        : DEFAULT_SETTINGS.sfxVolume,
    slowedReverb:
      typeof raw.slowedReverb === 'boolean' ? raw.slowedReverb : DEFAULT_SETTINGS.slowedReverb,
    bassBoost:
      typeof raw.bassBoost === 'boolean' ? raw.bassBoost : DEFAULT_SETTINGS.bassBoost,
    musicSpeed:
      typeof raw.musicSpeed === 'number' && Number.isFinite(raw.musicSpeed)
        ? Math.max(70, Math.min(125, Math.round(raw.musicSpeed)))
        : raw.slowedReverb === false
          ? 100
          : DEFAULT_SETTINGS.musicSpeed,
    musicReverb:
      typeof raw.musicReverb === 'number' && Number.isFinite(raw.musicReverb)
        ? Math.max(0, Math.min(100, Math.round(raw.musicReverb)))
        : raw.slowedReverb === false
          ? 12
          : DEFAULT_SETTINGS.musicReverb,
    musicBass:
      typeof raw.musicBass === 'number' && Number.isFinite(raw.musicBass)
        ? Math.max(0, Math.min(100, Math.round(raw.musicBass)))
        : raw.bassBoost === false
          ? 0
          : DEFAULT_SETTINGS.musicBass,
    musicWarmth:
      typeof raw.musicWarmth === 'number' && Number.isFinite(raw.musicWarmth)
        ? Math.max(0, Math.min(100, Math.round(raw.musicWarmth)))
        : raw.slowedReverb === false
          ? 10
          : DEFAULT_SETTINGS.musicWarmth,
    cameraShake: typeof raw.cameraShake === 'boolean' ? raw.cameraShake : DEFAULT_SETTINGS.cameraShake,
    showDamageNumbers:
      typeof raw.showDamageNumbers === 'boolean' ? raw.showDamageNumbers : DEFAULT_SETTINGS.showDamageNumbers,
    showKillFeed: typeof raw.showKillFeed === 'boolean' ? raw.showKillFeed : DEFAULT_SETTINGS.showKillFeed,
    showNicknames: typeof raw.showNicknames === 'boolean' ? raw.showNicknames : DEFAULT_SETTINGS.showNicknames,
    showMinimap: typeof raw.showMinimap === 'boolean' ? raw.showMinimap : DEFAULT_SETTINGS.showMinimap,
    fighterHighlight:
      typeof raw.fighterHighlight === 'boolean' ? raw.fighterHighlight : DEFAULT_SETTINGS.fighterHighlight,
    graphicsQuality:
      raw.graphicsQuality === 'low' || raw.graphicsQuality === 'medium' || raw.graphicsQuality === 'high'
        ? raw.graphicsQuality
        : DEFAULT_SETTINGS.graphicsQuality,
    touchMode:
      raw.touchMode === 'on' || raw.touchMode === 'off' || raw.touchMode === 'auto'
        ? raw.touchMode
        : DEFAULT_SETTINGS.touchMode,
  };
}

export const SKIN_ID_MIGRATION: Record<string, string> = {
  'woren-pink': 'woren-cinnamon',
  'woren-frostbite': 'woren-caramel',
  'murphy-o-gold': 'murphy-o-shogun',
  'murphy-o-pharaoh': 'murphy-o-shogun',
  'murphy-o-neon': 'murphy-o-pineapple',
  'murphy-o-crimson': 'murphy-o-tiger',
  'murphy-o-sorbet': 'murphy-o-coconut',
  'murphy-jr-cyber': 'murphy-jr-bee',
  'murphy-jr-mythic': 'murphy-jr-ghost',
  'carlos-gold': 'carlos-potion',
  'carlos-blue': 'carlos-ketchup',
  'carlos-lava': 'carlos-mustard',
  'claytom-rainbow': 'claytom-hazard',
  'claytom-magma': 'claytom-thunder',
  'claytom-frost': 'claytom-marble',
  'liner-laser': 'liner-tailor',
  'liner-crimson': 'liner-ruby',
  'liner-neon': 'liner-cork',
  'liner-mythic': 'liner-blueprint',
  'ekierka-gold': 'ekierka-origami',
  'doublemark-cyber': 'doublemark-zebra',
  'circle-samurai': 'circle-vampire',
  'circle-gold': 'circle-moon',
  'circle-frost': 'circle-copper',
  'kregielon-inferno': 'kregielon-pumpkin',
  'kregielon-gold': 'kregielon-moss',
  'admiros-gold': 'admiros-wizard',
  'admiros-flame': 'admiros-lumber',
  'admiros-cyber': 'admiros-chef',
  'takis-gold': 'takis-nacho',
  'takis-volcano': 'takis-cherry',
  'klucz-ruby': 'klucz-sapphire',
  'marchew-galaxy': 'marchew-soup',
  'mysi-sakura': 'mysi-lotus',
  'mysi-gold': 'mysi-gold-ronin',
  'mysi-frost': 'mysi-emerald',
  'mysi-pink': 'mysi-emerald',
  'mysi-breeze': 'default',
  'mysi-cheese': 'mysi-emerald',
  'mysi-mecha': 'mysi-amethyst',
  'mysi-shadow': 'mysi-amethyst',
};

const DOUBLEMARK_GRANT_NICK = 'tobias65g';
const DOUBLEMARK_GRANT_PLAYER_ID = 'p-mxotx5fb-b6f79';

export function applyAccountGrants(save: PlayerSaveData): PlayerSaveData {
  const nick = (save.nickname || '').trim().toLowerCase();
  if (nick !== DOUBLEMARK_GRANT_NICK && save.playerId !== DOUBLEMARK_GRANT_PLAYER_ID) {
    return save;
  }
  const allDmSkins = getFighterById('doublemark').skins.map((s) => s.id);
  const currentDmSkins = Array.isArray(save.unlockedSkins.doublemark)
    ? save.unlockedSkins.doublemark
    : [];
  const mergedDmSkins = Array.from(new Set([...currentDmSkins, ...allDmSkins]));
  const hasFighter = save.unlockedFighters.includes('doublemark');
  if (hasFighter && mergedDmSkins.length === currentDmSkins.length) {
    return save;
  }
  return {
    ...save,
    unlockedFighters: hasFighter ? save.unlockedFighters : [...save.unlockedFighters, 'doublemark'],
    unlockedSkins: {
      ...save.unlockedSkins,
      doublemark: mergedDmSkins,
    },
    equippedSkins: {
      ...save.equippedSkins,
      doublemark: save.equippedSkins.doublemark || 'default',
    },
  };
}

export function loadPlayerSave(): PlayerSaveData {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('bitwa_w_zeszycie_save_v2') ||
      localStorage.getItem('bitwa_w_zeszycie_save_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
      if (parsed && parsed.playerId) {
        const unlocked = Array.isArray(parsed.unlockedFighters) ? [...parsed.unlockedFighters] : [];
        if (!unlocked.includes('woren')) unlocked.unshift('woren');
        const rawUnlockedSkins = parsed.unlockedSkins || {};
        const unlockedSkins: Record<string, string[]> = {};
        for (const [fId, list] of Object.entries(rawUnlockedSkins)) {
          if (!Array.isArray(list)) continue;
          const validIds = new Set(getFighterById(fId).skins.map((s) => s.id));
          const migrated = list
            .map((sid) => SKIN_ID_MIGRATION[sid] || sid)
            .filter((sid) => validIds.has(sid));
          unlockedSkins[fId] = Array.from(new Set(migrated));
        }
        if (!unlockedSkins.woren || unlockedSkins.woren.length === 0) unlockedSkins.woren = ['default'];
        const rawEquippedSkins = parsed.equippedSkins || {};
        const equippedSkins: Record<string, string> = {};
        for (const [fId, sid] of Object.entries(rawEquippedSkins)) {
          const validIds = new Set(getFighterById(fId).skins.map((s) => s.id));
          const mapped = SKIN_ID_MIGRATION[sid] || sid;
          equippedSkins[fId] = validIds.has(mapped) ? mapped : 'default';
        }
        if (!equippedSkins.woren) equippedSkins.woren = 'default';
        const needsWatermelonSwap = !parsed.swappedWatermelonToRoyal;
        if (needsWatermelonSwap) {
          const dmOwned = unlockedSkins.doublemark;
          if (
            Array.isArray(dmOwned) &&
            dmOwned.includes('doublemark-watermelon') &&
            !dmOwned.includes('doublemark-royal')
          ) {
            unlockedSkins.doublemark = Array.from(
              new Set(dmOwned.map((sid) => (sid === 'doublemark-watermelon' ? 'doublemark-royal' : sid)))
            );
            if (equippedSkins.doublemark === 'doublemark-watermelon') {
              equippedSkins.doublemark = 'doublemark-royal';
            }
          } else if (
            equippedSkins.doublemark === 'doublemark-watermelon' &&
            Array.isArray(dmOwned) &&
            dmOwned.includes('doublemark-royal')
          ) {
            equippedSkins.doublemark = 'doublemark-royal';
          }
        }
        const fighterLevels = { ...(parsed.fighterLevels || {}) };
        if (!fighterLevels.woren) fighterLevels.woren = 1;
        const unlockedWeapons =
          Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
            ? parsed.unlockedWeapons
            : ['olowek-hb'];
        const unlockedEmotes =
          Array.isArray(parsed.unlockedEmotes) && parsed.unlockedEmotes.length > 0
            ? [...parsed.unlockedEmotes]
            : ['gg-antek'];
        if (!unlockedEmotes.includes('gg-antek')) unlockedEmotes.unshift('gg-antek');

        const loaded: PlayerSaveData = {
          playerId: parsed.playerId,
          nickname: parsed.nickname || `Uczeń_${randomTag(3)}`,
          friendCode: parsed.friendCode || `ANTEK-${randomTag(4)}`,
          coins: typeof parsed.coins === 'number' ? parsed.coins : 240,
          wins: parsed.wins || 0,
          worenWins: parsed.worenWins || 0,
          matchesPlayed: parsed.matchesPlayed || 0,
          onlineMatchesPlayed: parsed.onlineMatchesPlayed || 0,
          totalDamageDealt: parsed.totalDamageDealt || 0,
          chestsOpened: parsed.chestsOpened || 0,
          unlockedFighters: unlocked,
          unlockedSkins,
          equippedSkins,
          unlockedWeapons,
          equippedWeapons: parsed.equippedWeapons || { woren: 'olowek-hb' },
          unlockedEmotes,
          equippedEmoteId:
            parsed.equippedEmoteId && unlockedEmotes.includes(parsed.equippedEmoteId)
              ? parsed.equippedEmoteId
              : 'gg-antek',
          doubleCoinMatches:
            typeof parsed.doubleCoinMatches === 'number' ? Math.max(0, Math.floor(parsed.doubleCoinMatches)) : 0,
          crownShieldMatches:
            typeof parsed.crownShieldMatches === 'number' ? Math.max(0, Math.floor(parsed.crownShieldMatches)) : 0,
          claimedPassTiers: Array.isArray(parsed.claimedPassTiers) ? parsed.claimedPassTiers : [],
          selectedFighterId:
            parsed.selectedFighterId && unlocked.includes(parsed.selectedFighterId)
              ? parsed.selectedFighterId
              : 'woren',
          selectedMapId: parsed.selectedMapId || 'zeszyt',
          selectedBotCount:
            typeof parsed.selectedBotCount === 'number'
              ? Math.max(2, Math.min(10, parsed.selectedBotCount))
              : 4,
          selectedTeamMode:
            parsed.selectedTeamMode === 'duo' || parsed.selectedTeamMode === 'trio'
              ? parsed.selectedTeamMode
              : 'solo',
          selectedBotDifficulty: normalizeBotDifficulty(parsed.selectedBotDifficulty),
          selectedMutator: normalizeMutatorChoice(parsed.selectedMutator),
          fighterLevels,
          fighterCrowns:
            parsed.fighterCrowns && typeof parsed.fighterCrowns === 'object' ? { ...parsed.fighterCrowns } : {},
          friendIds: Array.isArray(parsed.friendIds) ? parsed.friendIds : [],
          claimedQuests: Array.isArray(parsed.claimedQuests) ? parsed.claimedQuests : [],
          repeatableWinProgress: parsed.repeatableWinProgress || 0,
          daily:
            parsed.daily && parsed.daily.dateKey === getTodayDateKey()
              ? {
                  dateKey: parsed.daily.dateKey,
                  matchesPlayed: Math.max(0, parsed.daily.matchesPlayed || 0),
                  wins: Math.max(0, parsed.daily.wins || 0),
                  damageDealt: Math.max(0, parsed.daily.damageDealt || 0),
                  chestsOpened: Math.max(0, parsed.daily.chestsOpened || 0),
                  claimedIds: Array.isArray(parsed.daily.claimedIds) ? parsed.daily.claimedIds : [],
                  bonusClaimed: Boolean(parsed.daily.bonusClaimed),
                }
              : createFreshDailyState(),
          weekly:
            parsed.weekly && parsed.weekly.weekKey === getWeekKey()
              ? {
                  weekKey: parsed.weekly.weekKey,
                  matchesPlayed: Math.max(0, parsed.weekly.matchesPlayed || 0),
                  wins: Math.max(0, parsed.weekly.wins || 0),
                  damageDealt: Math.max(0, parsed.weekly.damageDealt || 0),
                  chestsOpened: Math.max(0, parsed.weekly.chestsOpened || 0),
                  claimedIds: Array.isArray(parsed.weekly.claimedIds) ? parsed.weekly.claimedIds : [],
                  bonusClaimed: Boolean(parsed.weekly.bonusClaimed),
                }
              : createFreshWeeklyState(),
          settings: normalizeSettings(parsed.settings),
          swappedWatermelonToRoyal: true,
        };
        const granted = applyAccountGrants(loaded);
        if (needsWatermelonSwap || granted !== loaded) {
          savePlayerSave(granted);
        }
        return granted;
      }
    }
  } catch {
    // fallback
  }

  const fresh: PlayerSaveData = {
    playerId: `p-${Date.now().toString(36)}-${randomTag(5).toLowerCase()}`,
    nickname: `Uczeń_${randomTag(3)}`,
    friendCode: `ANTEK-${randomTag(4)}`,
    coins: 240,
    wins: 0,
    worenWins: 0,
    matchesPlayed: 0,
    onlineMatchesPlayed: 0,
    totalDamageDealt: 0,
    chestsOpened: 0,
    unlockedFighters: ['woren'],
    unlockedSkins: { woren: ['default'] },
    equippedSkins: { woren: 'default' },
    unlockedWeapons: ['olowek-hb'],
    equippedWeapons: { woren: 'olowek-hb' },
    unlockedEmotes: ['gg-antek'],
    equippedEmoteId: 'gg-antek',
    doubleCoinMatches: 0,
    crownShieldMatches: 0,
    claimedPassTiers: [],
    selectedFighterId: 'woren',
    selectedMapId: 'zeszyt',
    selectedBotCount: 4,
    selectedTeamMode: 'solo',
    selectedBotDifficulty: 'normal',
    selectedMutator: 'random',
    fighterLevels: { woren: 1 },
    fighterCrowns: { woren: 0 },
    friendIds: [],
    claimedQuests: [],
    repeatableWinProgress: 0,
    daily: createFreshDailyState(),
    weekly: createFreshWeeklyState(),
    settings: { ...DEFAULT_SETTINGS },
    swappedWatermelonToRoyal: true,
  };
  savePlayerSave(fresh);
  return fresh;
}

export function getTotalCrowns(save: PlayerSaveData): number {
  return Object.values(save.fighterCrowns || {}).reduce((sum, val) => sum + Math.max(0, val || 0), 0);
}

export function calculateCrownDelta(
  won: boolean,
  placement: number | null | undefined,
  totalFighters: number,
  currentCrowns: number
): number {
  const safeTotal = Math.max(2, Math.floor(totalFighters || 2));
  const safeCrowns = Math.max(0, Math.floor(currentCrowns || 0));
  if (won || placement === 1) return 12;
  if (safeTotal >= 4 && placement === 2) return 6;
  if (safeTotal >= 6 && placement === 3) return 3;
  if (safeTotal >= 8 && placement === 4) return 1;
  if (safeCrowns <= 0) return 0;

  const safePlace = Math.max(2, Math.min(safeTotal, Math.floor(placement || safeTotal)));
  const isLast = safePlace >= safeTotal;
  const isBottomHalf = safePlace > Math.ceil(safeTotal / 2);

  let loss = 0;
  if (safeCrowns < 15) {
    loss = isLast ? 2 : isBottomHalf ? 1 : 0;
  } else if (safeCrowns < 65) {
    loss = isLast ? 3 : isBottomHalf ? 2 : 1;
  } else if (safeCrowns < 150) {
    loss = isLast ? 5 : isBottomHalf ? 3 : 2;
  } else {
    loss = isLast ? 6 : isBottomHalf ? 4 : 3;
  }

  return loss > 0 ? -Math.min(safeCrowns, loss) : 0;
}

export function savePlayerSave(data: PlayerSaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function normalizePlayerSave(raw: Partial<PlayerSaveData> | null | undefined): PlayerSaveData {
  if (!raw || typeof raw !== 'object') return loadPlayerSave();
  const base = loadPlayerSave();
  const unlockedFighters = Array.isArray(raw.unlockedFighters) && raw.unlockedFighters.length > 0
    ? Array.from(new Set(raw.unlockedFighters))
    : base.unlockedFighters;
  if (!unlockedFighters.includes('woren')) unlockedFighters.unshift('woren');
  const merged: PlayerSaveData = {
    ...base,
    ...raw,
    playerId: typeof raw.playerId === 'string' && raw.playerId ? raw.playerId : base.playerId,
    nickname: typeof raw.nickname === 'string' && raw.nickname ? raw.nickname : base.nickname,
    coins: typeof raw.coins === 'number' && Number.isFinite(raw.coins) ? Math.max(0, Math.floor(raw.coins)) : base.coins,
    unlockedFighters,
    unlockedSkins: raw.unlockedSkins && typeof raw.unlockedSkins === 'object' ? { ...raw.unlockedSkins } : base.unlockedSkins,
    equippedSkins: raw.equippedSkins && typeof raw.equippedSkins === 'object' ? { ...raw.equippedSkins } : base.equippedSkins,
    unlockedWeapons: Array.isArray(raw.unlockedWeapons) && raw.unlockedWeapons.length > 0 ? raw.unlockedWeapons : base.unlockedWeapons,
    equippedWeapons: raw.equippedWeapons && typeof raw.equippedWeapons === 'object' ? { ...raw.equippedWeapons } : base.equippedWeapons,
    unlockedEmotes: Array.isArray(raw.unlockedEmotes) && raw.unlockedEmotes.length > 0 ? raw.unlockedEmotes : base.unlockedEmotes,
    fighterLevels: raw.fighterLevels && typeof raw.fighterLevels === 'object' ? { ...raw.fighterLevels } : base.fighterLevels,
    fighterCrowns: raw.fighterCrowns && typeof raw.fighterCrowns === 'object' ? { ...raw.fighterCrowns } : base.fighterCrowns,
    daily: raw.daily && raw.daily.dateKey === getTodayDateKey() ? raw.daily : createFreshDailyState(),
    weekly: raw.weekly && raw.weekly.weekKey === getWeekKey() ? raw.weekly : createFreshWeeklyState(),
    settings: normalizeSettings(raw.settings || base.settings),
    swappedWatermelonToRoyal: true,
  };
  return applyAccountGrants(merged);
}

export function getUpgradeCost(level: number): number {
  return 75 + level * 55;
}

export function upgradeFighter(save: PlayerSaveData, fighterId: string): PlayerSaveData | null {
  if (!save.unlockedFighters.includes(fighterId)) return null;
  const currentLevel = save.fighterLevels[fighterId] || 1;
  if (currentLevel >= 10) return null;
  const cost = getUpgradeCost(currentLevel);
  if (save.coins < cost) return null;

  return {
    ...save,
    coins: save.coins - cost,
    fighterLevels: {
      ...save.fighterLevels,
      [fighterId]: currentLevel + 1,
    },
  };
}

export function buyOrEquipWeapon(
  save: PlayerSaveData,
  fighterId: string,
  weaponId: string
): PlayerSaveData | null {
  const weapon = WEAPONS.find((w) => w.id === weaponId);
  if (!weapon) return null;
  const isOwned = save.unlockedWeapons.includes(weaponId);

  if (!isOwned) {
    if (save.coins < weapon.cost) return null;
    return {
      ...save,
      coins: save.coins - weapon.cost,
      unlockedWeapons: [...save.unlockedWeapons, weaponId],
      equippedWeapons: {
        ...save.equippedWeapons,
        [fighterId]: weaponId,
      },
    };
  }

  return {
    ...save,
    equippedWeapons: {
      ...save.equippedWeapons,
      [fighterId]: weaponId,
    },
  };
}

export function claimQuest(save: PlayerSaveData, questId: string): PlayerSaveData | null {
  const q = QUESTS.find((item) => item.id === questId);
  if (!q) return null;
  const progress = q.getProgress(save);
  if (progress < q.target) return null;

  if (q.repeatable) {
    return {
      ...save,
      coins: save.coins + q.rewardCoins,
      repeatableWinProgress: Math.max(0, save.repeatableWinProgress - q.target),
    };
  }

  if (save.claimedQuests.includes(questId)) return null;
  return {
    ...save,
    coins: save.coins + q.rewardCoins,
    claimedQuests: [...save.claimedQuests, questId],
  };
}

export function claimBattlePassTier(
  save: PlayerSaveData,
  tierNumber: number
): { nextSave: PlayerSaveData; tier: BattlePassTier; chestReward?: ChestRewardResult; message: string } | null {
  const tier = BATTLE_PASS_TIERS.find((t) => t.tier === tierNumber);
  if (!tier) return null;
  if (save.claimedPassTiers.includes(tierNumber)) return null;
  if (getTotalCrowns(save) < tier.requiredCrowns) return null;

  let nextSave: PlayerSaveData = {
    ...save,
    claimedPassTiers: [...save.claimedPassTiers, tierNumber],
  };
  let chestReward: ChestRewardResult | undefined;
  let message = `Odebrano próg #${tier.tier}: ${tier.title}!`;

  if (tier.rewardType === 'coins') {
    const amt = tier.amount || 80;
    nextSave = { ...nextSave, coins: nextSave.coins + amt };
    message = `Odebrano +${amt} monet z Karnetu Koronek!`;
  } else if (tier.rewardType === 'emote' && tier.emoteId) {
    const em = getEmoteById(tier.emoteId);
    const already = nextSave.unlockedEmotes.includes(em.id);
    if (already) {
      nextSave = { ...nextSave, coins: nextSave.coins + 75 };
      message = `Masz już emotkę ${em.name} — otrzymujesz +75 monet!`;
    } else {
      nextSave = {
        ...nextSave,
        unlockedEmotes: [...nextSave.unlockedEmotes, em.id],
        equippedEmoteId: em.id,
      };
      message = `Odblokowano emotkę: ${em.name}!`;
    }
  } else if (tier.rewardType === 'skin' && tier.fighterId && tier.skinId) {
    const skin = getSkinForFighter(tier.fighterId, tier.skinId);
    const owned = nextSave.unlockedSkins[tier.fighterId] || [];
    if (owned.includes(skin.id)) {
      nextSave = { ...nextSave, coins: nextSave.coins + 110 };
      message = `Masz już skin ${skin.name} — otrzymujesz +110 monet!`;
    } else {
      nextSave = {
        ...nextSave,
        unlockedSkins: {
          ...nextSave.unlockedSkins,
          [tier.fighterId]: [...owned, skin.id],
        },
      };
      message = `Odblokowano skin ${skin.name} (${getFighterById(tier.fighterId).name})!`;
    }
  } else if (tier.rewardType === 'fighter' && tier.fighterId) {
    const f = getFighterById(tier.fighterId);
    if (nextSave.unlockedFighters.includes(f.id)) {
      nextSave = { ...nextSave, coins: nextSave.coins + 220 };
      message = `Masz już postać ${f.name} — otrzymujesz +220 monet!`;
    } else {
      nextSave = {
        ...nextSave,
        unlockedFighters: [...nextSave.unlockedFighters, f.id],
        unlockedSkins: {
          ...nextSave.unlockedSkins,
          [f.id]: Array.from(new Set([...(nextSave.unlockedSkins[f.id] || []), 'default'])),
        },
        equippedSkins: { ...nextSave.equippedSkins, [f.id]: 'default' },
        fighterLevels: { ...nextSave.fighterLevels, [f.id]: 1 },
        selectedFighterId: f.id,
      };
      message = `Odblokowano postać (${f.rarity}): ${f.name}!`;
    }
  } else if (tier.rewardType === 'chest' && tier.chestId) {
    const rolled = rollAntekLunchbox(nextSave, tier.chestId, true);
    if (rolled) {
      nextSave = rolled.nextSave;
      chestReward = rolled.reward;
      message = `Otwarto darmową skrzynkę z Karnetu Koronek!`;
    }
  }

  return { nextSave, tier, chestReward, message };
}

function pickWeightedRarity(weights: ChestDefinition['weights']): FighterRarity {
  const entries: [FighterRarity, number][] = [
    ['Zwykły', weights.Zwykły],
    ['Rzadki', weights.Rzadki],
    ['Bardzo Rzadki', weights['Bardzo Rzadki']],
    ['Epicki', weights.Epicki],
    ['Legendarny', weights.Legendarny],
  ];
  const total = entries.reduce((acc, [, w]) => acc + w, 0);
  let r = Math.random() * total;
  for (const [rarity, weight] of entries) {
    r -= weight;
    if (r <= 0) return rarity;
  }
  return 'Rzadki';
}

function pickWeightedSkinRarity(weights: Record<ItemRarity, number>): ItemRarity {
  const total = SKIN_RARITY_ORDER.reduce((acc, rarity) => acc + (weights[rarity] || 0), 0);
  if (total <= 0) return 'Rzadki';
  let r = Math.random() * total;
  for (const rarity of SKIN_RARITY_ORDER) {
    r -= weights[rarity] || 0;
    if (r <= 0) return rarity;
  }
  return 'Rzadki';
}

let recentSkinDropFighters: string[] = [];
let recentSkinDropIds: string[] = [];

function pickDropKind(chest: ChestDefinition): ChestRewardResult['kind'] {
  const d = chest.dropRates;
  const total = d.fighter + d.skin + d.emote + d.crownPack + d.snackCoins + d.coinBooster + d.crownShield;
  let r = Math.random() * total;
  if ((r -= d.fighter) < 0) return 'fighter';
  if ((r -= d.skin) < 0) return 'skin';
  if ((r -= d.emote) < 0) return 'emote';
  if ((r -= d.crownPack) < 0) return 'crown-pack';
  if ((r -= d.coinBooster) < 0) return 'coin-booster';
  if ((r -= d.crownShield) < 0) return 'crown-shield';
  return 'snack-coins';
}

export function rollAntekLunchbox(
  save: PlayerSaveData,
  chestId: ChestDefinition['id'],
  freeRoll = false
): { nextSave: PlayerSaveData; reward: ChestRewardResult } | null {
  const chest = CHEST_TYPES.find((c) => c.id === chestId);
  if (!chest) return null;
  const spend = freeRoll ? 0 : chest.cost;
  if (save.coins < spend) return null;

  const dropKind = pickDropKind(chest);
  const targetRarity = pickWeightedRarity(chest.weights);

  if (dropKind === 'fighter') {
    const candidates = FIGHTERS.filter((f) => f.rarity === targetRarity);
    const pool = candidates.length > 0 ? candidates : FIGHTERS;
    const unowned = pool.filter((f) => !save.unlockedFighters.includes(f.id));
    const chosen =
      unowned.length > 0 && Math.random() < 0.4
        ? unowned[Math.floor(Math.random() * unowned.length)]
        : pool[Math.floor(Math.random() * pool.length)];

    const isDuplicate = save.unlockedFighters.includes(chosen.id);
    const unlockedFighters = isDuplicate ? save.unlockedFighters : [...save.unlockedFighters, chosen.id];
    const existingSkins = save.unlockedSkins[chosen.id] || ['default'];
    const unlockedSkins = {
      ...save.unlockedSkins,
      [chosen.id]: existingSkins.includes('default') ? existingSkins : ['default', ...existingSkins],
    };
    const equippedSkins = {
      ...save.equippedSkins,
      [chosen.id]: save.equippedSkins[chosen.id] || 'default',
    };
    const currentLv = save.fighterLevels[chosen.id] || 1;
    const newLevel = isDuplicate ? Math.min(10, currentLv + 1) : 1;
    const bonusCoins = isDuplicate ? Math.round(chest.cost * 0.35) : 0;

    const nextSave: PlayerSaveData = {
      ...save,
      coins: save.coins - spend + bonusCoins,
      chestsOpened: save.chestsOpened + 1,
      daily: incrementDailyProgress(save, { chestsOpened: 1 }),
      weekly: incrementWeeklyProgress(save, { chestsOpened: 1 }),
      unlockedFighters,
      unlockedSkins,
      equippedSkins,
      selectedFighterId: isDuplicate ? save.selectedFighterId : chosen.id,
      fighterLevels: {
        ...save.fighterLevels,
        [chosen.id]: newLevel,
      },
    };

    return {
      nextSave,
      reward: {
        chest,
        kind: 'fighter',
        fighter: chosen,
        skin: chosen.skins[0],
        isDuplicate,
        bonusCoins,
        newLevel,
      },
    };
  }

  if (dropKind === 'emote') {
    const rarityEmotes = EMOTES.filter((e) => e.rarity === targetRarity);
    const pool = rarityEmotes.length > 0 ? rarityEmotes : EMOTES;
    const unowned = pool.filter((e) => !save.unlockedEmotes.includes(e.id));
    const chosen =
      unowned.length > 0
        ? unowned[Math.floor(Math.random() * unowned.length)]
        : pool[Math.floor(Math.random() * pool.length)];

    const isDuplicate = save.unlockedEmotes.includes(chosen.id);
    const bonusCoins = isDuplicate ? Math.round(chest.cost * 0.45) : 0;
    const unlockedEmotes = isDuplicate ? save.unlockedEmotes : [...save.unlockedEmotes, chosen.id];

    const nextSave: PlayerSaveData = {
      ...save,
      coins: save.coins - spend + bonusCoins,
      chestsOpened: save.chestsOpened + 1,
      daily: incrementDailyProgress(save, { chestsOpened: 1 }),
      weekly: incrementWeeklyProgress(save, { chestsOpened: 1 }),
      unlockedEmotes,
      equippedEmoteId: isDuplicate ? save.equippedEmoteId : chosen.id,
    };

    return {
      nextSave,
      reward: {
        chest,
        kind: 'emote',
        emote: chosen,
        isDuplicate,
        bonusCoins,
      },
    };
  }

  if (dropKind === 'crown-pack') {
    const baseCrowns =
      chest.id === 'mistrzowska' ? 18 : chest.id === 'turbo' ? 12 : chest.id === 'mini' ? 3 : 7;
    const extraCrowns = Math.floor(
      Math.random() * (chest.id === 'mistrzowska' ? 9 : chest.id === 'mini' ? 3 : 6)
    );
    const crownCount = baseCrowns + extraCrowns;
    const targetFighter = getFighterById(save.selectedFighterId || 'woren');
    const prevCrowns = save.fighterCrowns?.[targetFighter.id] || 0;

    const nextSave: PlayerSaveData = {
      ...save,
      coins: save.coins - spend,
      chestsOpened: save.chestsOpened + 1,
      daily: incrementDailyProgress(save, { chestsOpened: 1 }),
      weekly: incrementWeeklyProgress(save, { chestsOpened: 1 }),
      fighterCrowns: {
        ...(save.fighterCrowns || {}),
        [targetFighter.id]: prevCrowns + crownCount,
      },
    };

    return {
      nextSave,
      reward: {
        chest,
        kind: 'crown-pack',
        fighter: targetFighter,
        crownCount,
        isDuplicate: false,
        bonusCoins: 0,
      },
    };
  }

  if (dropKind === 'snack-coins') {
    const base =
      chest.id === 'mistrzowska' ? 360 : chest.id === 'turbo' ? 260 : chest.id === 'mini' ? 45 : 125;
    const extra = Math.floor(
      Math.random() * (chest.id === 'mistrzowska' ? 160 : chest.id === 'turbo' ? 140 : chest.id === 'mini' ? 31 : 65)
    );
    const snackCoins = base + extra;
    const nextSave: PlayerSaveData = {
      ...save,
      coins: save.coins - spend + snackCoins,
      chestsOpened: save.chestsOpened + 1,
      daily: incrementDailyProgress(save, { chestsOpened: 1 }),
      weekly: incrementWeeklyProgress(save, { chestsOpened: 1 }),
    };

    return {
      nextSave,
      reward: {
        chest,
        kind: 'snack-coins',
        snackCoins,
        isDuplicate: false,
        bonusCoins: 0,
      },
    };
  }

  if (dropKind === 'coin-booster') {
    const boosterMatches =
      chest.id === 'mistrzowska'
        ? 5
        : chest.id === 'turbo'
          ? 3
          : chest.id === 'mini'
            ? 1
            : 2;
    const nextSave: PlayerSaveData = {
      ...save,
      coins: save.coins - spend,
      chestsOpened: save.chestsOpened + 1,
      daily: incrementDailyProgress(save, { chestsOpened: 1 }),
      weekly: incrementWeeklyProgress(save, { chestsOpened: 1 }),
      doubleCoinMatches: (save.doubleCoinMatches || 0) + boosterMatches,
    };

    return {
      nextSave,
      reward: {
        chest,
        kind: 'coin-booster',
        boosterMatches,
        isDuplicate: false,
        bonusCoins: 0,
      },
    };
  }

  if (dropKind === 'crown-shield') {
    const shieldMatches =
      chest.id === 'mistrzowska'
        ? 3
        : chest.id === 'turbo' || chest.id === 'skiny'
          ? 2
          : 1;
    const nextSave: PlayerSaveData = {
      ...save,
      coins: save.coins - spend,
      chestsOpened: save.chestsOpened + 1,
      daily: incrementDailyProgress(save, { chestsOpened: 1 }),
      weekly: incrementWeeklyProgress(save, { chestsOpened: 1 }),
      crownShieldMatches: (save.crownShieldMatches || 0) + shieldMatches,
    };

    return {
      nextSave,
      reward: {
        chest,
        kind: 'crown-shield',
        shieldMatches,
        isDuplicate: false,
        bonusCoins: 0,
      },
    };
  }

  // Skin drop (uses dedicated skinWeights including Mityczny & Hiperskin, with duplicate protection)
  const targetSkinRarity = pickWeightedSkinRarity(chest.skinWeights);
  const allSkins: { fighter: FighterDefinition; skin: FighterSkin }[] = [];
  for (const f of FIGHTERS) {
    for (const s of f.skins) {
      if (s.id !== 'default') {
        allSkins.push({ fighter: f, skin: s });
      }
    }
  }

  const isSkinOwned = (item: { fighter: FighterDefinition; skin: FighterSkin }) =>
    (save.unlockedSkins[item.fighter.id] || []).includes(item.skin.id);

  const rarityMatched = allSkins.filter((item) => item.skin.rarity === targetSkinRarity);
  const targetUnowned = rarityMatched.filter((item) => !isSkinOwned(item));

  let candidatePool: { fighter: FighterDefinition; skin: FighterSkin }[];
  if (targetUnowned.length > 0) {
    candidatePool = targetUnowned;
  } else {
    // Re-roll proportionally across only rarities weighted in this chest that still have unowned skins
    const unownedWeights = { ...chest.skinWeights };
    let unownedWeightTotal = 0;
    for (const rarity of SKIN_RARITY_ORDER) {
      const hasUnowned = allSkins.some((item) => item.skin.rarity === rarity && !isSkinOwned(item));
      if (!hasUnowned) {
        unownedWeights[rarity] = 0;
      } else {
        unownedWeightTotal += unownedWeights[rarity] || 0;
      }
    }
    if (unownedWeightTotal > 0) {
      const fallbackRarity = pickWeightedSkinRarity(unownedWeights);
      candidatePool = allSkins.filter(
        (item) => item.skin.rarity === fallbackRarity && !isSkinOwned(item)
      );
    } else {
      const weightedPool = allSkins.filter((item) => (chest.skinWeights[item.skin.rarity] || 0) > 0);
      const basePool = rarityMatched.length > 0 ? rarityMatched : weightedPool.length > 0 ? weightedPool : allSkins;
      const freshIds = basePool.filter((item) => !recentSkinDropIds.includes(item.skin.id));
      candidatePool = freshIds.length > 0 ? freshIds : basePool;
    }
  }

  const freshFighters = candidatePool.filter(
    (item) => !recentSkinDropFighters.includes(item.fighter.id)
  );
  const finalPool = freshFighters.length > 0 ? freshFighters : candidatePool;
  const picked = finalPool[Math.floor(Math.random() * finalPool.length)];

  recentSkinDropFighters = [
    ...recentSkinDropFighters.filter((id) => id !== picked.fighter.id),
    picked.fighter.id,
  ].slice(-4);
  recentSkinDropIds = [
    ...recentSkinDropIds.filter((id) => id !== picked.skin.id),
    picked.skin.id,
  ].slice(-12);

  const fighterOwned = save.unlockedFighters.includes(picked.fighter.id);
  const ownedSkinsForFighter = save.unlockedSkins[picked.fighter.id] || (fighterOwned ? ['default'] : []);
  const isDuplicate = ownedSkinsForFighter.includes(picked.skin.id);
  const bonusCoins = isDuplicate ? Math.round(chest.cost * 0.5) : 0;

  const updatedSkins = isDuplicate
    ? ownedSkinsForFighter
    : [...ownedSkinsForFighter, picked.skin.id];

  const nextSave: PlayerSaveData = {
    ...save,
    coins: save.coins - spend + bonusCoins,
    chestsOpened: save.chestsOpened + 1,
    daily: incrementDailyProgress(save, { chestsOpened: 1 }),
    weekly: incrementWeeklyProgress(save, { chestsOpened: 1 }),
    unlockedSkins: {
      ...save.unlockedSkins,
      [picked.fighter.id]: updatedSkins,
    },
    equippedSkins:
      fighterOwned && !isDuplicate
        ? { ...save.equippedSkins, [picked.fighter.id]: picked.skin.id }
        : save.equippedSkins,
  };

  return {
    nextSave,
    reward: {
      chest,
      kind: 'skin',
      fighter: getFighterById(picked.fighter.id),
      skin: picked.skin,
      isDuplicate,
      bonusCoins,
    },
  };
}


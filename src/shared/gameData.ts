export type FighterRarity = 'Zwykły' | 'Rzadki' | 'Bardzo Rzadki' | 'Epicki' | 'Legendarny';
export const FIGHTER_RARITY_ORDER: FighterRarity[] = [
  'Zwykły',
  'Rzadki',
  'Bardzo Rzadki',
  'Epicki',
  'Legendarny',
];
export type ItemRarity = FighterRarity | 'Mityczny' | 'Hiperskin';
export const SKIN_RARITY_ORDER: ItemRarity[] = [
  'Zwykły',
  'Rzadki',
  'Bardzo Rzadki',
  'Epicki',
  'Mityczny',
  'Legendarny',
  'Hiperskin',
];
export type NotebookStatus = 'ALIVE' | 'DEAD' | 'LOST';
export type SkinAccessory = 'none' | 'headband' | 'glasses' | 'crown' | 'halo' | 'flames' | 'cyber' | 'spark';

export type BotDifficulty = 'easy' | 'normal' | 'hard' | 'insane';

export interface BotDifficultySpec {
  id: BotDifficulty;
  label: string;
  shortLabel: string;
  description: string;
  coinMultiplier: number;
  hpScale: number;
  damageScale: number;
  speedScale: number;
  reloadScale: number;
  aimJitter: number;
  aimLead: number;
  dodgeWeight: number;
  aggressionMod: number;
  breakCrates: boolean;
  badgeColor: string;
}

export const BOT_DIFFICULTY_ORDER: BotDifficulty[] = ['easy', 'normal', 'hard', 'insane'];

export const BOT_DIFFICULTY_CONFIG: Record<BotDifficulty, BotDifficultySpec> = {
  easy: {
    id: 'easy',
    label: 'Łatwy',
    shortLabel: 'Łatwy',
    description: 'Spokojne boty na rozgrzewkę.',
    coinMultiplier: 0.8,
    hpScale: 0.72,
    damageScale: 0.42,
    speedScale: 0.74,
    reloadScale: 0.64,
    aimJitter: 0.28,
    aimLead: 0.03,
    dodgeWeight: 0.35,
    aggressionMod: 5,
    breakCrates: false,
    badgeColor: '#16a34a',
  },
  normal: {
    id: 'normal',
    label: 'Normalny',
    shortLabel: 'Normal',
    description: 'Zbalansowane walki i pełna nagroda.',
    coinMultiplier: 1.0,
    hpScale: 0.86,
    damageScale: 0.56,
    speedScale: 0.82,
    reloadScale: 0.76,
    aimJitter: 0.19,
    aimLead: 0.09,
    dodgeWeight: 0.65,
    aggressionMod: 3,
    breakCrates: true,
    badgeColor: '#2563eb',
  },
  hard: {
    id: 'hard',
    label: 'Trudny',
    shortLabel: 'Trudny',
    description: 'Celniejsze boty, polują na skrzynki. ×1.5 monet!',
    coinMultiplier: 1.5,
    hpScale: 1.04,
    damageScale: 0.78,
    speedScale: 0.94,
    reloadScale: 0.94,
    aimJitter: 0.09,
    aimLead: 0.2,
    dodgeWeight: 0.95,
    aggressionMod: 2,
    breakCrates: true,
    badgeColor: '#d97706',
  },
  insane: {
    id: 'insane',
    label: 'Ekstremalny',
    shortLabel: 'Ekstrem.',
    description: 'Mistrzowskie uniki i presja. ×2.2 monet!',
    coinMultiplier: 2.2,
    hpScale: 1.22,
    damageScale: 0.98,
    speedScale: 1.02,
    reloadScale: 1.12,
    aimJitter: 0.03,
    aimLead: 0.32,
    dodgeWeight: 1.15,
    aggressionMod: 1,
    breakCrates: true,
    badgeColor: '#dc2626',
  },
};

export function normalizeBotDifficulty(raw: unknown): BotDifficulty {
  if (raw === 'easy' || raw === 'normal' || raw === 'hard' || raw === 'insane') {
    return raw;
  }
  return 'normal';
}

export function getBotDifficultySpec(raw: unknown): BotDifficultySpec {
  return BOT_DIFFICULTY_CONFIG[normalizeBotDifficulty(raw)];
}

export type MatchMutator =
  | 'classic'
  | 'low-gravity'
  | 'gold-rush'
  | 'turbo'
  | 'crate-party'
  | 'ricochet'
  | 'hyper-brawl';
export type MatchMutatorChoice = 'random' | MatchMutator;

export interface MatchMutatorSpec {
  id: MatchMutator;
  label: string;
  shortLabel: string;
  description: string;
  badgeColor: string;
  emoji: string;
}

export const MATCH_MUTATOR_ORDER: MatchMutator[] = [
  'classic',
  'low-gravity',
  'gold-rush',
  'turbo',
  'crate-party',
  'ricochet',
  'hyper-brawl',
];

export const MATCH_MUTATOR_CONFIG: Record<MatchMutator, MatchMutatorSpec> = {
  classic: {
    id: 'classic',
    label: 'Klasyczny Zeszyt',
    shortLabel: 'Klasyczny',
    description: 'Standardowe zasady, portale, skrzynki losowe i boss.',
    badgeColor: '#475569',
    emoji: '📓',
  },
  'low-gravity': {
    id: 'low-gravity',
    label: 'Niska Grawitacja',
    shortLabel: 'Niska Graw.',
    description: 'Wysokie skoki i długie loty nad areną!',
    badgeColor: '#7c3aed',
    emoji: '🪐',
  },
  'gold-rush': {
    id: 'gold-rush',
    label: 'Złota Gorączka',
    shortLabel: 'Złota Gor.',
    description: 'Mnóstwo złotych skrzynek i ×2 bonusowych monet!',
    badgeColor: '#d97706',
    emoji: '✨',
  },
  turbo: {
    id: 'turbo',
    label: 'Turbo Zeszyt',
    shortLabel: 'Turbo',
    description: '+18% szybkości ruchu i szybsze ładowanie ataków!',
    badgeColor: '#0284c7',
    emoji: '⚡',
  },
  'crate-party': {
    id: 'crate-party',
    label: 'Grad Skrzynek',
    shortLabel: 'Grad Skrzynek',
    description: 'Dodatkowe skrzynki mocy, niespodzianki i bomby atramentu!',
    badgeColor: '#db2777',
    emoji: '📦',
  },
  ricochet: {
    id: 'ricochet',
    label: 'Ryko-Szet!',
    shortLabel: 'Ryko-Szet',
    description: 'Pociski odbijają się od ścian aż 2 razy i przyspieszają!',
    badgeColor: '#0d9488',
    emoji: '🎯',
  },
  'hyper-brawl': {
    id: 'hyper-brawl',
    label: 'Hiper-Starcie!',
    shortLabel: 'Hiper-Starcie',
    description: '+30% maks. HP, większe ataki i 2× szybszy Hiper-Tusz!',
    badgeColor: '#ea580c',
    emoji: '🔥',
  },
};

export function normalizeMutatorChoice(raw: unknown): MatchMutatorChoice {
  if (
    raw === 'random' ||
    raw === 'classic' ||
    raw === 'low-gravity' ||
    raw === 'gold-rush' ||
    raw === 'turbo' ||
    raw === 'crate-party' ||
    raw === 'ricochet' ||
    raw === 'hyper-brawl'
  ) {
    return raw;
  }
  return 'random';
}

export function resolveMatchMutator(raw: unknown, rng: () => number = Math.random): MatchMutator {
  const choice = normalizeMutatorChoice(raw);
  if (choice !== 'random') return choice;
  // Slightly favor fun non-classic mutators when random is picked
  const roll = rng();
  if (roll < 0.16) return 'classic';
  const fun: MatchMutator[] = [
    'low-gravity',
    'gold-rush',
    'turbo',
    'crate-party',
    'ricochet',
    'hyper-brawl',
  ];
  return fun[Math.floor(((roll - 0.16) / 0.84) * fun.length) % fun.length];
}

export function getMutatorSpec(raw: unknown): MatchMutatorSpec {
  if (
    raw === 'classic' ||
    raw === 'low-gravity' ||
    raw === 'gold-rush' ||
    raw === 'turbo' ||
    raw === 'crate-party' ||
    raw === 'ricochet' ||
    raw === 'hyper-brawl'
  ) {
    return MATCH_MUTATOR_CONFIG[raw];
  }
  return MATCH_MUTATOR_CONFIG.classic;
}

export type MatchPerkId =
  | 'vampire'
  | 'ricochet'
  | 'turbo-reload'
  | 'frost'
  | 'boom-third'
  | 'magnet-armor';

export interface MatchPerkSpec {
  id: MatchPerkId;
  name: string;
  shortName: string;
  description: string;
  emoji: string;
  accentClass: string;
}

export const MATCH_PERK_ORDER: MatchPerkId[] = [
  'vampire',
  'ricochet',
  'turbo-reload',
  'frost',
  'boom-third',
  'magnet-armor',
];

export const MATCH_PERK_CONFIG: Record<MatchPerkId, MatchPerkSpec> = {
  vampire: {
    id: 'vampire',
    name: 'Wampiryczny Tusz',
    shortName: 'Wampir',
    description: 'Trafienia leczą 20% zadanych obrażeń.',
    emoji: '🩸',
    accentClass: 'border-rose-400 bg-rose-950/95 text-rose-100',
  },
  ricochet: {
    id: 'ricochet',
    name: 'Gumowe Odbicie',
    shortName: 'Odbicie',
    description: 'Pociski odbijają się od ścian (+15% obr.).',
    emoji: '🎯',
    accentClass: 'border-teal-300 bg-teal-950/95 text-teal-100',
  },
  'turbo-reload': {
    id: 'turbo-reload',
    name: 'Turbo Ładowanie',
    shortName: 'Turbo',
    description: '+32% regeneracji ataków i krótszy unik.',
    emoji: '⚡',
    accentClass: 'border-amber-300 bg-amber-950/95 text-amber-100',
  },
  frost: {
    id: 'frost',
    name: 'Mroźny Zakreślacz',
    shortName: 'Mróz',
    description: 'Ataki spowalniają na 1.2s i biją +10%.',
    emoji: '❄️',
    accentClass: 'border-cyan-300 bg-cyan-950/95 text-cyan-100',
  },
  'boom-third': {
    id: 'boom-third',
    name: 'Wybuchowy Co Trzeci',
    shortName: 'Co 3. BUM',
    description: 'Co 3. zwykły atak wybucha falą obszarową!',
    emoji: '💥',
    accentClass: 'border-orange-400 bg-orange-950/95 text-orange-100',
  },
  'magnet-armor': {
    id: 'magnet-armor',
    name: 'Magnes i Okładka',
    shortName: 'Magnes+HP',
    description: '+30 HP, wielki magnes i +20% prędkości w krzaku.',
    emoji: '🧲',
    accentClass: 'border-emerald-300 bg-emerald-950/95 text-emerald-100',
  },
};

export interface FighterSkin {
  id: string;
  name: string;
  rarity: ItemRarity;
  inkColor: string;
  fillColor: string;
  accentColor: string;
  secondaryColor?: string;
  accessory: SkinAccessory;
  description: string;
}

export interface WeaponDefinition {
  id: string;
  name: string;
  cost: number;
  damageBonusPct: number;
  hpBonus: number;
  reloadBonusPct: number;
  projectileSpeedPct: number;
  color: string;
  description: string;
}

export interface CombatPower {
  id: string;
  slot: 'basic' | 'special' | 'ultimate';
  name: string;
  description: string;
  cooldownMs: number;
  damage: number;
  range: number;
  kind:
    | 'melee'
    | 'projectile'
    | 'spin'
    | 'cloud'
    | 'dash'
    | 'trap'
    | 'counter'
    | 'shield'
    | 'blink'
    | 'aura'
    | 'roll'
    | 'lifesteal'
    | 'slam'
    | 'frenzy'
    | 'flood'
    | 'fortress'
    | 'laser'
    | 'triangles'
    | 'twinbeam'
    | 'spiral'
    | 'roar'
    | 'rain';
  color: string;
}

export interface FighterDefinition {
  id: string;
  name: string;
  subtitle: string;
  notebookStatus: NotebookStatus;
  rarity: FighterRarity;
  maxHp: number;
  speed: number;
  jumpForce: number;
  doubleJump: boolean;
  maxJumps?: number;
  dashSpeedMult?: number;
  dashCooldownMult?: number;
  ultChargeRate?: number;
  description: string;
  powers: {
    basic: CombatPower;
    special: CombatPower;
    ultimate: CombatPower;
  };
  skins: FighterSkin[];
}

export interface EmoteDefinition {
  id: string;
  name: string;
  rarity: FighterRarity;
  symbol: string;
  phrase: string;
  bgColor: string;
  inkColor: string;
}

export type BattlePassRewardType =
  | 'coins'
  | 'chest'
  | 'emote'
  | 'skin'
  | 'fighter';

export interface BattlePassTier {
  tier: number;
  requiredCrowns: number;
  title: string;
  rewardType: BattlePassRewardType;
  amount?: number;
  chestId?: ChestDefinition['id'];
  emoteId?: string;
  fighterId?: string;
  skinId?: string;
}

export interface ChestDropBreakdown {
  fighter: number;
  skin: number;
  emote: number;
  crownPack: number;
  snackCoins: number;
  coinBooster: number;
  crownShield: number;
}

export interface ChestDefinition {
  id: 'mini' | 'klasyczna' | 'turbo' | 'skiny' | 'mistrzowska';
  name: string;
  subtitle: string;
  cost: number;
  description: string;
  accentColor: string;
  weights: {
    Zwykły: number;
    Rzadki: number;
    'Bardzo Rzadki': number;
    Epicki: number;
    Legendarny: number;
  };
  skinWeights: Record<ItemRarity, number>;
  fighterDropChance: number;
  dropRates: ChestDropBreakdown;
}

export interface MapPlatform {
  id: string;
  x: number;
  y: number;
  width: number;
  label: string;
  kind: 'eraser' | 'ruler' | 'book';
  bounce?: boolean;
}

export interface MapObstacle {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  kind: 'wall' | 'bush';
}

export interface ArenaMapDefinition {
  id: 'zeszyt' | 'biurko' | 'dojo' | 'boisko' | 'laboratorium';
  name: string;
  subtitle: string;
  bgClass: string;
  floorColor: string;
  skyColor: string;
  fogColor: string;
  accent3D: string;
  platforms: MapPlatform[];
  obstacles: MapObstacle[];
}

export const WEAPONS: WeaponDefinition[] = [
  {
    id: 'olowek-hb',
    name: 'Ołówek HB (Podstawowa)',
    cost: 0,
    damageBonusPct: 0,
    hpBonus: 0,
    reloadBonusPct: 0,
    projectileSpeedPct: 10,
    color: '#eab308',
    description: 'Klasyczna broń startowa. Zwiększa prędkość pocisków o 10%.',
  },
  {
    id: 'zlote-pioro',
    name: 'Złote Pióro Atramentowe',
    cost: 180,
    damageBonusPct: 18,
    hpBonus: 0,
    reloadBonusPct: 5,
    projectileSpeedPct: 15,
    color: '#d97706',
    description: 'Zwiększa wszystkie obrażenia aż o +18% i przyspiesza pociski.',
  },
  {
    id: 'gumka-pancerna',
    name: 'Gumka Pancerna',
    cost: 160,
    damageBonusPct: 6,
    hpBonus: 28,
    reloadBonusPct: 0,
    projectileSpeedPct: 0,
    color: '#ec4899',
    description: 'Dodaje +28 Max HP i +6% obrażeń — idealna do walki z bliska.',
  },
  {
    id: 'zakreslacz-turbo',
    name: 'Zakreślacz Turbo',
    cost: 210,
    damageBonusPct: 10,
    hpBonus: 10,
    reloadBonusPct: 26,
    projectileSpeedPct: 20,
    color: '#06b6d4',
    description: 'Przyspiesza ładowanie amunicji i Super Mocy o +26%!',
  },
];

export function getWeaponById(id?: string): WeaponDefinition {
  return WEAPONS.find((w) => w.id === id) || WEAPONS[0];
}

export const ARENA_MAPS: ArenaMapDefinition[] = [
  {
    id: 'zeszyt',
    name: 'Otwarty Zeszyt',
    subtitle: 'Ogromna arena na kartkach w kratkę z kryjówkami i skoczniami',
    bgClass: 'notebook-arena-bg',
    floorColor: '#1e293b',
    skyColor: '#dbeafe',
    fogColor: '#dbeafe',
    accent3D: '#2563eb',
    platforms: [
      { id: 'p1', x: 180, y: 345, width: 175, label: 'Gumka Myszka', kind: 'eraser', bounce: true },
      { id: 'p2', x: 615, y: 270, width: 170, label: 'Linijka Most', kind: 'ruler' },
      { id: 'p3', x: 1045, y: 345, width: 175, label: 'Gumka Chlebowa', kind: 'eraser', bounce: true },
    ],
    obstacles: [
      { id: 'o1', x: 465, y: 408, width: 52, height: 64, label: 'Blok', kind: 'wall' },
      { id: 'o2', x: 885, y: 408, width: 52, height: 64, label: 'Blok', kind: 'wall' },
      { id: 'b1', x: 295, y: 410, width: 95, height: 62, label: 'Krzak z Kartek', kind: 'bush' },
      { id: 'b2', x: 1010, y: 410, width: 95, height: 62, label: 'Krzak z Kartek', kind: 'bush' },
    ],
  },
  {
    id: 'biurko',
    name: 'Biurko Antka',
    subtitle: 'Wielki drewniany blat z książkami, temperówkami i trampoliną pośrodku',
    bgClass: 'desk-arena-bg',
    floorColor: '#78350f',
    skyColor: '#fef3c7',
    fogColor: '#fde68a',
    accent3D: '#d97706',
    platforms: [
      { id: 'b1', x: 150, y: 330, width: 200, label: 'Podręcznik', kind: 'book' },
      { id: 'b2', x: 635, y: 365, width: 130, label: 'Gumka Turbo', kind: 'eraser', bounce: true },
      { id: 'b3', x: 1050, y: 330, width: 200, label: 'Atlas Świata', kind: 'book' },
    ],
    obstacles: [
      { id: 'ow1', x: 410, y: 404, width: 56, height: 68, label: 'Temperówka', kind: 'wall' },
      { id: 'ow2', x: 934, y: 404, width: 56, height: 68, label: 'Kubek Kredek', kind: 'wall' },
      { id: 'ob1', x: 650, y: 410, width: 100, height: 62, label: 'Śniadaniówka', kind: 'bush' },
    ],
  },
  {
    id: 'dojo',
    name: 'Piórnik Dojo',
    subtitle: 'Arena mistrzów z kolumnami tuszu, skoczniami i ukrytymi zasłonami',
    bgClass: 'dojo-arena-bg',
    floorColor: '#0f172a',
    skyColor: '#bae6fd',
    fogColor: '#e0f2fe',
    accent3D: '#0284c7',
    platforms: [
      { id: 'd1', x: 110, y: 350, width: 145, label: 'Skocznia L', kind: 'eraser', bounce: true },
      { id: 'd2', x: 470, y: 325, width: 460, label: 'Wielki Most Dojo', kind: 'ruler' },
      { id: 'd3', x: 1145, y: 350, width: 145, label: 'Skocznia P', kind: 'eraser', bounce: true },
    ],
    obstacles: [
      { id: 'dw1', x: 670, y: 404, width: 60, height: 68, label: 'Kamień Tuszu', kind: 'wall' },
      { id: 'db1', x: 350, y: 410, width: 95, height: 62, label: 'Zasłona', kind: 'bush' },
      { id: 'db2', x: 955, y: 410, width: 95, height: 62, label: 'Zasłona', kind: 'bush' },
    ],
  },
  {
    id: 'boisko',
    name: 'Szkolne Boisko',
    subtitle: 'Drewniany parkiet sali gimnastycznej z liniami boiska, skrzyniami i skoczniami',
    bgClass: 'boisko-arena-bg',
    floorColor: '#9a5b25',
    skyColor: '#dcfce7',
    fogColor: '#dcfce7',
    accent3D: '#16a34a',
    platforms: [
      { id: 'bo1', x: 160, y: 345, width: 165, label: 'Odskocznia L', kind: 'eraser', bounce: true },
      { id: 'bo2', x: 560, y: 320, width: 280, label: 'Ławka Gimnastyczna', kind: 'ruler' },
      { id: 'bo3', x: 1075, y: 345, width: 165, label: 'Odskocznia P', kind: 'eraser', bounce: true },
    ],
    obstacles: [
      { id: 'bow1', x: 380, y: 404, width: 58, height: 66, label: 'Skrzynia WF', kind: 'wall' },
      { id: 'bow2', x: 960, y: 404, width: 58, height: 66, label: 'Skrzynia WF', kind: 'wall' },
      { id: 'bob1', x: 650, y: 408, width: 96, height: 62, label: 'Materac', kind: 'bush' },
    ],
  },
  {
    id: 'laboratorium',
    name: 'Pracownia Chemiczna',
    subtitle: 'Stół laboratoryjny w kafelki z osłonami ze zlewek, pasami turbo i portalami',
    bgClass: 'laboratorium-arena-bg',
    floorColor: '#0e7490',
    skyColor: '#cffafe',
    fogColor: '#ecfeff',
    accent3D: '#0891b2',
    platforms: [
      { id: 'lb1', x: 150, y: 340, width: 170, label: 'Podkładka A', kind: 'eraser', bounce: true },
      { id: 'lb2', x: 590, y: 310, width: 220, label: 'Blat Pomiarowy', kind: 'ruler' },
      { id: 'lb3', x: 1080, y: 340, width: 170, label: 'Podkładka B', kind: 'eraser', bounce: true },
    ],
    obstacles: [
      { id: 'lbw1', x: 420, y: 404, width: 56, height: 66, label: 'Zlewka', kind: 'wall' },
      { id: 'lbw2', x: 920, y: 404, width: 56, height: 66, label: 'Mikroskop', kind: 'wall' },
      { id: 'lbb1', x: 260, y: 410, width: 94, height: 62, label: 'Para', kind: 'bush' },
      { id: 'lbb2', x: 1045, y: 410, width: 94, height: 62, label: 'Para', kind: 'bush' },
    ],
  },
];

export function getMapById(id?: string): ArenaMapDefinition {
  return ARENA_MAPS.find((m) => m.id === id) || ARENA_MAPS[0];
}

export const FIGHTERS: FighterDefinition[] = [
  {
    id: 'woren',
    name: 'Woren',
    subtitle: 'Jabłko Startowe',
    notebookStatus: 'ALIVE',
    rarity: 'Zwykły',
    maxHp: 134,
    speed: 318,
    jumpForce: 565,
    doubleJump: true,
    description: 'Twoja postać startowa! Chrupiące czerwone jabłko z podwójnym skokiem i wampirzym kęsem.',
    powers: {
      basic: {
        id: 'woren-basic',
        slot: 'basic',
        name: 'Rzut Ołówkiem',
        description: 'Wystrzeliwuje zaostrzony ołówek przez arenę.',
        cooldownMs: 430,
        damage: 13,
        range: 620,
        kind: 'projectile',
        color: '#dc2626',
      },
      special: {
        id: 'woren-special',
        slot: 'special',
        name: 'Wampirzy Kęs',
        description: 'Doskok z ugryzieniem kradnącym 18 HP przeciwnikowi.',
        cooldownMs: 3600,
        damage: 18,
        range: 170,
        kind: 'lifesteal',
        color: '#b91c1c',
      },
      ultimate: {
        id: 'woren-ult',
        slot: 'ultimate',
        name: 'Grad Jabłkowy',
        description: 'Zrzuca serię wybuchowych jabłek wokół celu!',
        cooldownMs: 0,
        damage: 36,
        range: 380,
        kind: 'rain',
        color: '#16a34a',
      },
    },
    skins: [
      {
        id: 'default',
        name: 'Czerwone Jabłko',
        rarity: 'Zwykły',
        inkColor: '#7f1d1d',
        fillColor: '#ef4444',
        accentColor: '#16a34a',
        secondaryColor: '#fca5a5',
        accessory: 'none',
        description: 'Soczyste czerwone jabłko z kłami i ołówkiem.',
      },
      {
        id: 'woren-cinnamon',
        name: 'Szarlotka Cynamonowa',
        rarity: 'Zwykły',
        inkColor: '#5c2d16',
        fillColor: '#c28550',
        accentColor: '#92400e',
        secondaryColor: '#fef3c7',
        accessory: 'none',
        description: 'Ciepłe pieczone jabłko oprószone cynamonem i cukrem pudrem.',
      },
      {
        id: 'woren-green',
        name: 'Kwaśna Antonówka',
        rarity: 'Rzadki',
        inkColor: '#14532d',
        fillColor: '#4ade80',
        accentColor: '#15803d',
        secondaryColor: '#bbf7d0',
        accessory: 'glasses',
        description: 'Chrupiące, kwaśne zielone jabłko w szkolnych okularach.',
      },
      {
        id: 'woren-caramel',
        name: 'Karmelowy Festyn',
        rarity: 'Bardzo Rzadki',
        inkColor: '#78350f',
        fillColor: '#d97706',
        accentColor: '#f43f5e',
        secondaryColor: '#fde68a',
        accessory: 'spark',
        description: 'Jabłko oblane gęstym, błyszczącym karmelem prosto z festynu.',
      },
      {
        id: 'woren-poison',
        name: 'Zatrute Jabłko',
        rarity: 'Epicki',
        inkColor: '#3b0764',
        fillColor: '#6b21a8',
        accentColor: '#84cc16',
        secondaryColor: '#d9f99d',
        accessory: 'flames',
        description: 'Baśniowy owoc skapujący jadowitym, bąbelkującym wywarem.',
      },
      {
        id: 'woren-galaxy',
        name: 'Mgławica Sadu',
        rarity: 'Mityczny',
        inkColor: '#1e1b4b',
        fillColor: '#4c1d95',
        accentColor: '#f43f5e',
        secondaryColor: '#e9d5ff',
        accessory: 'spark',
        description: 'Mityczne jabłko utkane z purpurowego pyłu odległej mgławicy.',
      },
      {
        id: 'woren-gold',
        name: 'Złote Jabłko',
        rarity: 'Legendarny',
        inkColor: '#713f12',
        fillColor: '#facc15',
        accentColor: '#eab308',
        secondaryColor: '#fef9c3',
        accessory: 'halo',
        description: 'Jedyny w całym zeszycie owoc ze szczerego złota z aureolą.',
      },
      {
        id: 'woren-hyper',
        name: 'Pryzmat Zorzy',
        rarity: 'Hiperskin',
        inkColor: '#064e3b',
        fillColor: '#10b981',
        accentColor: '#f59e0b',
        secondaryColor: '#f472b6',
        accessory: 'crown',
        description: 'Opalizujący hiperskin łączący szmaragd, bursztyn i róż zorzy!',
      },
    ],
  },
  {
    id: 'murphy-o',
    name: 'Murphy',
    subtitle: 'Najmocniejszy Król Mandarynek',
    notebookStatus: 'ALIVE',
    rarity: 'Legendarny',
    maxHp: 208,
    speed: 322,
    jumpForce: 575,
    doubleJump: false,
    description: 'NAJMOCNIEJSZA postać w całej grze! Mandarynka z długopisami, oczami w poziomie, lekkim uśmiechem i potężnymi ciosami.',
    powers: {
      basic: {
        id: 'murphy-o-basic',
        slot: 'basic',
        name: 'Giga Cios Długopisem',
        description: 'Potężne, dalekosiężne uderzenie długopisem z ogromnym odrzutem.',
        cooldownMs: 450,
        damage: 24,
        range: 185,
        kind: 'melee',
        color: '#2563eb',
      },
      special: {
        id: 'murphy-o-special',
        slot: 'special',
        name: 'Wiatrak Długopisów',
        description: 'Rozkręca długopisy z ogromną siłą, niszcząc wszystkich wrogów dookoła.',
        cooldownMs: 3400,
        damage: 37,
        range: 165,
        kind: 'spin',
        color: '#ea580c',
      },
      ultimate: {
        id: 'murphy-o-ult',
        slot: 'ultimate',
        name: 'Cytrusowa Zagłada',
        description: 'Najpotężniejsze uderzenie w zeszycie — ogłusza i miażdży cały teren!',
        cooldownMs: 0,
        damage: 66,
        range: 290,
        kind: 'slam',
        color: '#f97316',
      },
    },
    skins: [
      {
        id: 'default',
        name: 'Mandarynka Klasyczna',
        rarity: 'Zwykły',
        inkColor: '#9a3412',
        fillColor: '#fb923c',
        accentColor: '#2563eb',
        secondaryColor: '#16a34a',
        accessory: 'none',
        description: 'Pomarańczowa mandarynka z niebieskimi długopisami.',
      },
      {
        id: 'murphy-o-mango',
        name: 'Tropikalne Mango',
        rarity: 'Zwykły',
        inkColor: '#881337',
        fillColor: '#fb7185',
        accentColor: '#facc15',
        secondaryColor: '#fef08a',
        accessory: 'none',
        description: 'Słodkie, soczyste mango w koralowo-żółtej skórce.',
      },
      {
        id: 'murphy-o-pineapple',
        name: 'Hawajski Ananas',
        rarity: 'Rzadki',
        inkColor: '#854d0e',
        fillColor: '#fde047',
        accentColor: '#0d9488',
        secondaryColor: '#fef9c3',
        accessory: 'glasses',
        description: 'Wakacyjny władca plaży z kolczastą, turkusową czupryną.',
      },
      {
        id: 'murphy-o-tiger',
        name: 'Tygrysia Skórka',
        rarity: 'Bardzo Rzadki',
        inkColor: '#431407',
        fillColor: '#ea580c',
        accentColor: '#18181b',
        secondaryColor: '#fed7aa',
        accessory: 'headband',
        description: 'Drapieżne czarne pręgi i ognisty temperament króla dżungli.',
      },
      {
        id: 'murphy-o-coconut',
        name: 'Kokosowy Władca',
        rarity: 'Epicki',
        inkColor: '#291509',
        fillColor: '#78350f',
        accentColor: '#15803d',
        secondaryColor: '#f8fafc',
        accessory: 'crown',
        description: 'Twarda skorupa orzecha kokosowego z bielusieńkim wnętrzem.',
      },
      {
        id: 'murphy-o-glacier',
        name: 'Lodowy Tytan',
        rarity: 'Epicki',
        inkColor: '#0c4a6e',
        fillColor: '#7dd3fc',
        accentColor: '#0284c7',
        secondaryColor: '#f0f9ff',
        accessory: 'crown',
        description: 'Zmrożona mandarynka wykuta z przejrzystego lodu w koronie z sopli.',
      },
      {
        id: 'murphy-o-obsidian',
        name: 'Obsydianowy Cesarz',
        rarity: 'Mityczny',
        inkColor: '#09090b',
        fillColor: '#1c1917',
        accentColor: '#e11d48',
        secondaryColor: '#fda4af',
        accessory: 'crown',
        description: 'Wykuty z czarnego szkła wulkanicznego o karmazynowym pulsie.',
      },
      {
        id: 'murphy-o-shogun',
        name: 'Smoczy Shogun',
        rarity: 'Legendarny',
        inkColor: '#450a0a',
        fillColor: '#b91c1c',
        accentColor: '#facc15',
        secondaryColor: '#fef08a',
        accessory: 'crown',
        description: 'Legendarny wódz w karmazynowej zbroi i złotym, rogatym hełmie kabuto!',
      },
      {
        id: 'murphy-o-hyper',
        name: 'Korona Supernowej',
        rarity: 'Hiperskin',
        inkColor: '#7c2d12',
        fillColor: '#fff7ed',
        accentColor: '#f97316',
        secondaryColor: '#facc15',
        accessory: 'halo',
        description: 'Oślepiający rozbłysk białego słońca i płonącej korony!',
      },
      {
        id: 'murphy-o-hyper-nova',
        name: 'Gwiezdny Kolos',
        rarity: 'Hiperskin',
        inkColor: '#1e1b4b',
        fillColor: '#4f46e5',
        accentColor: '#22d3ee',
        secondaryColor: '#f0abfc',
        accessory: 'crown',
        description: 'Kosmiczny władca z podwójną orbitą, pryzmatyczną zbroją i astralnym kryształem!',
      },
    ],
  },
  {
    id: 'murphy-jr',
    name: 'Murphy Jr.',
    subtitle: 'Epicka Mała Mandarynka',
    notebookStatus: 'DEAD',
    rarity: 'Epicki',
    maxHp: 124,
    speed: 394,
    jumpForce: 580,
    doubleJump: true,
    maxJumps: 3,
    description: 'Epicka, ultraszybka mała mandarynka z oczami w poziomie, lekkim uśmiechem i potrójnym skokiem!',
    powers: {
      basic: {
        id: 'murphy-jr-basic',
        slot: 'basic',
        name: 'Błyskawiczny Kopniak',
        description: 'Niesamowicie szybki, mocniejszy atak z bliska.',
        cooldownMs: 385,
        damage: 16,
        range: 125,
        kind: 'melee',
        color: '#ea580c',
      },
      special: {
        id: 'murphy-jr-special',
        slot: 'special',
        name: 'Cytrusowa Mgła',
        description: 'Wypuszcza chmurę ze skórki mandarynki spowalniającą wroga.',
        cooldownMs: 3600,
        damage: 27,
        range: 165,
        kind: 'cloud',
        color: '#f97316',
      },
      ultimate: {
        id: 'murphy-jr-ult',
        slot: 'ultimate',
        name: 'Furia Mandarynki',
        description: 'Ekspresowy zryw i seria uderzeń przez całą strefę!',
        cooldownMs: 0,
        damage: 51,
        range: 230,
        kind: 'frenzy',
        color: '#dc2626',
      },
    },
    skins: [
      {
        id: 'default',
        name: 'Mała Mandarynka',
        rarity: 'Zwykły',
        inkColor: '#9a3412',
        fillColor: '#fdba74',
        accentColor: '#ea580c',
        secondaryColor: '#22c55e',
        accessory: 'none',
        description: 'Mała mandarynka z oczami w poziomie i lekkim uśmiechem.',
      },
      {
        id: 'murphy-jr-pomelo',
        name: 'Młode Pomelo',
        rarity: 'Zwykły',
        inkColor: '#365314',
        fillColor: '#bef264',
        accentColor: '#65a30d',
        secondaryColor: '#fef9c3',
        accessory: 'none',
        description: 'Rześkie, jasnozielone pomelo z miękkim pastelowym blaskiem.',
      },
      {
        id: 'murphy-jr-flame',
        name: 'Ognista Skórka',
        rarity: 'Rzadki',
        inkColor: '#7f1d1d',
        fillColor: '#f97316',
        accentColor: '#dc2626',
        secondaryColor: '#fef08a',
        accessory: 'flames',
        description: 'Płonąca mandarynka z ognistym knotem i pierścieniem żaru!',
      },
      {
        id: 'murphy-jr-bee',
        name: 'Pszczółka Junior',
        rarity: 'Bardzo Rzadki',
        inkColor: '#1e293b',
        fillColor: '#facc15',
        accentColor: '#1e293b',
        secondaryColor: '#fef9c3',
        accessory: 'spark',
        description: 'Bzycząca żółto-czarna pszczółka gotowa do błyskawicznego uniku.',
      },
      {
        id: 'murphy-jr-candy',
        name: 'Cukierkowa Żelka',
        rarity: 'Epicki',
        inkColor: '#9d174d',
        fillColor: '#f472b6',
        accentColor: '#facc15',
        secondaryColor: '#fce7f3',
        accessory: 'spark',
        description: 'Sprężysta różowo-cytrynowa żelka posypana słodkim cukrem.',
      },
      {
        id: 'murphy-jr-ghost',
        name: 'Psotny Duszek',
        rarity: 'Mityczny',
        inkColor: '#115e59',
        fillColor: '#ecfeff',
        accentColor: '#2dd4bf',
        secondaryColor: '#ffffff',
        accessory: 'halo',
        description: 'Przezroczysty, miętowo świecący duszek unoszący się nad kartką.',
      },
      {
        id: 'murphy-jr-angel',
        name: 'Cherubinek Junior',
        rarity: 'Legendarny',
        inkColor: '#92400e',
        fillColor: '#fef3c7',
        accentColor: '#38bdf8',
        secondaryColor: '#ffffff',
        accessory: 'halo',
        description: 'Rozświetlony aniołek ze skrzydłami i złocistą aureolą.',
      },
      {
        id: 'murphy-jr-hyper',
        name: 'Astralna Burza',
        rarity: 'Hiperskin',
        inkColor: '#0f172a',
        fillColor: '#312e81',
        accentColor: '#22d3ee',
        secondaryColor: '#e0f2fe',
        accessory: 'cyber',
        description: 'Gwiezdna burza w głębokim indygo z lewitującym kryształem i łukami błękitnych piorunów!',
      },
    ],
  },
  {
    id: 'carlos',
    name: 'Carlos',
    subtitle: 'Długi Klej Magik',
    notebookStatus: 'LOST',
    rarity: 'Rzadki',
    maxHp: 136,
    speed: 336,
    jumpForce: 550,
    doubleJump: false,
    description: 'Wydłużony klej szkolny Magik — strzela potrójną kroplą kleju, rozkłada taśmę-pułapkę i wywołuje gejzer kleju!',
    powers: {
      basic: {
        id: 'carlos-basic',
        slot: 'basic',
        name: 'Potrójna Kropla Kleju',
        description: 'Wyciska wachlarz 3 lepkich kropli kleju spowalniających wrogów.',
        cooldownMs: 490,
        damage: 14,
        range: 610,
        kind: 'projectile',
        color: '#f97316',
      },
      special: {
        id: 'carlos-special',
        slot: 'special',
        name: 'Taśma Pułapka Klejowa',
        description: 'Rzuca przed siebie szeroką plamę kleju z taśmą, która unieruchamia i spowalnia rywali.',
        cooldownMs: 4100,
        damage: 24,
        range: 295,
        kind: 'trap',
        color: '#eab308',
      },
      ultimate: {
        id: 'carlos-ult',
        slot: 'ultimate',
        name: 'Gejzer Super Kleju',
        description: 'Wywołuje wybuchowy gejzer kleju rozrzucający 8 lepkich kropel we wszystkie strony!',
        cooldownMs: 0,
        damage: 46,
        range: 340,
        kind: 'flood',
        color: '#ea580c',
      },
    },
    skins: [
      {
        id: 'default',
        name: 'Klej Magik Szkolny',
        rarity: 'Zwykły',
        inkColor: '#9a3412',
        fillColor: '#f8fafc',
        accentColor: '#f97316',
        secondaryColor: '#fef3c7',
        accessory: 'none',
        description: 'Prawdziwa długa tubka białego kleju z pomarańczową nakrętką i etykietą na środku.',
      },
      {
        id: 'carlos-ketchup',
        name: 'Tubka Ketchupowa',
        rarity: 'Zwykły',
        inkColor: '#7f1d1d',
        fillColor: '#dc2626',
        accentColor: '#facc15',
        secondaryColor: '#ffffff',
        accessory: 'none',
        description: 'Zamiast kleju — gęsty, soczysty sos pomidorowy z żółtą nakrętką!',
      },
      {
        id: 'carlos-mint',
        name: 'Miętowa Pasta',
        rarity: 'Rzadki',
        inkColor: '#0f766e',
        fillColor: '#5eead4',
        accentColor: '#0284c7',
        secondaryColor: '#ffffff',
        accessory: 'spark',
        description: 'Świeża pasta do zębów w biało-niebiesko-miętowe paski.',
      },
      {
        id: 'carlos-mustard',
        name: 'Cytrynowy Volt',
        rarity: 'Bardzo Rzadki',
        inkColor: '#1e3a8a',
        fillColor: '#facc15',
        accentColor: '#38bdf8',
        secondaryColor: '#fefce8',
        accessory: 'cyber',
        description: 'Naładowany prądem cytrusowy żel w kolorze neonowej cytryny i kobaltu.',
      },
      {
        id: 'carlos-honey',
        name: 'Słoik Miodu',
        rarity: 'Epicki',
        inkColor: '#78350f',
        fillColor: '#f59e0b',
        accentColor: '#92400e',
        secondaryColor: '#fef3c7',
        accessory: 'spark',
        description: 'Gęsty lipowy miód z sześciokątnym wzorem plastra.',
      },
      {
        id: 'carlos-berry',
        name: 'Żel Jagodowy',
        rarity: 'Mityczny',
        inkColor: '#4c1d95',
        fillColor: '#7e22ce',
        accentColor: '#e879f9',
        secondaryColor: '#f3e8ff',
        accessory: 'glasses',
        description: 'Aksamitny, brokatowy żel o zapachu leśnych jagód.',
      },
      {
        id: 'carlos-potion',
        name: 'Eliksir Alchemika',
        rarity: 'Legendarny',
        inkColor: '#134e4a',
        fillColor: '#14b8a6',
        accentColor: '#ec4899',
        secondaryColor: '#ccfbf1',
        accessory: 'spark',
        description: 'Tajemna fiolka łącząca turkusowy i malinowy płyn alchemiczny.',
      },
      {
        id: 'carlos-hyper',
        name: 'Kwantowa Emulsja',
        rarity: 'Hiperskin',
        inkColor: '#164e63',
        fillColor: '#06b6d4',
        accentColor: '#a855f7',
        secondaryColor: '#e0f2fe',
        accessory: 'cyber',
        description: 'Pulsujący kwantowy żel przenikający między stronami zeszytu!',
      },
    ],
  },
  {
    id: 'claytom',
    name: 'Clayton',
    subtitle: 'Klej w Sztyfcie',
    notebookStatus: 'ALIVE',
    rarity: 'Rzadki',
    maxHp: 154,
    speed: 304,
    jumpForce: 530,
    doubleJump: false,
    description: 'Twardy klej w sztyfcie z pokrętłem na dole. Unieruchamia rywali i broni pozycji.',
    powers: {
      basic: {
        id: 'claytom-basic',
        slot: 'basic',
        name: 'Stempel Sztyftu',
        description: 'Ciężkie uderzenie z mocnym odrzutem.',
        cooldownMs: 500,
        damage: 17,
        range: 122,
        kind: 'melee',
        color: '#2563eb',
      },
      special: {
        id: 'claytom-special',
        slot: 'special',
        name: 'Klejowa Pułapka',
        description: 'Przykleja rywali wokół na 1.3 sekundy.',
        cooldownMs: 4300,
        damage: 20,
        range: 175,
        kind: 'trap',
        color: '#ef4444',
      },
      ultimate: {
        id: 'claytom-ult',
        slot: 'ultimate',
        name: 'Forteca Sztyftu',
        description: 'Tarcza, leczenie +30 HP i fala odrzucająca!',
        cooldownMs: 0,
        damage: 40,
        range: 215,
        kind: 'fortress',
        color: '#2563eb',
      },
    },
    skins: [
      {
        id: 'default',
        name: 'Szkolny Sztyft',
        rarity: 'Zwykły',
        inkColor: '#1e3a8a',
        fillColor: '#ef4444',
        accentColor: '#2563eb',
        secondaryColor: '#facc15',
        accessory: 'none',
        description: 'Czerwono-niebieski klej w sztyfcie.',
      },
      {
        id: 'claytom-pastel',
        name: 'Kredka Woskowa',
        rarity: 'Zwykły',
        inkColor: '#6b21a8',
        fillColor: '#d8b4fe',
        accentColor: '#fb923c',
        secondaryColor: '#fef08a',
        accessory: 'none',
        description: 'Miękka liliowo-brzoskwiniowa kredka prosto z piórnika.',
      },
      {
        id: 'claytom-hazard',
        name: 'Pachołek Drogowy',
        rarity: 'Rzadki',
        inkColor: '#431407',
        fillColor: '#f97316',
        accentColor: '#0f172a',
        secondaryColor: '#f8fafc',
        accessory: 'headband',
        description: 'Pomarańczowo-białe pasy ostrzegawcze z placu budowy.',
      },
      {
        id: 'claytom-marble',
        name: 'Marmurowy Posąg',
        rarity: 'Bardzo Rzadki',
        inkColor: '#334155',
        fillColor: '#e2e8f0',
        accentColor: '#475569',
        secondaryColor: '#ffffff',
        accessory: 'crown',
        description: 'Wyrzeźbiony w jasnym marmurze z ciemnymi żyłkami.',
      },
      {
        id: 'claytom-steel',
        name: 'Chromowany Mecha',
        rarity: 'Epicki',
        inkColor: '#0f172a',
        fillColor: '#cbd5e1',
        accentColor: '#3b82f6',
        secondaryColor: '#f8fafc',
        accessory: 'cyber',
        description: 'Opancerzony robot ze szczotkowanego tytanu i niebieskim wizjerem.',
      },
      {
        id: 'claytom-thunder',
        name: 'Burzowy Kondensator',
        rarity: 'Mityczny',
        inkColor: '#172554',
        fillColor: '#1e3a8a',
        accentColor: '#fde047',
        secondaryColor: '#38bdf8',
        accessory: 'spark',
        description: 'Granatowa cewka ładująca potężne żółte wyładowania.',
      },
      {
        id: 'claytom-sensei',
        name: 'Tytanowy Mistrz',
        rarity: 'Legendarny',
        inkColor: '#450a0a',
        fillColor: '#991b1b',
        accentColor: '#f59e0b',
        secondaryColor: '#fef3c7',
        accessory: 'headband',
        description: 'Krwistoczerwona zbroja legendarnego wojownika piórnika.',
      },
      {
        id: 'claytom-hyper',
        name: 'Kwarcowy Kolos',
        rarity: 'Hiperskin',
        inkColor: '#1e3a8a',
        fillColor: '#fda4af',
        accentColor: '#2563eb',
        secondaryColor: '#fff1f2',
        accessory: 'crown',
        description: 'Różowy kwarc spojony z głębokim szafirem o krystalicznym echu!',
      },
    ],
  },
  {
    id: 'liner',
    name: 'Liner',
    subtitle: 'Drewniana Linijka',
    notebookStatus: 'LOST',
    rarity: 'Rzadki',
    maxHp: 118,
    speed: 362,
    jumpForce: 555,
    doubleJump: true,
    description: 'Zwinna drewniana linijka z podwójnym skokiem, kontrą 90° i laserową linią 30 cm!',
    powers: {
      basic: {
        id: 'liner-basic',
        slot: 'basic',
        name: 'Rzut Podziałką',
        description: 'Dalekosiężny płaski pocisk tnący powietrze.',
        cooldownMs: 465,
        damage: 16,
        range: 620,
        kind: 'projectile',
        color: '#d97706',
      },
      special: {
        id: 'liner-special',
        slot: 'special',
        name: 'Kontra 90°',
        description: 'Odbija atak przeciwnika podwójną siłą!',
        cooldownMs: 3900,
        damage: 23,
        range: 145,
        kind: 'counter',
        color: '#b45309',
      },
      ultimate: {
        id: 'liner-ult',
        slot: 'ultimate',
        name: 'Linia Krytyczna 30cm',
        description: 'Przecina całą długość areny wiązką lasera!',
        cooldownMs: 0,
        damage: 41,
        range: 960,
        kind: 'laser',
        color: '#dc2626',
      },
    },
    skins: [
      {
        id: 'default',
        name: 'Drewniana Linijka',
        rarity: 'Zwykły',
        inkColor: '#78350f',
        fillColor: '#fcd34d',
        accentColor: '#d97706',
        secondaryColor: '#fef3c7',
        accessory: 'none',
        description: 'Drewniana linijka z podziałką.',
      },
      {
        id: 'liner-cork',
        name: 'Korkowa Tablica',
        rarity: 'Zwykły',
        inkColor: '#451a03',
        fillColor: '#d6a46c',
        accentColor: '#92400e',
        secondaryColor: '#fef3c7',
        accessory: 'none',
        description: 'Ciepły, chropowaty korek znany z każdej klasowej tablicy.',
      },
      {
        id: 'liner-plastic',
        name: 'Akrylowy Błękit',
        rarity: 'Rzadki',
        inkColor: '#0369a1',
        fillColor: '#7dd3fc',
        accentColor: '#0284c7',
        secondaryColor: '#e0f2fe',
        accessory: 'none',
        description: 'Przezroczysta błękitna linijka z błyszczącego akrylu.',
      },
      {
        id: 'liner-tailor',
        name: 'Miarka Krawiecka',
        rarity: 'Bardzo Rzadki',
        inkColor: '#1e293b',
        fillColor: '#fef08a',
        accentColor: '#e11d48',
        secondaryColor: '#1e293b',
        accessory: 'glasses',
        description: 'Elastyczny żółty centymetr z wyraźną czarno-czerwoną podziałką.',
      },
      {
        id: 'liner-bamboo',
        name: 'Bambusowy Zen',
        rarity: 'Epicki',
        inkColor: '#14532d',
        fillColor: '#4ade80',
        accentColor: '#15803d',
        secondaryColor: '#fef3c7',
        accessory: 'headband',
        description: 'Gładko wypolerowana linijka z młodego pędu bambusa.',
      },
      {
        id: 'liner-blueprint',
        name: 'Plan Architekta',
        rarity: 'Mityczny',
        inkColor: '#172554',
        fillColor: '#1d4ed8',
        accentColor: '#f8fafc',
        secondaryColor: '#93c5fd',
        accessory: 'glasses',
        description: 'Kobaltowy arkusz techniczny z precyzyjną białą siatką.',
      },
      {
        id: 'liner-ruby',
        name: 'Rubinowa Skala',
        rarity: 'Legendarny',
        inkColor: '#881337',
        fillColor: '#be123c',
        accentColor: '#fbbf24',
        secondaryColor: '#ffe4e6',
        accessory: 'spark',
        description: 'Szlifowany czerwony rubin o precyzyjnej, lśniącej krawędzi.',
      },
      {
        id: 'liner-hyper',
        name: 'Wymiar Synthwave',
        rarity: 'Hiperskin',
        inkColor: '#312e81',
        fillColor: '#c026d3',
        accentColor: '#a3e635',
        secondaryColor: '#312e81',
        accessory: 'cyber',
        description: 'Retro-fioletowa siatka z limonkowym laserem lat 80.!',
      },
    ],
  },
  {
    id: 'sensei-ekierka',
    name: 'Sensei Ekierka',
    subtitle: 'Plastikowa Ekierka Dojo',
    notebookStatus: 'ALIVE',
    rarity: 'Epicki',
    maxHp: 154,
    speed: 334,
    jumpForce: 555,
    doubleJump: false,
    description: 'Mistrz w kolorze przejrzystej ekierki. Stawia tarczę geometrii i strzela wirującymi trójkątami.',
    powers: {
      basic: {
        id: 'ekierka-basic',
        slot: 'basic',
        name: 'Cięcie 45°',
        description: 'Precyzyjne pchnięcie ostrym rogiem.',
        cooldownMs: 450,
        damage: 19,
        range: 132,
        kind: 'melee',
        color: '#0284c7',
      },
      special: {
        id: 'ekierka-special',
        slot: 'special',
        name: 'Tarcza Geometrii',
        description: 'Pole ochronne + szybkie ładowanie Super Mocy.',
        cooldownMs: 4000,
        damage: 26,
        range: 140,
        kind: 'shield',
        color: '#0ea5e9',
      },
      ultimate: {
        id: 'ekierka-ult',
        slot: 'ultimate',
        name: 'Wir Pitagorasa',
        description: 'Trzy wirujące ekierki lecące przez całą mapę!',
        cooldownMs: 0,
        damage: 52,
        range: 520,
        kind: 'triangles',
        color: '#0284c7',
      },
    },
    skins: [
      {
        id: 'default',
        name: 'Klasyczna Ekierka',
        rarity: 'Zwykły',
        inkColor: '#0369a1',
        fillColor: '#7dd3fc',
        accentColor: '#0284c7',
        secondaryColor: '#e0f2fe',
        accessory: 'none',
        description: 'Niebiesko-przezroczysta ekierka z podziałką.',
      },
      {
        id: 'ekierka-origami',
        name: 'Papierowe Origami',
        rarity: 'Zwykły',
        inkColor: '#44403c',
        fillColor: '#f5f5f4',
        accentColor: '#dc2626',
        secondaryColor: '#e7e5e4',
        accessory: 'none',
        description: 'Perfekcyjnie złożony arkusz kremowego papieru z czerwoną pieczęcią.',
      },
      {
        id: 'ekierka-matcha',
        name: 'Herbata Matcha',
        rarity: 'Rzadki',
        inkColor: '#365314',
        fillColor: '#84cc16',
        accentColor: '#365314',
        secondaryColor: '#ecfccb',
        accessory: 'headband',
        description: 'Spokojny odcień ceramicznej zielonej herbaty z japońskiego ogrodu.',
      },
      {
        id: 'ekierka-violet',
        name: 'Ametystowy Kąt',
        rarity: 'Bardzo Rzadki',
        inkColor: '#4c1d95',
        fillColor: '#8b5cf6',
        accentColor: '#c4b5fd',
        secondaryColor: '#f5f3ff',
        accessory: 'spark',
        description: 'Fioletowy ametyst skupiający światło w ostrych kątach.',
      },
      {
        id: 'ekierka-sakura',
        name: 'Świątynia Sakury',
        rarity: 'Epicki',
        inkColor: '#9d174d',
        fillColor: '#f9a8d4',
        accentColor: '#db2777',
        secondaryColor: '#fdf2f8',
        accessory: 'headband',
        description: 'Wiosenna ekierka otoczona wirującymi płatkami kwitnącej wiśni.',
      },
      {
        id: 'ekierka-shadow',
        name: 'Dojo Zmierzchu',
        rarity: 'Mityczny',
        inkColor: '#09090b',
        fillColor: '#334155',
        accentColor: '#e11d48',
        secondaryColor: '#0f172a',
        accessory: 'headband',
        description: 'Grafitowa sylwetka ninja atakująca bezszelestnie o zmierzchu.',
      },
      {
        id: 'ekierka-jade',
        name: 'Nefrytowy Smok',
        rarity: 'Legendarny',
        inkColor: '#064e3b',
        fillColor: '#059669',
        accentColor: '#fb7185',
        secondaryColor: '#a7f3d0',
        accessory: 'headband',
        description: 'Szlachetny zielony nefryt z koralową opaską starego mistrza.',
      },
      {
        id: 'ekierka-hyper',
        name: 'Astrolabium Nieba',
        rarity: 'Hiperskin',
        inkColor: '#0f172a',
        fillColor: '#1e1b4b',
        accentColor: '#facc15',
        secondaryColor: '#38bdf8',
        accessory: 'halo',
        description: 'Niebiański przyrząd nawigatorów gwiazd wykuty z granatu i światła!',
      },
    ],
  },
  {
    id: 'doublemark',
    name: 'Doublemark',
    subtitle: 'Złowieszczy Uśmiech Bez Oczu',
    notebookStatus: 'DEAD',
    rarity: 'Bardzo Rzadki',
    maxHp: 116,
    speed: 354,
    jumpForce: 565,
    doubleJump: true,
    ultChargeRate: 0.8,
    description: 'Bardzo rzadki duet markerów z podwójnym skokiem! Jeden ma złowieszczy uśmiech bez oczu, a drugi jest gładki.',
    powers: {
      basic: {
        id: 'doublemark-basic',
        slot: 'basic',
        name: 'Podwójny Strzał',
        description: 'Wystrzeliwuje dwie kule tuszu jednocześnie.',
        cooldownMs: 490,
        damage: 18,
        range: 600,
        kind: 'projectile',
        color: '#2563eb',
      },
      special: {
        id: 'doublemark-special',
        slot: 'special',
        name: 'Skok Markerów',
        description: 'Teleportuje się do przodu z uderzeniem falą tuszu.',
        cooldownMs: 3750,
        damage: 24,
        range: 245,
        kind: 'blink',
        color: '#4f46e5',
      },
      ultimate: {
        id: 'doublemark-ult',
        slot: 'ultimate',
        name: 'Podwójny Laser Tuszu',
        description: 'Potężna wiązka z obu końcówek markerów!',
        cooldownMs: 0,
        damage: 46,
        range: 920,
        kind: 'twinbeam',
        color: '#7c3aed',
      },
    },
    skins: [
      {
        id: 'default',
        name: 'Niebieski Duet',
        rarity: 'Zwykły',
        inkColor: '#1e3a8a',
        fillColor: '#3b82f6',
        accentColor: '#1d4ed8',
        secondaryColor: '#e2e8f0',
        accessory: 'none',
        description: 'Złowieszczy wyszczerzony uśmiech bez oczu na pierwszym markerze.',
      },
      {
        id: 'doublemark-chalk',
        name: 'Kredki Tablicowe',
        rarity: 'Zwykły',
        inkColor: '#1e293b',
        fillColor: '#f1f5f9',
        accentColor: '#334155',
        secondaryColor: '#cbd5e1',
        accessory: 'none',
        description: 'Klasyczna biała kreda i ciemny łupek szkolnej tablicy.',
      },
      {
        id: 'doublemark-watermelon',
        name: 'Arbuzowa Para',
        rarity: 'Rzadki',
        inkColor: '#14532d',
        fillColor: '#fb7185',
        accentColor: '#16a34a',
        secondaryColor: '#fecdd3',
        accessory: 'spark',
        description: 'Letni duet: soczysty różowy miąższ i chrupiąca zielona skórka.',
      },
      {
        id: 'doublemark-zebra',
        name: 'Zebra Tuszu',
        rarity: 'Bardzo Rzadki',
        inkColor: '#09090b',
        fillColor: '#f8fafc',
        accentColor: '#09090b',
        secondaryColor: '#94a3b8',
        accessory: 'glasses',
        description: 'Wyraziste czarno-białe paski jak świeży tusz na kartce.',
      },
      {
        id: 'doublemark-pastel',
        name: 'Zakreślacze Fluo',
        rarity: 'Epicki',
        inkColor: '#831843',
        fillColor: '#ec4899',
        accentColor: '#fde047',
        secondaryColor: '#fbcfe8',
        accessory: 'spark',
        description: 'Jaskrawe fluorescencyjne zakreślacze do najważniejszych notatek.',
      },
      {
        id: 'doublemark-graffiti',
        name: 'Graffiti Uliczne',
        rarity: 'Epicki',
        inkColor: '#701a75',
        fillColor: '#d946ef',
        accentColor: '#84cc16',
        secondaryColor: '#f5d0fe',
        accessory: 'spark',
        description: 'Dziki spray łączący fuksję z elektryczną limonką.',
      },
      {
        id: 'doublemark-eclipse',
        name: 'Zaćmienie Krwawe',
        rarity: 'Mityczny',
        inkColor: '#1e1b4b',
        fillColor: '#312e81',
        accentColor: '#ef4444',
        secondaryColor: '#fbbf24',
        accessory: 'flames',
        description: 'Granatowa noc przecięta szkarłatnym pierścieniem zaćmienia.',
      },
      {
        id: 'doublemark-royal',
        name: 'Królewski Duet',
        rarity: 'Legendarny',
        inkColor: '#450a0a',
        fillColor: '#881337',
        accentColor: '#facc15',
        secondaryColor: '#fef08a',
        accessory: 'crown',
        description: 'Cesarski duet z karmazynowego aksamitu w bogatej złotej koronie z rubinem i szmaragdami!',
      },
      {
        id: 'doublemark-hyper',
        name: 'Kobaltowy Cesarz',
        rarity: 'Hiperskin',
        inkColor: '#0f172a',
        fillColor: '#1e3a8a',
        accentColor: '#facc15',
        secondaryColor: '#38bdf8',
        accessory: 'cyber',
        description: 'Głęboki nocny kobalt w złotej oprawie z elektryczną koroną błyskawic!',
      },
      {
        id: 'doublemark-hyper-omni',
        name: 'Kwantowy Duet',
        rarity: 'Hiperskin',
        inkColor: '#0f172a',
        fillColor: '#06b6d4',
        accentColor: '#e879f9',
        secondaryColor: '#fef08a',
        accessory: 'crown',
        description: 'Dwa markery z czystej energii kwantowej z lewitującą koroną z pryzmatów!',
      },
    ],
  },
  {
    id: 'circle-master',
    name: 'Circle Master',
    subtitle: 'Trójkątny Cyrkiel',
    notebookStatus: 'LOST',
    rarity: 'Epicki',
    maxHp: 136,
    speed: 364,
    jumpForce: 565,
    doubleJump: true,
    description: 'Metalowy cyrkiel z ostrą trójkątną głową, podwójnym skokiem i wkręconym żółtym ołówkiem!',
    powers: {
      basic: {
        id: 'circle-basic',
        slot: 'basic',
        name: 'Ukłucie Igłą',
        description: 'Szybkie pchnięcie ostrą nóżką cyrkla.',
        cooldownMs: 440,
        damage: 19,
        range: 150,
        kind: 'melee',
        color: '#475569',
      },
      special: {
        id: 'circle-special',
        slot: 'special',
        name: 'Okrąg Mocy',
        description: 'Wirujący okrąg raniący wszystkich wokół.',
        cooldownMs: 3900,
        damage: 29,
        range: 165,
        kind: 'aura',
        color: '#2563eb',
      },
      ultimate: {
        id: 'circle-ult',
        slot: 'ultimate',
        name: 'Idealna Spirala',
        description: 'Przyciąga rywali i zadaje cios krytyczny!',
        cooldownMs: 0,
        damage: 53,
        range: 255,
        kind: 'spiral',
        color: '#0f172a',
      },
    },
    skins: [
      {
        id: 'default',
        name: 'Stalowy Cyrkiel',
        rarity: 'Zwykły',
        inkColor: '#334155',
        fillColor: '#cbd5e1',
        accentColor: '#2563eb',
        secondaryColor: '#facc15',
        accessory: 'none',
        description: 'Cyrkiel o trójkątnej głowie ze stali i ołówkiem.',
      },
      {
        id: 'circle-brass',
        name: 'Zegarmistrzowski Mosiądz',
        rarity: 'Zwykły',
        inkColor: '#451a03',
        fillColor: '#a16207',
        accentColor: '#451a03',
        secondaryColor: '#fde68a',
        accessory: 'none',
        description: 'Ciepły, postarzany mosiądz rodem z pracowni dawnego zegarmistrza.',
      },
      {
        id: 'circle-copper',
        name: 'Miedziany Steampunk',
        rarity: 'Rzadki',
        inkColor: '#431407',
        fillColor: '#c2410c',
        accentColor: '#f59e0b',
        secondaryColor: '#fed7aa',
        accessory: 'glasses',
        description: 'Nitowana miedź, mosiężne gogle i para z precyzyjnych trybików.',
      },
      {
        id: 'circle-emerald',
        name: 'Szmaragdowy Rycerz',
        rarity: 'Bardzo Rzadki',
        inkColor: '#064e3b',
        fillColor: '#10b981',
        accentColor: '#064e3b',
        secondaryColor: '#d1fae5',
        accessory: 'spark',
        description: 'Zielona szmaragdowa stal z geometrycznym wzorem tarczy.',
      },
      {
        id: 'circle-vampire',
        name: 'Hrabia Wampir',
        rarity: 'Epicki',
        inkColor: '#4c0519',
        fillColor: '#881337',
        accentColor: '#09090b',
        secondaryColor: '#fecdd3',
        accessory: 'crown',
        description: 'Aksamitny burgund i smolista czerń z ognistą aurą nocy.',
      },
      {
        id: 'circle-void',
        name: 'Kreślarz Pustki',
        rarity: 'Mityczny',
        inkColor: '#2e1065',
        fillColor: '#6d28d9',
        accentColor: '#f43f5e',
        secondaryColor: '#ddd6fe',
        accessory: 'spark',
        description: 'Zakreśla fioletowe portale wciągające wszystko w głąb pustki.',
      },
      {
        id: 'circle-moon',
        name: 'Perłowy Księżyc',
        rarity: 'Legendarny',
        inkColor: '#312e81',
        fillColor: '#e2e8f0',
        accentColor: '#6366f1',
        secondaryColor: '#ffffff',
        accessory: 'halo',
        description: 'Srebrzysta perła i chłodna poświata pełni księżyca.',
      },
      {
        id: 'circle-hyper',
        name: 'Plazmowa Spirala',
        rarity: 'Hiperskin',
        inkColor: '#4c0519',
        fillColor: '#e11d48',
        accentColor: '#22d3ee',
        secondaryColor: '#ffe4e6',
        accessory: 'cyber',
        description: 'Rozgrzana do białości fuksja splatająca się z cyjanową plazmą!',
      },
    ],
  },
  {
    id: 'kregielon',
    name: 'Kręgielon',
    subtitle: 'Pomarańcza Bez Źrenic',
    notebookStatus: 'ALIVE',
    rarity: 'Legendarny',
    maxHp: 192,
    speed: 320,
    jumpForce: 540,
    doubleJump: false,
    dashSpeedMult: 1.24,
    dashCooldownMult: 0.84,
    description: 'Potężna pomarańcza z pustymi wyrytymi oczami bez źrenic, mocniejszym unikiem i strasznym uśmiechem ze skórki!',
    powers: {
      basic: {
        id: 'kregielon-basic',
        slot: 'basic',
        name: 'Kłapnięcie Skórką',
        description: 'Mocne ugryzienie wyrytą szczęką.',
        cooldownMs: 450,
        damage: 22,
        range: 126,
        kind: 'melee',
        color: '#ea580c',
      },
      special: {
        id: 'kregielon-special',
        slot: 'special',
        name: 'Taranująca Pomarańcza',
        description: 'Potężny, daleki szarżujący taran przez arenę, odrzucający i ogłuszający!',
        cooldownMs: 3800,
        damage: 35,
        range: 345,
        kind: 'roll',
        color: '#f97316',
      },
      ultimate: {
        id: 'kregielon-ult',
        slot: 'ultimate',
        name: 'Koszmarny Ryk Kręgielona',
        description: 'Fala uderzeniowa paraliżująca wszystkich rywali w pobliżu!',
        cooldownMs: 0,
        damage: 63,
        range: 300,
        kind: 'roar',
        color: '#dc2626',
      },
    },
    skins: [
      {
        id: 'default',
        name: 'Wyryta Pomarańcza',
        rarity: 'Zwykły',
        inkColor: '#7c2d12',
        fillColor: '#f97316',
        accentColor: '#ea580c',
        secondaryColor: '#ffedd5',
        accessory: 'none',
        description: 'Puste wyryte oczy bez źrenic i wielki zębaty uśmiech.',
      },
      {
        id: 'kregielon-moss',
        name: 'Leśny Golem',
        rarity: 'Zwykły',
        inkColor: '#1c1917',
        fillColor: '#57534e',
        accentColor: '#22c55e',
        secondaryColor: '#d6d3d1',
        accessory: 'none',
        description: 'Ciężki kamienny kolos porośnięty miękkim leśnym mchem.',
      },
      {
        id: 'kregielon-pumpkin',
        name: 'Dynia Halloween',
        rarity: 'Rzadki',
        inkColor: '#431407',
        fillColor: '#ea580c',
        accentColor: '#451a03',
        secondaryColor: '#fed7aa',
        accessory: 'flames',
        description: 'Straszliwa wyryta dynia z płonącą świeczką w środku.',
      },
      {
        id: 'kregielon-frost',
        name: 'Lodowy Yeti',
        rarity: 'Bardzo Rzadki',
        inkColor: '#0c4a6e',
        fillColor: '#bae6fd',
        accentColor: '#0284c7',
        secondaryColor: '#f0f9ff',
        accessory: 'spark',
        description: 'Jedyny w swoim rodzaju mroźny wojownik pokryty grubym lodem.',
      },
      {
        id: 'kregielon-pirate',
        name: 'Korsarz Mórz',
        rarity: 'Epicki',
        inkColor: '#0f172a',
        fillColor: '#1e293b',
        accentColor: '#dc2626',
        secondaryColor: '#fde047',
        accessory: 'headband',
        description: 'Wilk morski w czerwonej bandanie z mosiężnym uśmiechem.',
      },
      {
        id: 'kregielon-toxic',
        name: 'Radioaktywny Mutant',
        rarity: 'Mityczny',
        inkColor: '#14532d',
        fillColor: '#84cc16',
        accentColor: '#14532d',
        secondaryColor: '#ecfccb',
        accessory: 'spark',
        description: 'Świecący w ciemności mutant ociekający zieloną mazią.',
      },
      {
        id: 'kregielon-phantom',
        name: 'Upiór z Katakumb',
        rarity: 'Legendarny',
        inkColor: '#2e1065',
        fillColor: '#581c87',
        accentColor: '#e879f9',
        secondaryColor: '#f3e8ff',
        accessory: 'flames',
        description: 'Mroczna zjawa emanująca widmowym, fioletowym ogniem.',
      },
      {
        id: 'kregielon-hyper',
        name: 'Lawowy Krater',
        rarity: 'Hiperskin',
        inkColor: '#1c1917',
        fillColor: '#292524',
        accentColor: '#f97316',
        secondaryColor: '#fde047',
        accessory: 'flames',
        description: 'Popękana skała wulkaniczna z wrzącą, złocistą lawą w środku!',
      },
    ],
  },
  {
    id: 'admiros',
    name: 'Admiros',
    subtitle: 'Łysy Mistrz z Napisem BRODA',
    notebookStatus: 'ALIVE',
    rarity: 'Legendarny',
    maxHp: 178,
    speed: 338,
    jumpForce: 560,
    doubleJump: true,
    description: 'Łysy wojownik w okularach z długą brązową brodą i napisem BRODA na koszulce! Posiada podwójny skok i potężny wir brody.',
    powers: {
      basic: {
        id: 'admiros-basic',
        slot: 'basic',
        name: 'Runiczny Strzał',
        description: 'Wystrzeliwuje magiczną kulę atramentu z czubka długiej brody.',
        cooldownMs: 430,
        damage: 22,
        range: 620,
        kind: 'projectile',
        color: '#92400e',
      },
      special: {
        id: 'admiros-special',
        slot: 'special',
        name: 'Zamaszysta Broda',
        description: 'Wir długiej brązowej brody odrzucający wrogów dookoła!',
        cooldownMs: 3600,
        damage: 34,
        range: 175,
        kind: 'spin',
        color: '#78350f',
      },
      ultimate: {
        id: 'admiros-ult',
        slot: 'ultimate',
        name: 'Huragan Długiej Brody',
        description: 'Mocarna burza brody przyciągająca i miażdżąca rywali!',
        cooldownMs: 0,
        damage: 64,
        range: 280,
        kind: 'spiral',
        color: '#b45309',
      },
    },
    skins: [
      {
        id: 'default',
        name: 'Klasyczny BRODA',
        rarity: 'Zwykły',
        inkColor: '#451a03',
        fillColor: '#2563eb',
        accentColor: '#92400e',
        secondaryColor: '#78350f',
        accessory: 'glasses',
        description: 'Łysy, w okularach, z brązową brodą i koszulką z napisem BRODA.',
      },
      {
        id: 'admiros-referee',
        name: 'Sędzia BRODA',
        rarity: 'Zwykły',
        inkColor: '#0f172a',
        fillColor: '#f8fafc',
        accentColor: '#0f172a',
        secondaryColor: '#e2e8f0',
        accessory: 'glasses',
        description: 'W biało-czarnej koszulce w paski z gwizdkiem i surową brodą.',
      },
      {
        id: 'admiros-chef',
        name: 'Szef Kuchni BRODA',
        rarity: 'Rzadki',
        inkColor: '#450a0a',
        fillColor: '#ffffff',
        accentColor: '#dc2626',
        secondaryColor: '#f1f5f9',
        accessory: 'glasses',
        description: 'Kuchenny fartuch, czerwona apaszka i perfekcyjnie przycięta broda.',
      },
      {
        id: 'admiros-lumber',
        name: 'Drwal BRODA',
        rarity: 'Bardzo Rzadki',
        inkColor: '#450a0a',
        fillColor: '#b91c1c',
        accentColor: '#18181b',
        secondaryColor: '#fca5a5',
        accessory: 'glasses',
        description: 'Flanelowa koszula w kratę i gęsta, ruda broda z głębokiego lasu.',
      },
      {
        id: 'admiros-wizard',
        name: 'Czarnoksiężnik BRODA',
        rarity: 'Epicki',
        inkColor: '#1e1b4b',
        fillColor: '#3730a3',
        accentColor: '#facc15',
        secondaryColor: '#c7d2fe',
        accessory: 'glasses',
        description: 'Gwiaździsta szata indygo i majestatyczna, srebrzysta broda maga.',
      },
      {
        id: 'admiros-viking',
        name: 'Wiking BRODA',
        rarity: 'Mityczny',
        inkColor: '#4c0519',
        fillColor: '#9f1239',
        accentColor: '#fbbf24',
        secondaryColor: '#fde68a',
        accessory: 'headband',
        description: 'Rogaty hełm północy, runy wojenne i zapleciona blond broda.',
      },
      {
        id: 'admiros-santa',
        name: 'Mikołaj BRODA',
        rarity: 'Legendarny',
        inkColor: '#7f1d1d',
        fillColor: '#dc2626',
        accentColor: '#f8fafc',
        secondaryColor: '#bae6fd',
        accessory: 'glasses',
        description: 'Świąteczny czerwony strój i puszysta, śnieżnobiała broda!',
      },
      {
        id: 'admiros-hyper',
        name: 'Astralny BRODA',
        rarity: 'Hiperskin',
        inkColor: '#2e1065',
        fillColor: '#7c3aed',
        accentColor: '#38bdf8',
        secondaryColor: '#f0abfc',
        accessory: 'glasses',
        description: 'Lewitująca, świecąca broda pełna astralnych iskier i gwiazd!',
      },
    ],
  },
  {
    id: 'takis',
    name: 'Takis',
    subtitle: 'Długi Niebieski Chrupek',
    notebookStatus: 'ALIVE',
    rarity: 'Rzadki',
    maxHp: 116,
    speed: 372,
    jumpForce: 570,
    doubleJump: true,
    description: 'Rzadki, długi, zawinięty niebieski chrupek Takis Blue Heat! Ultraszybki, z podwójnym skokiem i ostrym chrupiącym ogniem.',
    powers: {
      basic: {
        id: 'takis-basic',
        slot: 'basic',
        name: 'Niebieski Pył Heat',
        description: 'Wystrzeliwuje ostre niebieskie iskry przyprawy Takis.',
        cooldownMs: 435,
        damage: 15,
        range: 610,
        kind: 'projectile',
        color: '#2563eb',
      },
      special: {
        id: 'takis-special',
        slot: 'special',
        name: 'Ostra Rolka',
        description: 'Błyskawiczny obrót i natarcie chrupka z odrzutem.',
        cooldownMs: 3300,
        damage: 22,
        range: 205,
        kind: 'roll',
        color: '#1d4ed8',
      },
      ultimate: {
        id: 'takis-ult',
        slot: 'ultimate',
        name: 'Eksplozja Blue Heat',
        description: 'Potężna fala niebieskiego ognia i przypraw paraliżująca wrogów!',
        cooldownMs: 0,
        damage: 42,
        range: 290,
        kind: 'roar',
        color: '#3b82f6',
      },
    },
    skins: [
      {
        id: 'default',
        name: 'Takis Blue Heat',
        rarity: 'Zwykły',
        inkColor: '#1e3a8a',
        fillColor: '#2563eb',
        accentColor: '#38bdf8',
        secondaryColor: '#60a5fa',
        accessory: 'none',
        description: 'Długi, zawinięty niebieski chrupek Takis.',
      },
      {
        id: 'takis-bbq',
        name: 'Wędzone BBQ',
        rarity: 'Zwykły',
        inkColor: '#431407',
        fillColor: '#7c2d12',
        accentColor: '#f97316',
        secondaryColor: '#fed7aa',
        accessory: 'none',
        description: 'Chrupiąca przekąska w słodko-dymnej marynacie z grilla.',
      },
      {
        id: 'takis-nacho',
        name: 'Serowy Nacho',
        rarity: 'Rzadki',
        inkColor: '#78350f',
        fillColor: '#f59e0b',
        accentColor: '#b45309',
        secondaryColor: '#fef08a',
        accessory: 'none',
        description: 'Złocisty chrupek obsypany grubą warstwą pikantnego cheddara.',
      },
      {
        id: 'takis-fuego',
        name: 'Takis Fuego',
        rarity: 'Bardzo Rzadki',
        inkColor: '#450a0a',
        fillColor: '#dc2626',
        accentColor: '#7f1d1d',
        secondaryColor: '#facc15',
        accessory: 'flames',
        description: 'Kultowy, piekielnie ostry smak chili i kwaśnej limonki!',
      },
      {
        id: 'takis-nitro',
        name: 'Nitro Limonka',
        rarity: 'Epicki',
        inkColor: '#14532d',
        fillColor: '#84cc16',
        accentColor: '#ef4444',
        secondaryColor: '#d9f99d',
        accessory: 'spark',
        description: 'Wybuchowe połączenie kwaśnej limonki i ostrego habanero.',
      },
      {
        id: 'takis-cherry',
        name: 'Kwaśna Wiśnia',
        rarity: 'Mityczny',
        inkColor: '#4c0519',
        fillColor: '#9f1239',
        accentColor: '#f472b6',
        secondaryColor: '#ffe4e6',
        accessory: 'spark',
        description: 'Ciemnowiśniowa edycja limitowana o cierpkim, bąbelkowym uderzeniu.',
      },
      {
        id: 'takis-dragon',
        name: 'Chili Habanero',
        rarity: 'Legendarny',
        inkColor: '#1c1917',
        fillColor: '#1c1917',
        accentColor: '#ef4444',
        secondaryColor: '#fb923c',
        accessory: 'flames',
        description: 'Przypalony na węglu, najostrzejszy chrupek w całej szkole!',
      },
      {
        id: 'takis-hyper',
        name: 'Galaktyczna Fala',
        rarity: 'Hiperskin',
        inkColor: '#1e3a8a',
        fillColor: '#2563eb',
        accentColor: '#ec4899',
        secondaryColor: '#fde047',
        accessory: 'spark',
        description: 'Elektryzujący kobalt, róż i błyskawice kosmicznego chrupnięcia!',
      },
      {
        id: 'takis-hyper-supernova',
        name: 'Supernowa Plazmy',
        rarity: 'Hiperskin',
        inkColor: '#3b0764',
        fillColor: '#c026d3',
        accentColor: '#facc15',
        secondaryColor: '#67e8f9',
        accessory: 'flames',
        description: 'Rozgrzany do białości chrupek z fioletowej plazmy, złotych rogów i ognia gwiazd!',
      },
    ],
  },
  {
    id: 'klucz',
    name: 'Klucz',
    subtitle: 'Epicki Klucz z Ludzką Twarzą',
    notebookStatus: 'ALIVE',
    rarity: 'Epicki',
    maxHp: 144,
    speed: 366,
    jumpForce: 565,
    doubleJump: true,
    description:
      'Epicki metalowy klucz z wyraźnymi ludzkimi oczami, brwiami i ustami! Posiada podwójny skok, zamyka rywali w pułapce zamka i strzela zębami klucza.',
    powers: {
      basic: {
        id: 'klucz-basic',
        slot: 'basic',
        name: 'Rzut Kluczykiem',
        description: 'Wystrzeliwuje obracający się ostry klucz przez całą linię zeszytu.',
        cooldownMs: 420,
        damage: 18,
        range: 630,
        kind: 'projectile',
        color: '#eab308',
      },
      special: {
        id: 'klucz-special',
        slot: 'special',
        name: 'Zatrzask Zamka',
        description: 'Zamyka pobliskich wrogów w kłódce na 1.2s i spowalnia ich ruchy!',
        cooldownMs: 4100,
        damage: 28,
        range: 175,
        kind: 'trap',
        color: '#d97706',
      },
      ultimate: {
        id: 'klucz-ult',
        slot: 'ultimate',
        name: 'Złoty Wytrych Antka',
        description: 'Potężne uderzenie wielkim kluczem, które ogłusza i odrzuca całą okolicę!',
        cooldownMs: 0,
        damage: 54,
        range: 280,
        kind: 'slam',
        color: '#f59e0b',
      },
    },
    skins: [
      {
        id: 'default',
        name: 'Mosiężny Klucz',
        rarity: 'Zwykły',
        inkColor: '#78350f',
        fillColor: '#facc15',
        accentColor: '#d97706',
        secondaryColor: '#fef3c7',
        accessory: 'none',
        description: 'Klasyczny złocisty klucz z ludzkimi oczami i ustami.',
      },
      {
        id: 'klucz-rust',
        name: 'Zardzewiały Antyk',
        rarity: 'Zwykły',
        inkColor: '#431407',
        fillColor: '#9a3412',
        accentColor: '#57534e',
        secondaryColor: '#fdba74',
        accessory: 'none',
        description: 'Stary klucz znaleziony na szkolnym strychu pokryty patyną i rdzą.',
      },
      {
        id: 'klucz-steel',
        name: 'Srebrny Wytrych',
        rarity: 'Rzadki',
        inkColor: '#1e293b',
        fillColor: '#cbd5e1',
        accentColor: '#334155',
        secondaryColor: '#f8fafc',
        accessory: 'glasses',
        description: 'Precyzyjnie wypolerowany srebrny klucz mistrza ślusarstwa.',
      },
      {
        id: 'klucz-pirate',
        name: 'Klucz Skarbca',
        rarity: 'Bardzo Rzadki',
        inkColor: '#064e3b',
        fillColor: '#059669',
        accentColor: '#facc15',
        secondaryColor: '#a7f3d0',
        accessory: 'crown',
        description: 'Otwiera ukryty skarbiec z klejnotami z jadeitu i mosiądzu.',
      },
      {
        id: 'klucz-cyber',
        name: 'Klucz Elektroniczny',
        rarity: 'Epicki',
        inkColor: '#083344',
        fillColor: '#06b6d4',
        accentColor: '#0f172a',
        secondaryColor: '#67e8f9',
        accessory: 'cyber',
        description: 'Jedyna w pełni cyfrowa karta-klucz ze świecącymi ścieżkami!',
      },
      {
        id: 'klucz-sapphire',
        name: 'Szafirowy Masterkey',
        rarity: 'Mityczny',
        inkColor: '#172554',
        fillColor: '#1d4ed8',
        accentColor: '#38bdf8',
        secondaryColor: '#dbeafe',
        accessory: 'spark',
        description: 'Wykuty z głębokiego, lśniącego błękitnego szafiru.',
      },
      {
        id: 'klucz-mateo',
        name: 'Mateo o algo',
        rarity: 'Mityczny',
        inkColor: '#1e1b4b',
        fillColor: '#6366f1',
        accentColor: '#34d399',
        secondaryColor: '#fef08a',
        accessory: 'glasses',
        description: 'Legendarny klucz w stylowej czapce z daszkiem do tyłu i gwiazdą Mateo!',
      },
      {
        id: 'klucz-dyrektor',
        name: 'Pieczęć Dyrektora',
        rarity: 'Legendarny',
        inkColor: '#4c0519',
        fillColor: '#881337',
        accentColor: '#facc15',
        secondaryColor: '#fef3c7',
        accessory: 'crown',
        description: 'Otwiera absolutnie każde drzwi w całej szkole.',
      },
      {
        id: 'klucz-hyper',
        name: 'Brama Wymiarów',
        rarity: 'Hiperskin',
        inkColor: '#2e1065',
        fillColor: '#7c3aed',
        accentColor: '#f59e0b',
        secondaryColor: '#22d3ee',
        accessory: 'cyber',
        description: 'Przekręca zamki między równoległymi światami zeszytów!',
      },
    ],
  },
  {
    id: 'marchewkowy-kolor',
    name: 'Marchewkowy Kolor',
    subtitle: 'Chrupiąca Marchewka z Marginesu',
    notebookStatus: 'ALIVE',
    rarity: 'Zwykły',
    maxHp: 122,
    speed: 346,
    jumpForce: 565,
    doubleJump: true,
    description:
      'Zwinna zwykła marchewka z zieloną natką! Strzela chrupiącymi mini-marchewkami, wykonuje szybki korzenny zryw i zrzuca deszcz marchewek z nieba.',
    powers: {
      basic: {
        id: 'marchew-basic',
        slot: 'basic',
        name: 'Chrupiący Strzał',
        description: 'Wystrzeliwuje ostrą marchewkę lecącą daleko przez całą arenę.',
        cooldownMs: 440,
        damage: 13,
        range: 600,
        kind: 'projectile',
        color: '#f97316',
      },
      special: {
        id: 'marchew-special',
        slot: 'special',
        name: 'Korzenny Zryw',
        description: 'Szybki skok do przodu z chrupiącym uderzeniem w pobliskich rywali.',
        cooldownMs: 3600,
        damage: 17,
        range: 195,
        kind: 'dash',
        color: '#65a30d',
      },
      ultimate: {
        id: 'marchew-ult',
        slot: 'ultimate',
        name: 'Deszcz Marchewek',
        description: 'Zrzuca z góry salwę pięciu gigantycznych marchewek prosto na cel!',
        cooldownMs: 0,
        damage: 35,
        range: 270,
        kind: 'rain',
        color: '#ea580c',
      },
    },
    skins: [
      {
        id: 'default',
        name: 'Pomarańczowy Korzeń',
        rarity: 'Zwykły',
        inkColor: '#7c2d12',
        fillColor: '#f97316',
        accentColor: '#16a34a',
        secondaryColor: '#fdba74',
        accessory: 'none',
        description: 'Soczysta pomarańczowa marchewka ze świeżą natką.',
      },
      {
        id: 'marchew-baby',
        name: 'Słodka Marchewka',
        rarity: 'Zwykły',
        inkColor: '#9a3412',
        fillColor: '#fdba74',
        accentColor: '#4ade80',
        secondaryColor: '#ffedd5',
        accessory: 'none',
        description: 'Młodziutka, chrupiąca marchewka prosto z wiosennej grządki.',
      },
      {
        id: 'marchew-guacamole',
        name: 'Guacamole',
        rarity: 'Rzadki',
        inkColor: '#1a2e05',
        fillColor: '#65a30d',
        accentColor: '#ef4444',
        secondaryColor: '#bef264',
        accessory: 'spark',
        description: 'Kremowe zielone guacamole z kawałkami pomidora i limonki!',
      },
      {
        id: 'marchew-fioletowa',
        name: 'Fioletowa Odmiana',
        rarity: 'Bardzo Rzadki',
        inkColor: '#3b0764',
        fillColor: '#7e22ce',
        accentColor: '#16a34a',
        secondaryColor: '#e9d5ff',
        accessory: 'headband',
        description: 'Rzadka ogrodowa odmiana o głębokim, bakłażanowym kolorze.',
      },
      {
        id: 'marchew-soup',
        name: 'Marchewka z Rosołu',
        rarity: 'Epicki',
        inkColor: '#78350f',
        fillColor: '#fbbf24',
        accentColor: '#16a34a',
        secondaryColor: '#fef9c3',
        accessory: 'glasses',
        description: 'Pływająca w złocistym, niedzielnym rosole z oczkami tłuszczu i pietruszką!',
      },
      {
        id: 'marchew-salsa',
        name: 'Pikantna Salsa',
        rarity: 'Mityczny',
        inkColor: '#450a0a',
        fillColor: '#ef4444',
        accentColor: '#84cc16',
        secondaryColor: '#fde047',
        accessory: 'flames',
        description: 'Ostry dip pomidorowy z papryczką i świeżą kolendrą.',
      },
      {
        id: 'marchew-gold',
        name: 'Bursztynowy Korzeń',
        rarity: 'Legendarny',
        inkColor: '#78350f',
        fillColor: '#d97706',
        accentColor: '#fb923c',
        secondaryColor: '#fef3c7',
        accessory: 'crown',
        description: 'Prześwietlona, lśniąca marchewka zatopiona w bałtyckim bursztynie.',
      },
      {
        id: 'marchew-hyper',
        name: 'Gwiezdna Natka',
        rarity: 'Hiperskin',
        inkColor: '#1e1b4b',
        fillColor: '#312e81',
        accentColor: '#2dd4bf',
        secondaryColor: '#c7d2fe',
        accessory: 'halo',
        description: 'Kosmiczna marchewka w kolorze indygo z turkusowym blaskiem gwiazd!',
      },
    ],
  },
  {
    id: 'mysi-ninja',
    name: 'Mysi Ninja',
    subtitle: 'Biała Gumka z Narysowaną Myszą',
    notebookStatus: 'ALIVE',
    rarity: 'Bardzo Rzadki',
    maxHp: 118,
    speed: 382,
    jumpForce: 578,
    doubleJump: true,
    description:
      'Bardzo rzadka biała szkolna gumka z narysowaną myszą-ninja i wyraźnym niebieskim konturem! Posiada podwójny skok, rzuca wirującymi shurikenami i znika w obłoku opiłków.',
    powers: {
      basic: {
        id: 'mysi-basic',
        slot: 'basic',
        name: 'Rzut Shurikenem',
        description: 'Wystrzeliwuje szybki, wirujący niebieski shuriken.',
        cooldownMs: 400,
        damage: 15,
        range: 640,
        kind: 'projectile',
        color: '#2563eb',
      },
      special: {
        id: 'mysi-special',
        slot: 'special',
        name: 'Cień Gumki',
        description: 'Błyskawiczny teleport do przodu w obłoku biało-niebieskich opiłków!',
        cooldownMs: 3300,
        damage: 24,
        range: 240,
        kind: 'blink',
        color: '#3b82f6',
      },
      ultimate: {
        id: 'mysi-ult',
        slot: 'ultimate',
        name: 'Burza Shurikenów',
        description: 'Wypuszcza salwę trzech potężnych shurikenów przecinających całą arenę!',
        cooldownMs: 0,
        damage: 46,
        range: 540,
        kind: 'triangles',
        color: '#1d4ed8',
      },
    },
    skins: [
      {
        id: 'default',
        name: 'Biała Gumka Myszka',
        rarity: 'Zwykły',
        inkColor: '#1d4ed8',
        fillColor: '#ffffff',
        accentColor: '#2563eb',
        secondaryColor: '#dbeafe',
        accessory: 'headband',
        description: 'Klasyczna biała gumka szkolna z narysowaną myszą-ninja i niebieskim konturem.',
      },
      {
        id: 'mysi-emerald',
        name: 'Szmaragdowy Liść',
        rarity: 'Rzadki',
        inkColor: '#047857',
        fillColor: '#d1fae5',
        accentColor: '#10b981',
        secondaryColor: '#ffffff',
        accessory: 'headband',
        description: 'Zielona gumka z lasu bambusowego z szmaragdowym rysunkiem myszy i opaską liścia!',
      },
      {
        id: 'mysi-magma',
        name: 'Ognista Gumka',
        rarity: 'Epicki',
        inkColor: '#991b1b',
        fillColor: '#fb923c',
        accentColor: '#fef08a',
        secondaryColor: '#dc2626',
        accessory: 'spark',
        description: 'Rozżarzona pomarańczowo-karmazynowa gumka otoczona żywymi płomieniami i iskrami!',
      },
      {
        id: 'mysi-amethyst',
        name: 'Ametystowy Cień',
        rarity: 'Epicki',
        inkColor: '#581c87',
        fillColor: '#c084fc',
        accentColor: '#f472b6',
        secondaryColor: '#f3e8ff',
        accessory: 'cyber',
        description: 'Fioletowa kryształowa gumka z różowym wizjerem i migotliwą poświatą!',
      },
      {
        id: 'mysi-crimson',
        name: 'Karmazynowy Ronin',
        rarity: 'Mityczny',
        inkColor: '#9f1239',
        fillColor: '#e11d48',
        accentColor: '#fb923c',
        secondaryColor: '#ffe4e6',
        accessory: 'crown',
        description: 'Samotny mistrz gumki w szerokim kapeluszu ronina i płonącej szarfie!',
      },
      {
        id: 'mysi-jade-dragon',
        name: 'Jadeitowy Smok',
        rarity: 'Mityczny',
        inkColor: '#0f766e',
        fillColor: '#2dd4bf',
        accentColor: '#facc15',
        secondaryColor: '#ccfbf1',
        accessory: 'crown',
        description: 'Morska jadeitowa gumka ze złotymi rogami smoka i świetlistym ogonem!',
      },
      {
        id: 'mysi-lotus',
        name: 'Kwiat Lotosu',
        rarity: 'Legendarny',
        inkColor: '#6d28d9',
        fillColor: '#f5f3ff',
        accentColor: '#a855f7',
        secondaryColor: '#ffffff',
        accessory: 'halo',
        description: 'Spokojna perłowo-lawendowa gumka z kwitnącym lotosem i aureolą!',
      },
      {
        id: 'mysi-kitsune',
        name: 'Duch Kitsune',
        rarity: 'Legendarny',
        inkColor: '#b91c1c',
        fillColor: '#fffbeb',
        accentColor: '#ef4444',
        secondaryColor: '#fde68a',
        accessory: 'crown',
        description: 'Mistyczna kremowa gumka z lisią maską kitsune, złotymi wstęgami i płatkami sakury!',
      },
      {
        id: 'mysi-gold-ronin',
        name: 'Złoty Cesarz',
        rarity: 'Legendarny',
        inkColor: '#92400e',
        fillColor: '#fde68a',
        accentColor: '#f59e0b',
        secondaryColor: '#fffbeb',
        accessory: 'crown',
        description: 'Lśniąca złota gumka z cesarskim hełmem i bursztynową aurą zwycięzcy!',
      },
      {
        id: 'mysi-hyper',
        name: 'Piorunowa Myszka',
        rarity: 'Hiperskin',
        inkColor: '#1d4ed8',
        fillColor: '#38bdf8',
        accentColor: '#facc15',
        secondaryColor: '#e0f2fe',
        accessory: 'cyber',
        description: 'Najszybsza gumka w zeszycie otoczona błękitno-żółtymi iskrami!',
      },
      {
        id: 'mysi-nova-hyper',
        name: 'Szkarłatna Supernowa',
        rarity: 'Hiperskin',
        inkColor: '#881337',
        fillColor: '#fb7185',
        accentColor: '#fde047',
        secondaryColor: '#fff1f2',
        accessory: 'crown',
        description: 'Kosmiczna malinowo-złota gumka promieniująca gorącą energią supernowej!',
      },
    ],
  },
];

export const EMOTES: EmoteDefinition[] = [
  {
    id: 'gg-antek',
    name: 'Zeszytowe GG!',
    rarity: 'Zwykły',
    symbol: 'GG!',
    phrase: 'Dobra walka!',
    bgColor: '#dbeafe',
    inkColor: '#1d4ed8',
  },
  {
    id: 'marchew-chrup',
    name: 'Chrupiące Zwycięstwo',
    rarity: 'Zwykły',
    symbol: '🥕',
    phrase: 'Chrup!',
    bgColor: '#ffedd5',
    inkColor: '#c2410c',
  },
  {
    id: 'koronka-flex',
    name: 'Błysk Koronki',
    rarity: 'Rzadki',
    symbol: '♛',
    phrase: 'Król areny!',
    bgColor: '#fef3c7',
    inkColor: '#b45309',
  },
  {
    id: 'haha-tusz',
    name: 'Atramentowy Śmiech',
    rarity: 'Rzadki',
    symbol: 'xD',
    phrase: 'Haha!',
    bgColor: '#dcfce7',
    inkColor: '#15803d',
  },
  {
    id: 'klucz-ok',
    name: 'Mrugnięcie Klucza',
    rarity: 'Epicki',
    symbol: '🗝️',
    phrase: 'Zamknięte!',
    bgColor: '#fef9c3',
    inkColor: '#a16207',
  },
  {
    id: 'broda-boss',
    name: 'Broda Musi Być',
    rarity: 'Epicki',
    symbol: '🧔',
    phrase: 'BRODA!',
    bgColor: '#ffedd5',
    inkColor: '#9a3412',
  },
  {
    id: 'turbo-skok',
    name: 'Turbo Unik',
    rarity: 'Epicki',
    symbol: '⚡',
    phrase: 'Nie trafisz!',
    bgColor: '#ecfeff',
    inkColor: '#0e7490',
  },
  {
    id: 'blue-heat',
    name: 'Ogień Takis',
    rarity: 'Bardzo Rzadki',
    symbol: '🔥',
    phrase: 'Ostro!',
    bgColor: '#e0f2fe',
    inkColor: '#0369a1',
  },
  {
    id: 'szok-klej',
    name: 'Co Jest?!',
    rarity: 'Bardzo Rzadki',
    symbol: '?!',
    phrase: 'Niesamowite!',
    bgColor: '#fae8ff',
    inkColor: '#86198f',
  },
  {
    id: 'mistrz-zeszytu',
    name: 'Złoty Zeszyt',
    rarity: 'Legendarny',
    symbol: '★',
    phrase: 'Legenda!',
    bgColor: '#fef08a',
    inkColor: '#854d0e',
  },
];

export function getEmoteById(id?: string): EmoteDefinition {
  return EMOTES.find((e) => e.id === id) || EMOTES[0];
}

export const BATTLE_PASS_TIERS: BattlePassTier[] = [
  { tier: 1, requiredCrowns: 10, title: 'Pierwszy Zapas Monet', rewardType: 'coins', amount: 85 },
  { tier: 2, requiredCrowns: 24, title: 'Emotka: Chrup!', rewardType: 'emote', emoteId: 'marchew-chrup' },
  { tier: 3, requiredCrowns: 40, title: 'Sakiewka Ucznia', rewardType: 'coins', amount: 110 },
  { tier: 4, requiredCrowns: 60, title: 'Darmowa Śniadaniówka', rewardType: 'chest', chestId: 'klasyczna' },
  { tier: 5, requiredCrowns: 85, title: 'Sakiewka Antka', rewardType: 'coins', amount: 130 },
  { tier: 6, requiredCrowns: 115, title: 'Emotka: Błysk Koronki', rewardType: 'emote', emoteId: 'koronka-flex' },
  { tier: 7, requiredCrowns: 150, title: 'Zwykła Postać: Marchewkowy Kolor!', rewardType: 'fighter', fighterId: 'marchewkowy-kolor' },
  { tier: 8, requiredCrowns: 190, title: 'Skin: Guacamole (Marchewkowy Kolor)', rewardType: 'skin', fighterId: 'marchewkowy-kolor', skinId: 'marchew-guacamole' },
  { tier: 9, requiredCrowns: 235, title: 'Emotka: Atramentowy Śmiech', rewardType: 'emote', emoteId: 'haha-tusz' },
  { tier: 10, requiredCrowns: 285, title: 'Śniadaniówka Styl', rewardType: 'chest', chestId: 'skiny' },
  { tier: 11, requiredCrowns: 340, title: 'Emotka: Ogień Takis', rewardType: 'emote', emoteId: 'blue-heat' },
  { tier: 12, requiredCrowns: 400, title: 'Skin: Kwaśna Antonówka', rewardType: 'skin', fighterId: 'woren', skinId: 'woren-green' },
  { tier: 13, requiredCrowns: 465, title: 'Śniadaniówka Turbo!', rewardType: 'chest', chestId: 'turbo' },
  { tier: 14, requiredCrowns: 535, title: 'Emotka: Broda Musi Być', rewardType: 'emote', emoteId: 'broda-boss' },
  { tier: 15, requiredCrowns: 610, title: 'Wielka Nagroda Monet', rewardType: 'coins', amount: 260 },
  { tier: 16, requiredCrowns: 690, title: 'Epicka Postać: Klucz!', rewardType: 'fighter', fighterId: 'klucz' },
  { tier: 17, requiredCrowns: 775, title: 'Emotka: Turbo Unik', rewardType: 'emote', emoteId: 'turbo-skok' },
  { tier: 18, requiredCrowns: 865, title: 'Zapas Mistrza', rewardType: 'coins', amount: 310 },
  { tier: 19, requiredCrowns: 960, title: 'Skin: Klucz Elektroniczny', rewardType: 'skin', fighterId: 'klucz', skinId: 'klucz-cyber' },
  { tier: 20, requiredCrowns: 1065, title: 'Śniadaniówka Mistrza Antka!', rewardType: 'chest', chestId: 'mistrzowska' },
  { tier: 21, requiredCrowns: 1180, title: 'Skarbiec Biurka', rewardType: 'coins', amount: 380 },
  { tier: 22, requiredCrowns: 1300, title: 'Emotka: Złoty Zeszyt', rewardType: 'emote', emoteId: 'mistrz-zeszytu' },
  { tier: 23, requiredCrowns: 1435, title: 'Skin: Złote Jabłko', rewardType: 'skin', fighterId: 'woren', skinId: 'woren-gold' },
  { tier: 24, requiredCrowns: 1580, title: 'Skin: Ognista Gumka', rewardType: 'skin', fighterId: 'mysi-ninja', skinId: 'mysi-magma' },
  { tier: 25, requiredCrowns: 1735, title: 'Druga Śniadaniówka Mistrza!', rewardType: 'chest', chestId: 'mistrzowska' },
  { tier: 26, requiredCrowns: 1900, title: 'Skin: Bursztynowy Korzeń', rewardType: 'skin', fighterId: 'marchewkowy-kolor', skinId: 'marchew-gold' },
];

export const CHEST_TYPES: ChestDefinition[] = [
  {
    id: 'mini',
    name: 'Mini Śniadaniówka',
    subtitle: 'Budżetowa Paczka · Stała cena 70',
    cost: 70,
    description:
      'Mniejsza niebieska śniadaniówka za pół ceny! Idealna na start — daje drobne monety, Tarczę Koronek, emotki oraz małą szansę na skin lub postać.',
    accentColor: '#38bdf8',
    weights: {
      Zwykły: 72,
      Rzadki: 24,
      'Bardzo Rzadki': 4,
      Epicki: 0,
      Legendarny: 0,
    },
    skinWeights: {
      Zwykły: 52,
      Rzadki: 36,
      'Bardzo Rzadki': 10,
      Epicki: 2,
      Mityczny: 0,
      Legendarny: 0,
      Hiperskin: 0,
    },
    fighterDropChance: 0.04,
    dropRates: {
      fighter: 4,
      skin: 10,
      emote: 10,
      crownPack: 10,
      snackCoins: 50,
      coinBooster: 8,
      crownShield: 8,
    },
  },
  {
    id: 'klasyczna',
    name: 'Śniadaniówka Antek',
    subtitle: 'Codzienna Paczka · Stała cena 140',
    cost: 140,
    description:
      'Klasyczna śniadaniówka szkolna: daje emotki, Paczki Koronek, Tarczę Koronek, Mnożniki Monet x2, monety oraz dropy skinów i postaci (w tym Mysi Ninja).',
    accentColor: '#2563eb',
    weights: {
      Zwykły: 45,
      Rzadki: 32,
      'Bardzo Rzadki': 14,
      Epicki: 7,
      Legendarny: 2,
    },
    skinWeights: {
      Zwykły: 18,
      Rzadki: 32,
      'Bardzo Rzadki': 22,
      Epicki: 14,
      Mityczny: 7,
      Legendarny: 5,
      Hiperskin: 2,
    },
    fighterDropChance: 0.09,
    dropRates: {
      fighter: 9,
      skin: 18,
      emote: 17,
      crownPack: 16,
      snackCoins: 20,
      coinBooster: 11,
      crownShield: 9,
    },
  },
  {
    id: 'skiny',
    name: 'Śniadaniówka Antek: Styl',
    subtitle: 'Skiny, Emotki i Tarcza · Stała cena 160',
    cost: 160,
    description:
      'Paczka kosmetyczna! Największa szansa na nowe skiny (w tym Mityczne i Hiperskiny), emotki, Koronki, Tarczę Koronek, monety i Mnożnik Monet x2.',
    accentColor: '#059669',
    weights: {
      Zwykły: 0,
      Rzadki: 42,
      'Bardzo Rzadki': 26,
      Epicki: 23,
      Legendarny: 9,
    },
    skinWeights: {
      Zwykły: 8,
      Rzadki: 25,
      'Bardzo Rzadki': 24,
      Epicki: 20,
      Mityczny: 11,
      Legendarny: 8,
      Hiperskin: 4,
    },
    fighterDropChance: 0,
    dropRates: {
      fighter: 0,
      skin: 38,
      emote: 21,
      crownPack: 13,
      snackCoins: 8,
      coinBooster: 10,
      crownShield: 10,
    },
  },
  {
    id: 'turbo',
    name: 'Śniadaniówka Antek Turbo',
    subtitle: 'Złoty Termos · Stała cena 320',
    cost: 320,
    description:
      'Wzmocniona paczka z większą pulą Mitycznych i Hiperskinów, Mnożnikiem Monet x2 (3 mecze), Tarczą Koronek (2 mecze), Koronkami i wysoką szansą na wojownika!',
    accentColor: '#d97706',
    weights: {
      Zwykły: 12,
      Rzadki: 32,
      'Bardzo Rzadki': 28,
      Epicki: 21,
      Legendarny: 7,
    },
    skinWeights: {
      Zwykły: 2,
      Rzadki: 20,
      'Bardzo Rzadki': 23,
      Epicki: 23,
      Mityczny: 15,
      Legendarny: 12,
      Hiperskin: 5,
    },
    fighterDropChance: 0.16,
    dropRates: {
      fighter: 16,
      skin: 20,
      emote: 14,
      crownPack: 15,
      snackCoins: 14,
      coinBooster: 11,
      crownShield: 10,
    },
  },
  {
    id: 'mistrzowska',
    name: 'Śniadaniówka Mistrza Antka',
    subtitle: 'Najwyższe Rzadkości · Stała cena 440',
    cost: 440,
    description:
      'Mistrzowska śniadaniówka Antka! Największe szanse na Mityczne, Legendarne i Hiperskiny, Mnożnik Monet x2 (5 meczów), Tarczę Koronek (3 mecze) i najwyższą szansę na postać.',
    accentColor: '#7c3aed',
    weights: {
      Zwykły: 4,
      Rzadki: 22,
      'Bardzo Rzadki': 30,
      Epicki: 30,
      Legendarny: 14,
    },
    skinWeights: {
      Zwykły: 0,
      Rzadki: 10,
      'Bardzo Rzadki': 18,
      Epicki: 24,
      Mityczny: 22,
      Legendarny: 17,
      Hiperskin: 9,
    },
    fighterDropChance: 0.2,
    dropRates: {
      fighter: 20,
      skin: 24,
      emote: 13,
      crownPack: 16,
      snackCoins: 8,
      coinBooster: 10,
      crownShield: 9,
    },
  },
];

export const EXCLUDED_BLACK_CHARACTERS = [
  { name: 'Bóg', reason: 'Narysowany czarnym ołówkiem — wykluczony z areny' },
  { name: 'Tajemniczy Peleryniarz', reason: 'Narysowany czarnym ołówkiem — wykluczony z areny' },
  { name: 'Śmierć', reason: 'Narysowana czarnym ołówkiem — wykluczona z areny' },
];

export function getFighterById(id: string): FighterDefinition {
  return FIGHTERS.find((f) => f.id === id) || FIGHTERS[0];
}

export function getFighterMaxJumps(def: FighterDefinition): number {
  return Math.max(1, def.maxJumps ?? (def.doubleJump ? 2 : 1));
}

export function getSkinForFighter(fighterId: string, skinId: string): FighterSkin {
  const fighter = getFighterById(fighterId);
  return fighter.skins.find((s) => s.id === skinId) || fighter.skins[0];
}

export interface RandomBotPick {
  fighter: FighterDefinition;
  skinId: string;
}

const recentBotSkinByFighter = new Map<string, string[]>();

/** Picks a bot skin while avoiding the last 2 skins used for that fighter and any in-match duplicate. */
export function pickNonRepeatingBotSkin(
  fighter: FighterDefinition,
  usedKeys?: Set<string>
): string {
  const skins = fighter.skins;
  if (skins.length === 0) return 'default';
  if (skins.length === 1) {
    const only = skins[0].id;
    usedKeys?.add(`${fighter.id}:${only}`);
    return only;
  }

  const recent = recentBotSkinByFighter.get(fighter.id) || [];
  const notUsed = usedKeys ? skins.filter((s) => !usedKeys.has(`${fighter.id}:${s.id}`)) : skins;
  const base = notUsed.length > 0 ? notUsed : skins;
  const notRecent = base.filter((s) => !recent.includes(s.id));
  const pool = notRecent.length > 0 ? notRecent : base;

  const themed = pool.filter((s) => s.id !== 'default');
  const finalPool = themed.length > 0 && Math.random() < 0.78 ? themed : pool;
  const chosen = finalPool[Math.floor(Math.random() * finalPool.length)].id;

  recentBotSkinByFighter.set(
    fighter.id,
    [...recent.filter((id) => id !== chosen), chosen].slice(-2)
  );
  usedKeys?.add(`${fighter.id}:${chosen}`);
  return chosen;
}

/** Fisher-Yates shuffle-bag picker so every match spawns varied, non-repeating bots with varied skins. */
export function pickRandomBotPicks(count: number, excludeIds: string[] = []): RandomBotPick[] {
  const picks: RandomBotPick[] = [];
  if (count <= 0 || FIGHTERS.length === 0) return picks;

  const excludeSet = new Set(excludeIds);
  const usedSkins = new Set<string>();
  const shuffle = (arr: FighterDefinition[]): FighterDefinition[] => {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  };

  let bag = shuffle(FIGHTERS.filter((f) => !excludeSet.has(f.id)));
  if (bag.length === 0) bag = shuffle(FIGHTERS);

  while (picks.length < count) {
    if (bag.length === 0) {
      bag = shuffle(FIGHTERS);
    }
    const fighter = bag.pop()!;
    const skinId = pickNonRepeatingBotSkin(fighter, usedSkins);
    picks.push({ fighter, skinId });
  }
  return picks;
}

export interface CrownRankInfo {
  rank: number;
  title: string;
  minCrowns: number;
  nextCrowns: number | null;
  color: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
}

export const CROWN_RANKS: {
  rank: number;
  title: string;
  minCrowns: number;
  color: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
}[] = [
  { rank: 1, title: 'Zeszytowy Nowicjusz', minCrowns: 0, color: '#64748b', bgClass: 'bg-slate-100', borderClass: 'border-slate-300', textClass: 'text-slate-700' },
  { rank: 2, title: 'Uczeń Kratki', minCrowns: 15, color: '#16a34a', bgClass: 'bg-emerald-50', borderClass: 'border-emerald-300', textClass: 'text-emerald-800' },
  { rank: 3, title: 'Długopisowy Zwiadowca', minCrowns: 35, color: '#059669', bgClass: 'bg-teal-50', borderClass: 'border-teal-300', textClass: 'text-teal-800' },
  { rank: 4, title: 'Atramentowy Wojownik', minCrowns: 65, color: '#2563eb', bgClass: 'bg-blue-50', borderClass: 'border-blue-300', textClass: 'text-blue-800' },
  { rank: 5, title: 'Kapitan Piórnika', minCrowns: 100, color: '#0284c7', bgClass: 'bg-sky-50', borderClass: 'border-sky-300', textClass: 'text-sky-800' },
  { rank: 6, title: 'Mistrz Marginesu', minCrowns: 150, color: '#7c3aed', bgClass: 'bg-violet-50', borderClass: 'border-violet-300', textClass: 'text-violet-800' },
  { rank: 7, title: 'Weteran Biurka', minCrowns: 220, color: '#9333ea', bgClass: 'bg-purple-50', borderClass: 'border-purple-300', textClass: 'text-purple-800' },
  { rank: 8, title: 'Czempion Antka', minCrowns: 310, color: '#d97706', bgClass: 'bg-amber-50', borderClass: 'border-amber-300', textClass: 'text-amber-800' },
  { rank: 9, title: 'Wielki Arcymistrz', minCrowns: 420, color: '#dc2626', bgClass: 'bg-rose-50', borderClass: 'border-rose-300', textClass: 'text-rose-800' },
  { rank: 10, title: 'Król Zeszytu', minCrowns: 550, color: '#eab308', bgClass: 'bg-yellow-50', borderClass: 'border-yellow-400', textClass: 'text-yellow-900' },
];

export function getCrownRank(crowns: number): CrownRankInfo {
  const safe = Math.max(0, Math.floor(crowns || 0));
  let idx = 0;
  for (let i = 0; i < CROWN_RANKS.length; i++) {
    if (safe >= CROWN_RANKS[i].minCrowns) {
      idx = i;
    }
  }
  const current = CROWN_RANKS[idx];
  const next = CROWN_RANKS[idx + 1];
  return {
    ...current,
    nextCrowns: next ? next.minCrowns : null,
  };
}

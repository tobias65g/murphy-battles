import {
  ARENA_MAPS,
  type ArenaMapDefinition,
  type BotDifficulty,
  type CombatPower,
  MATCH_PERK_CONFIG,
  MATCH_PERK_ORDER,
  type MatchMutator,
  type MatchMutatorChoice,
  type MatchPerkId,
  getBotDifficultySpec,
  getFighterById,
  getFighterMaxJumps,
  getMapById,
  getWeaponById,
  normalizeBotDifficulty,
  resolveMatchMutator,
} from './gameData.ts';

export const ARENA_HALF_W = 68;
export const ARENA_HALF_D = 48;
export const GRAVITY = 28;
export const BASE_MOVE_SPEED = 0.0178;
export const BASE_JUMP_VEL = 0.0215;

export type TeamMode = 'solo' | 'duo' | 'trio';
export type ArenaEventKind =
  | 'meteor'
  | 'crate-drop'
  | 'healing-break'
  | 'super-rush'
  | 'hot-zone'
  | 'ink-boss';
export type CrateKind = 'normal' | 'golden' | 'ink-bomb' | 'mystery';

export interface PlayerInputState {
  moveX: number;
  moveZ: number;
  aimX?: number;
  aimZ?: number;
  jump: boolean;
  dash: boolean;
  basic: boolean;
  special: boolean;
  ultimate: boolean;
  emoteId?: string | null;
  pickPerkIndex?: number | null;
}

export interface FighterLoadout {
  playerId: string;
  nickname: string;
  fighterId: string;
  skinId: string;
  level?: number;
  weaponId?: string;
  isBot?: boolean;
  teamId?: number;
}

export interface Arena3DBox {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  kind: 'wall' | 'bush' | 'platform' | 'bounce' | 'speed' | 'portal';
  label: string;
  dirX?: number;
  dirZ?: number;
  pairId?: 'A' | 'B';
  portalColor?: string;
}

export interface FighterRuntimeState {
  slot: number;
  teamId: number;
  playerId: string;
  nickname: string;
  fighterId: string;
  skinId: string;
  level: number;
  weaponId: string;
  isBot: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facingAngle: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  ammo: number;
  maxAmmo: number;
  ultCharge: number;
  jumpsRemaining: number;
  prevJumpPressed: boolean;
  basicCooldownMs: number;
  specialCooldownMs: number;
  dashCooldownMs: number;
  shieldMs: number;
  counterMs: number;
  stunMs: number;
  slowMs: number;
  speedBoostMs: number;
  speedPadCooldownMs: number;
  portalChargeMs: number;
  portalCooldownMs: number;
  portalId: string | null;
  spinMs: number;
  attackAnimMs: number;
  lastAttackSlot?: 'basic' | 'special' | 'ultimate';
  dashAnimMs: number;
  landAnimMs: number;
  hitFlashMs: number;
  dyingMs: number; // >0 while playing KO death animation
  activeEmoteId: string | null;
  activeEmoteMs: number;
  outOfCombatMs: number;
  regenTickMs: number;
  isGrounded: boolean;
  inBush: boolean;
  powerCubes: number;
  bonusCoins: number;
  damageDealt: number;
  kills: number;
  killStreak: number;
  multiKillCount: number;
  multiKillResetMs: number;
  eliminatedAtMs: number | null;
  placement: number | null;
  comboCount: number;
  comboResetMs: number;
  furyCharge: number; // 0..100 -> auto-triggers Hiper-Tusz
  hyperMs: number; // >0 while in Hiper-Tusz overdrive
  perks: MatchPerkId[];
  pendingPerks: MatchPerkId[] | null;
  perkDraftsGranted: number;
  basicShotCounter: number;
  botPerkTimerMs?: number;
}

export interface ProjectileEntity {
  id: string;
  ownerSlot: number;
  teamId: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  damage: number;
  color: string;
  kind:
    | 'ink'
    | 'ruler'
    | 'pencil'
    | 'triangle'
    | 'apple'
    | 'beam'
    | 'rune'
    | 'spice'
    | 'key'
    | 'carrot'
    | 'shuriken'
    | 'boss-orb';
  lifeMs: number;
  slowMs?: number;
  piercing?: boolean;
  bouncesLeft?: number;
  isHyper?: boolean;
  isFrost?: boolean;
  isBoom?: boolean;
  isTwinBeam?: boolean;
  fighterId?: string;
  skinId?: string;
}

export interface ArenaEffectEntity {
  id: string;
  ownerSlot: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  color: string;
  label: string;
  lifeMs: number;
  maxLifeMs: number;
  angle?: number;
  kind?:
    | 'ring'
    | 'damage'
    | 'dust'
    | 'burst'
    | 'cone'
    | 'crate-hit'
    | 'crate-break'
    | 'meteor-boom'
    | 'ink-boom'
    | 'portal-warp'
    | 'zone-burst'
    | 'crate-drop'
    | 'bounty'
    | 'hyper-burst'
    | 'boss-slam'
    | 'mystery-pop'
    | 'ricochet'
    | 'slash-wave'
    | 'twin-beam-flash';
  fighterId?: string;
  skinId?: string;
}

export interface MapPickupEntity {
  id: string;
  x: number;
  y: number;
  z: number;
  kind: 'heal' | 'fury' | 'cube' | 'speed' | 'shield';
  label: string;
}

export interface CrateEntity {
  id: string;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  kind: CrateKind;
  hitFlashMs: number;
  spawnDropMs?: number;
}

export interface HotZoneState {
  id: string;
  x: number;
  z: number;
  radius: number;
  remainingMs: number;
  maxMs: number;
  progress: number; // 0..100
  capturingTeamId: number | null;
  contested: boolean;
}

export interface HazardEntity {
  id: string;
  x: number;
  z: number;
  radius: number;
  delayMs: number;
  maxDelayMs: number;
  kind: 'meteor' | 'boss-slam';
}

export interface InkBossState {
  id: string;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  facingAngle: number;
  hitFlashMs: number;
  slamCooldownMs: number;
  shotCooldownMs: number;
  remainingMs: number;
  maxMs: number;
}

export interface KillFeedEntry {
  id: string;
  killerSlot: number | null;
  killerName: string | null;
  killerTeamId: number | null;
  victimSlot: number;
  victimName: string;
  victimTeamId: number;
  isStorm: boolean;
  isBounty?: boolean;
  streak?: number;
  multiKill?: number;
  timeMs: number;
}

export interface MatchState {
  status: 'waiting' | 'fighting' | 'finished';
  mapId: ArenaMapDefinition['id'];
  teamMode: TeamMode;
  botDifficulty: BotDifficulty;
  mutator: MatchMutator;
  elapsedMs: number;
  countdownMs: number;
  winnerSlot: number | null;
  winnerTeamId: number | null;
  bountySlot: number | null;
  aliveCount: number;
  stormRadius: number;
  fighters: FighterRuntimeState[];
  projectiles: ProjectileEntity[];
  effects: ArenaEffectEntity[];
  pickups: MapPickupEntity[];
  crates: CrateEntity[];
  hazards: HazardEntity[];
  hotZone: HotZoneState | null;
  inkBoss: InkBossState | null;
  killFeed: KillFeedEntry[];
  activeEvent: ArenaEventKind | null;
  activeEventLabel: string;
  activeEventMs: number;
  activeEventSeq: number;
  nextArenaEventMs: number;
  eventSubTimerMs: number;
  superRushMs: number;
  nextPickupSpawnMs: number;
  nextCrateReplenishMs: number;
  nextStormTickMs: number;
  lastEventText: string;
  nextEntitySeq: number;
}

export function getArena3DGeometry(mapId: ArenaMapDefinition['id']): Arena3DBox[] {
  const map = getMapById(mapId);
  const boxes: Arena3DBox[] = [];

  const laneZ = [-20.0, 20.0, -12.5, 12.5, 0];
  map.obstacles.forEach((obs, idx) => {
    const cx = ((obs.x + obs.width / 2) / 1400 - 0.5) * 104;
    const cz = obs.kind === 'bush' ? (idx % 2 === 0 ? -22.5 : 22.5) : laneZ[idx % laneZ.length];
    // Keep exact center plaza (0, 0) open for Power Cube crate brawls
    if (Math.hypot(cx, cz) < 7.8) return;
    const w = Math.max(3.4, (obs.width / 1400) * 72);
    boxes.push({
      id: `obs-${obs.id}`,
      x: cx,
      z: cz,
      w,
      d: obs.kind === 'bush' ? 6.4 : 3.6,
      h: obs.kind === 'bush' ? 1.95 : 2.25,
      kind: obs.kind,
      label: obs.label,
    });
  });

  map.platforms.forEach((plat, idx) => {
    const cx = ((plat.x + plat.width / 2) / 1400 - 0.5) * 104;
    const cz = idx === 1 ? 10.8 : idx === 0 ? 17.5 : -17.5;
    if (Math.hypot(cx, cz) < 7.2) return;
    const w = Math.max(4.0, (plat.width / 1400) * 60);
    boxes.push({
      id: `plat-${plat.id}`,
      x: cx,
      z: cz,
      w,
      d: plat.bounce ? 4.0 : 5.4,
      h: plat.bounce ? 0.65 : 1.45,
      kind: plat.bounce ? 'bounce' : 'platform',
      label: plat.label,
    });
  });

  // Expansive 136x96 tactical cover, speed-boost lanes, bounce erasers & lush bush clusters
  if (mapId === 'zeszyt') {
    boxes.push(
      { id: 'ex-wall-n', x: 0, z: -28.0, w: 7.4, d: 2.8, h: 2.2, kind: 'wall', label: 'Zeszyt' },
      { id: 'ex-wall-s', x: 0, z: 28.0, w: 7.4, d: 2.8, h: 2.2, kind: 'wall', label: 'Zeszyt' },
      { id: 'ex-wall-w', x: -34.0, z: -4.0, w: 3.3, d: 6.2, h: 2.1, kind: 'wall', label: 'Blok Rys.' },
      { id: 'ex-wall-e', x: 34.0, z: 4.0, w: 3.3, d: 6.2, h: 2.1, kind: 'wall', label: 'Blok Rys.' },
      { id: 'ex-wall-nw', x: -19.0, z: -23.5, w: 4.6, d: 2.6, h: 2.1, kind: 'wall', label: 'Ekierka' },
      { id: 'ex-wall-se', x: 19.0, z: 23.5, w: 4.6, d: 2.6, h: 2.1, kind: 'wall', label: 'Ekierka' },
      { id: 'ex-wall-ne', x: 24.0, z: -29.0, w: 4.4, d: 2.6, h: 2.1, kind: 'wall', label: 'Książka' },
      { id: 'ex-wall-sw', x: -24.0, z: 29.0, w: 4.4, d: 2.6, h: 2.1, kind: 'wall', label: 'Książka' },
      { id: 'ex-wall-fw', x: -49.0, z: -14.0, w: 3.2, d: 5.8, h: 2.1, kind: 'wall', label: 'Teczka' },
      { id: 'ex-wall-fe', x: 49.0, z: 14.0, w: 3.2, d: 5.8, h: 2.1, kind: 'wall', label: 'Teczka' },
      // Speed-boost highlighter strips
      { id: 'ex-spd-w', x: -15.5, z: 0, w: 7.8, d: 3.0, h: 0.12, kind: 'speed', label: 'Turbo', dirX: 1, dirZ: 0 },
      { id: 'ex-spd-e', x: 15.5, z: 0, w: 7.8, d: 3.0, h: 0.12, kind: 'speed', label: 'Turbo', dirX: -1, dirZ: 0 },
      { id: 'ex-spd-n', x: 0, z: -19.2, w: 3.0, d: 7.4, h: 0.12, kind: 'speed', label: 'Turbo', dirX: 0, dirZ: 1 },
      { id: 'ex-spd-s', x: 0, z: 19.2, w: 3.0, d: 7.4, h: 0.12, kind: 'speed', label: 'Turbo', dirX: 0, dirZ: -1 },
      { id: 'ex-spd-on', x: -29.0, z: -36.5, w: 8.6, d: 3.0, h: 0.12, kind: 'speed', label: 'Turbo', dirX: 1, dirZ: 0 },
      { id: 'ex-spd-os', x: 29.0, z: 36.5, w: 8.6, d: 3.0, h: 0.12, kind: 'speed', label: 'Turbo', dirX: -1, dirZ: 0 },
      // Bounce erasers
      { id: 'ex-bounce-nw', x: -46.5, z: -27.5, w: 3.8, d: 3.8, h: 0.65, kind: 'bounce', label: 'Skocznia' },
      { id: 'ex-bounce-se', x: 46.5, z: 27.5, w: 3.8, d: 3.8, h: 0.65, kind: 'bounce', label: 'Skocznia' },
      { id: 'ex-bounce-ne', x: 46.5, z: -27.5, w: 3.8, d: 3.8, h: 0.65, kind: 'bounce', label: 'Skocznia' },
      { id: 'ex-bounce-sw', x: -46.5, z: 27.5, w: 3.8, d: 3.8, h: 0.65, kind: 'bounce', label: 'Skocznia' },
      // Bush clusters
      { id: 'ex-bush-c1', x: -36.5, z: -31.0, w: 7.0, d: 5.8, h: 1.9, kind: 'bush', label: 'Krzak' },
      { id: 'ex-bush-c2', x: 36.5, z: 31.0, w: 7.0, d: 5.8, h: 1.9, kind: 'bush', label: 'Krzak' },
      { id: 'ex-bush-c3', x: -36.5, z: 31.0, w: 6.6, d: 5.6, h: 1.9, kind: 'bush', label: 'Krzak' },
      { id: 'ex-bush-c4', x: 36.5, z: -31.0, w: 6.6, d: 5.6, h: 1.9, kind: 'bush', label: 'Krzak' },
      { id: 'ex-bush-mid1', x: -12.8, z: 9.8, w: 5.6, d: 4.8, h: 1.9, kind: 'bush', label: 'Krzak' },
      { id: 'ex-bush-mid2', x: 12.8, z: -9.8, w: 5.6, d: 4.8, h: 1.9, kind: 'bush', label: 'Krzak' },
      { id: 'ex-bush-farw', x: -53.0, z: 0, w: 5.8, d: 7.4, h: 1.9, kind: 'bush', label: 'Krzak' },
      { id: 'ex-bush-fare', x: 53.0, z: 0, w: 5.8, d: 7.4, h: 1.9, kind: 'bush', label: 'Krzak' },
      { id: 'ex-bush-farn', x: 14.0, z: -37.0, w: 6.8, d: 5.0, h: 1.9, kind: 'bush', label: 'Krzak' },
      { id: 'ex-bush-fars', x: -14.0, z: 37.0, w: 6.8, d: 5.0, h: 1.9, kind: 'bush', label: 'Krzak' }
    );
  } else if (mapId === 'biurko') {
    boxes.push(
      { id: 'ex-bwall-1', x: -27.5, z: -24.5, w: 5.8, d: 3.0, h: 2.2, kind: 'wall', label: 'Książka' },
      { id: 'ex-bwall-2', x: 27.5, z: 24.5, w: 5.8, d: 3.0, h: 2.2, kind: 'wall', label: 'Pudełko' },
      { id: 'ex-bwall-3', x: -27.5, z: 24.5, w: 5.2, d: 3.0, h: 2.1, kind: 'wall', label: 'Piórnik' },
      { id: 'ex-bwall-4', x: 27.5, z: -24.5, w: 5.2, d: 3.0, h: 2.1, kind: 'wall', label: 'Piórnik' },
      { id: 'ex-bwall-5', x: 0, z: 28.0, w: 6.8, d: 2.8, h: 2.15, kind: 'wall', label: 'Słownik' },
      { id: 'ex-bwall-6', x: 0, z: -28.0, w: 6.8, d: 2.8, h: 2.15, kind: 'wall', label: 'Atlas' },
      { id: 'ex-bwall-7', x: -48.0, z: 12.0, w: 3.4, d: 6.0, h: 2.15, kind: 'wall', label: 'Segregator' },
      { id: 'ex-bwall-8', x: 48.0, z: -12.0, w: 3.4, d: 6.0, h: 2.15, kind: 'wall', label: 'Segregator' },
      // Speed strips
      { id: 'ex-bspd-1', x: -22.0, z: 0, w: 8.2, d: 3.0, h: 0.12, kind: 'speed', label: 'Turbo', dirX: 1, dirZ: 0 },
      { id: 'ex-bspd-2', x: 22.0, z: 0, w: 8.2, d: 3.0, h: 0.12, kind: 'speed', label: 'Turbo', dirX: -1, dirZ: 0 },
      { id: 'ex-bspd-3', x: -38.0, z: -12.0, w: 3.0, d: 7.4, h: 0.12, kind: 'speed', label: 'Turbo', dirX: 0, dirZ: 1 },
      { id: 'ex-bspd-4', x: 38.0, z: 12.0, w: 3.0, d: 7.4, h: 0.12, kind: 'speed', label: 'Turbo', dirX: 0, dirZ: -1 },
      { id: 'ex-bspd-5', x: 0, z: -36.5, w: 8.8, d: 3.0, h: 0.12, kind: 'speed', label: 'Turbo', dirX: 1, dirZ: 0 },
      { id: 'ex-bspd-6', x: 0, z: 36.5, w: 8.8, d: 3.0, h: 0.12, kind: 'speed', label: 'Turbo', dirX: -1, dirZ: 0 },
      // Bounce pads
      { id: 'ex-bbounce-1', x: -45.5, z: 0, w: 3.9, d: 3.9, h: 0.65, kind: 'bounce', label: 'Gumka' },
      { id: 'ex-bbounce-2', x: 45.5, z: 0, w: 3.9, d: 3.9, h: 0.65, kind: 'bounce', label: 'Gumka' },
      { id: 'ex-bbounce-3', x: 0, z: -15.5, w: 3.7, d: 3.7, h: 0.65, kind: 'bounce', label: 'Gumka' },
      { id: 'ex-bbounce-4', x: 0, z: 15.5, w: 3.7, d: 3.7, h: 0.65, kind: 'bounce', label: 'Gumka' },
      // Bushes
      { id: 'ex-bbush-1', x: -44.0, z: -28.0, w: 6.8, d: 6.6, h: 1.9, kind: 'bush', label: 'Krzew' },
      { id: 'ex-bbush-2', x: 44.0, z: 28.0, w: 6.8, d: 6.6, h: 1.9, kind: 'bush', label: 'Krzew' },
      { id: 'ex-bbush-3', x: -44.0, z: 28.0, w: 6.6, d: 6.2, h: 1.9, kind: 'bush', label: 'Krzew' },
      { id: 'ex-bbush-4', x: 44.0, z: -28.0, w: 6.6, d: 6.2, h: 1.9, kind: 'bush', label: 'Krzew' },
      { id: 'ex-bbush-5', x: -13.5, z: -9.5, w: 5.4, d: 5.4, h: 1.9, kind: 'bush', label: 'Krzew' },
      { id: 'ex-bbush-6', x: 13.5, z: 9.5, w: 5.4, d: 5.4, h: 1.9, kind: 'bush', label: 'Krzew' },
      { id: 'ex-bbush-7', x: -20.0, z: -36.5, w: 6.4, d: 4.8, h: 1.9, kind: 'bush', label: 'Krzew' },
      { id: 'ex-bbush-8', x: 20.0, z: 36.5, w: 6.4, d: 4.8, h: 1.9, kind: 'bush', label: 'Krzew' }
    );
  } else if (mapId === 'boisko') {
    // Szkolne Boisko: open fast-paced gym court with corner vault boxes, wing turbo lanes & center benches
    boxes.push(
      { id: 'ex-sww-1', x: -24.0, z: -22.0, w: 5.6, d: 3.0, h: 2.2, kind: 'wall', label: 'Skrzynia WF' },
      { id: 'ex-sww-2', x: 24.0, z: 22.0, w: 5.6, d: 3.0, h: 2.2, kind: 'wall', label: 'Skrzynia WF' },
      { id: 'ex-sww-3', x: -24.0, z: 22.0, w: 5.6, d: 3.0, h: 2.2, kind: 'wall', label: 'Ławka' },
      { id: 'ex-sww-4', x: 24.0, z: -22.0, w: 5.6, d: 3.0, h: 2.2, kind: 'wall', label: 'Ławka' },
      { id: 'ex-sww-5', x: -46.0, z: 0, w: 3.8, d: 7.4, h: 2.35, kind: 'wall', label: 'Kosz' },
      { id: 'ex-sww-6', x: 46.0, z: 0, w: 3.8, d: 7.4, h: 2.35, kind: 'wall', label: 'Kosz' },
      { id: 'ex-sww-7', x: 0, z: -32.0, w: 7.8, d: 2.6, h: 2.1, kind: 'wall', label: 'Trybuna' },
      { id: 'ex-sww-8', x: 0, z: 32.0, w: 7.8, d: 2.6, h: 2.1, kind: 'wall', label: 'Trybuna' },
      // Wing speed lanes
      { id: 'ex-sspd-1', x: -16.0, z: -37.0, w: 10.5, d: 3.0, h: 0.12, kind: 'speed', label: 'Sprint', dirX: 1, dirZ: 0 },
      { id: 'ex-sspd-2', x: 16.0, z: 37.0, w: 10.5, d: 3.0, h: 0.12, kind: 'speed', label: 'Sprint', dirX: -1, dirZ: 0 },
      { id: 'ex-sspd-3', x: -16.0, z: 0, w: 8.6, d: 3.0, h: 0.12, kind: 'speed', label: 'Sprint', dirX: 1, dirZ: 0 },
      { id: 'ex-sspd-4', x: 16.0, z: 0, w: 8.6, d: 3.0, h: 0.12, kind: 'speed', label: 'Sprint', dirX: -1, dirZ: 0 },
      // Gym vault bounce pads
      { id: 'ex-sbounce-1', x: -34.0, z: -12.0, w: 3.9, d: 3.9, h: 0.65, kind: 'bounce', label: 'Odskocznia' },
      { id: 'ex-sbounce-2', x: 34.0, z: 12.0, w: 3.9, d: 3.9, h: 0.65, kind: 'bounce', label: 'Odskocznia' },
      { id: 'ex-sbounce-3', x: -34.0, z: 12.0, w: 3.9, d: 3.9, h: 0.65, kind: 'bounce', label: 'Odskocznia' },
      { id: 'ex-sbounce-4', x: 34.0, z: -12.0, w: 3.9, d: 3.9, h: 0.65, kind: 'bounce', label: 'Odskocznia' },
      // Mat cover bushes
      { id: 'ex-sbush-1', x: -41.0, z: -29.0, w: 6.6, d: 5.8, h: 1.9, kind: 'bush', label: 'Materac' },
      { id: 'ex-sbush-2', x: 41.0, z: 29.0, w: 6.6, d: 5.8, h: 1.9, kind: 'bush', label: 'Materac' },
      { id: 'ex-sbush-3', x: -41.0, z: 29.0, w: 6.6, d: 5.8, h: 1.9, kind: 'bush', label: 'Materac' },
      { id: 'ex-sbush-4', x: 41.0, z: -29.0, w: 6.6, d: 5.8, h: 1.9, kind: 'bush', label: 'Materac' },
      { id: 'ex-sbush-5', x: 0, z: -14.5, w: 6.2, d: 4.8, h: 1.9, kind: 'bush', label: 'Materac' },
      { id: 'ex-sbush-6', x: 0, z: 14.5, w: 6.2, d: 4.8, h: 1.9, kind: 'bush', label: 'Materac' }
    );
  } else if (mapId === 'laboratorium') {
    // Pracownia Chemiczna: symmetric octagonal beaker cover ring with rapid cross-lane turbo pads
    boxes.push(
      { id: 'ex-lww-1', x: -19.5, z: -18.5, w: 4.2, d: 4.2, h: 2.3, kind: 'wall', label: 'Zlewka' },
      { id: 'ex-lww-2', x: 19.5, z: 18.5, w: 4.2, d: 4.2, h: 2.3, kind: 'wall', label: 'Zlewka' },
      { id: 'ex-lww-3', x: -19.5, z: 18.5, w: 4.2, d: 4.2, h: 2.3, kind: 'wall', label: 'Kolba' },
      { id: 'ex-lww-4', x: 19.5, z: -18.5, w: 4.2, d: 4.2, h: 2.3, kind: 'wall', label: 'Kolba' },
      { id: 'ex-lww-5', x: -38.0, z: -16.0, w: 3.4, d: 6.4, h: 2.2, kind: 'wall', label: 'Regał' },
      { id: 'ex-lww-6', x: 38.0, z: 16.0, w: 3.4, d: 6.4, h: 2.2, kind: 'wall', label: 'Regał' },
      { id: 'ex-lww-7', x: -38.0, z: 16.0, w: 3.4, d: 6.4, h: 2.2, kind: 'wall', label: 'Mikroskop' },
      { id: 'ex-lww-8', x: 38.0, z: -16.0, w: 3.4, d: 6.4, h: 2.2, kind: 'wall', label: 'Mikroskop' },
      // Cross turbo lanes
      { id: 'ex-lspd-1', x: 0, z: -16.0, w: 3.2, d: 8.2, h: 0.12, kind: 'speed', label: 'Reakcja', dirX: 0, dirZ: 1 },
      { id: 'ex-lspd-2', x: 0, z: 16.0, w: 3.2, d: 8.2, h: 0.12, kind: 'speed', label: 'Reakcja', dirX: 0, dirZ: -1 },
      { id: 'ex-lspd-3', x: -27.5, z: 0, w: 8.4, d: 3.2, h: 0.12, kind: 'speed', label: 'Reakcja', dirX: 1, dirZ: 0 },
      { id: 'ex-lspd-4', x: 27.5, z: 0, w: 8.4, d: 3.2, h: 0.12, kind: 'speed', label: 'Reakcja', dirX: -1, dirZ: 0 },
      // Bounce pads
      { id: 'ex-lbounce-1', x: -49.0, z: -27.0, w: 3.8, d: 3.8, h: 0.65, kind: 'bounce', label: 'Podkładka' },
      { id: 'ex-lbounce-2', x: 49.0, z: 27.0, w: 3.8, d: 3.8, h: 0.65, kind: 'bounce', label: 'Podkładka' },
      { id: 'ex-lbounce-3', x: 49.0, z: -27.0, w: 3.8, d: 3.8, h: 0.65, kind: 'bounce', label: 'Podkładka' },
      { id: 'ex-lbounce-4', x: -49.0, z: 27.0, w: 3.8, d: 3.8, h: 0.65, kind: 'bounce', label: 'Podkładka' },
      // Steam cloud stealth bushes
      { id: 'ex-lbush-1', x: -12.0, z: -34.0, w: 6.8, d: 5.2, h: 1.9, kind: 'bush', label: 'Para' },
      { id: 'ex-lbush-2', x: 12.0, z: 34.0, w: 6.8, d: 5.2, h: 1.9, kind: 'bush', label: 'Para' },
      { id: 'ex-lbush-3', x: 12.0, z: -34.0, w: 6.8, d: 5.2, h: 1.9, kind: 'bush', label: 'Para' },
      { id: 'ex-lbush-4', x: -12.0, z: 34.0, w: 6.8, d: 5.2, h: 1.9, kind: 'bush', label: 'Para' },
      { id: 'ex-lbush-5', x: -48.0, z: 0, w: 6.0, d: 7.0, h: 1.9, kind: 'bush', label: 'Opary' },
      { id: 'ex-lbush-6', x: 48.0, z: 0, w: 6.0, d: 7.0, h: 1.9, kind: 'bush', label: 'Opary' }
    );
  } else {
    boxes.push(
      { id: 'ex-dwall-1', x: -29.5, z: -16.5, w: 4.8, d: 3.4, h: 2.25, kind: 'wall', label: 'Kolumna' },
      { id: 'ex-dwall-2', x: 29.5, z: 16.5, w: 4.8, d: 3.4, h: 2.25, kind: 'wall', label: 'Kolumna' },
      { id: 'ex-dwall-3', x: -29.5, z: 16.5, w: 4.8, d: 3.4, h: 2.25, kind: 'wall', label: 'Kolumna' },
      { id: 'ex-dwall-4', x: 29.5, z: -16.5, w: 4.8, d: 3.4, h: 2.25, kind: 'wall', label: 'Kolumna' },
      { id: 'ex-dwall-5', x: -45.5, z: 0, w: 3.6, d: 6.6, h: 2.2, kind: 'wall', label: 'Mur Tuszu' },
      { id: 'ex-dwall-6', x: 45.5, z: 0, w: 3.6, d: 6.6, h: 2.2, kind: 'wall', label: 'Mur Tuszu' },
      { id: 'ex-dwall-7', x: 0, z: -35.0, w: 6.8, d: 2.8, h: 2.2, kind: 'wall', label: 'Brama' },
      { id: 'ex-dwall-8', x: 0, z: 35.0, w: 6.8, d: 2.8, h: 2.2, kind: 'wall', label: 'Brama' },
      // Speed strips
      { id: 'ex-dspd-1', x: -16.0, z: 0, w: 8.0, d: 3.0, h: 0.12, kind: 'speed', label: 'Turbo', dirX: 1, dirZ: 0 },
      { id: 'ex-dspd-2', x: 16.0, z: 0, w: 8.0, d: 3.0, h: 0.12, kind: 'speed', label: 'Turbo', dirX: -1, dirZ: 0 },
      { id: 'ex-dspd-3', x: 0, z: -13.0, w: 3.0, d: 6.8, h: 0.12, kind: 'speed', label: 'Turbo', dirX: 0, dirZ: 1 },
      { id: 'ex-dspd-4', x: 0, z: 18.8, w: 3.0, d: 6.8, h: 0.12, kind: 'speed', label: 'Turbo', dirX: 0, dirZ: -1 },
      { id: 'ex-dspd-5', x: -35.0, z: -12.0, w: 3.0, d: 7.4, h: 0.12, kind: 'speed', label: 'Turbo', dirX: 0, dirZ: 1 },
      { id: 'ex-dspd-6', x: 35.0, z: 12.0, w: 3.0, d: 7.4, h: 0.12, kind: 'speed', label: 'Turbo', dirX: 0, dirZ: -1 },
      // Bounce pads
      { id: 'ex-dbounce-1', x: -16.5, z: -32.5, w: 3.8, d: 3.8, h: 0.65, kind: 'bounce', label: 'Skocznia' },
      { id: 'ex-dbounce-2', x: 16.5, z: 32.5, w: 3.8, d: 3.8, h: 0.65, kind: 'bounce', label: 'Skocznia' },
      { id: 'ex-dbounce-3', x: 16.5, z: -32.5, w: 3.8, d: 3.8, h: 0.65, kind: 'bounce', label: 'Skocznia' },
      { id: 'ex-dbounce-4', x: -16.5, z: 32.5, w: 3.8, d: 3.8, h: 0.65, kind: 'bounce', label: 'Skocznia' },
      // Bushes
      { id: 'ex-dbush-1', x: 0, z: -26.5, w: 8.0, d: 5.0, h: 1.9, kind: 'bush', label: 'Zasłona' },
      { id: 'ex-dbush-2', x: 0, z: 26.5, w: 8.0, d: 5.0, h: 1.9, kind: 'bush', label: 'Zasłona' },
      { id: 'ex-dbush-3', x: -44.0, z: -28.0, w: 6.6, d: 6.6, h: 1.9, kind: 'bush', label: 'Zasłona' },
      { id: 'ex-dbush-4', x: 44.0, z: 28.0, w: 6.6, d: 6.6, h: 1.9, kind: 'bush', label: 'Zasłona' },
      { id: 'ex-dbush-5', x: -44.0, z: 28.0, w: 6.4, d: 6.4, h: 1.9, kind: 'bush', label: 'Zasłona' },
      { id: 'ex-dbush-6', x: 44.0, z: -28.0, w: 6.4, d: 6.4, h: 1.9, kind: 'bush', label: 'Zasłona' },
      { id: 'ex-dbush-7', x: -55.0, z: 14.0, w: 5.4, d: 6.0, h: 1.9, kind: 'bush', label: 'Zasłona' },
      { id: 'ex-dbush-8', x: 55.0, z: -14.0, w: 5.4, d: 6.0, h: 1.9, kind: 'bush', label: 'Zasłona' }
    );
  }

  // Paired hole-punch teleporters (2 linked pairs across symmetric flanks)
  const portalSpecs: Array<[string, number, number, 'A' | 'B', string]> =
    mapId === 'zeszyt'
      ? [
          ['portal-a1', -41.5, -16.5, 'A', '#06b6d4'],
          ['portal-a2', 41.5, 16.5, 'A', '#06b6d4'],
          ['portal-b1', 41.5, -16.5, 'B', '#d946ef'],
          ['portal-b2', -41.5, 16.5, 'B', '#d946ef'],
        ]
      : mapId === 'biurko'
        ? [
            ['portal-a1', -36.5, -26.5, 'A', '#06b6d4'],
            ['portal-a2', 36.5, 26.5, 'A', '#06b6d4'],
            ['portal-b1', 36.5, -26.5, 'B', '#d946ef'],
            ['portal-b2', -36.5, 26.5, 'B', '#d946ef'],
          ]
        : mapId === 'boisko'
          ? [
              ['portal-a1', -48.0, -18.0, 'A', '#22c55e'],
              ['portal-a2', 48.0, 18.0, 'A', '#22c55e'],
              ['portal-b1', 48.0, -18.0, 'B', '#f97316'],
              ['portal-b2', -48.0, 18.0, 'B', '#f97316'],
            ]
          : mapId === 'laboratorium'
            ? [
                ['portal-a1', -29.0, -28.0, 'A', '#06b6d4'],
                ['portal-a2', 29.0, 28.0, 'A', '#06b6d4'],
                ['portal-b1', 29.0, -28.0, 'B', '#facc15'],
                ['portal-b2', -29.0, 28.0, 'B', '#facc15'],
              ]
            : [
                ['portal-a1', -36.0, -25.0, 'A', '#06b6d4'],
                ['portal-a2', 36.0, 25.0, 'A', '#06b6d4'],
                ['portal-b1', 36.0, -25.0, 'B', '#d946ef'],
                ['portal-b2', -36.0, 25.0, 'B', '#d946ef'],
              ];

  for (const [id, rawX, rawZ, pairId, portalColor] of portalSpecs) {
    let px = rawX;
    let pz = rawZ;
    if (!isSpotClear(px, pz, boxes, 2.15)) {
      for (let r = 2.0; r <= 8.0; r += 2.0) {
        let placed = false;
        for (let aIdx = 0; aIdx < 8; aIdx++) {
          const ang = (aIdx / 8) * Math.PI * 2;
          const tx = rawX + Math.cos(ang) * r;
          const tz = rawZ + Math.sin(ang) * r;
          if (isSpotClear(tx, tz, boxes, 2.15)) {
            px = tx;
            pz = tz;
            placed = true;
            break;
          }
        }
        if (placed) break;
      }
    }
    boxes.push({
      id,
      x: px,
      z: pz,
      w: 3.5,
      d: 3.5,
      h: 0.14,
      kind: 'portal',
      label: `Portal ${pairId}`,
      pairId,
      portalColor,
    });
  }

  return boxes;
}

function isSpotClear(x: number, z: number, boxes: Arena3DBox[], margin = 1.65): boolean {
  if (Math.abs(x) > ARENA_HALF_W - 2.6 || Math.abs(z) > ARENA_HALF_D - 2.6) return false;
  return !boxes.some(
    (b) =>
      (b.kind === 'wall' ||
        b.kind === 'bounce' ||
        b.kind === 'platform' ||
        b.kind === 'speed' ||
        b.kind === 'portal') &&
      Math.abs(x - b.x) < b.w / 2 + margin &&
      Math.abs(z - b.z) < b.d / 2 + margin
  );
}

function findSafeSpot(
  boxes: Arena3DBox[],
  maxRadius: number,
  fallbackX = 0,
  fallbackZ = 0
): { x: number; z: number } {
  const rxLim = Math.min(ARENA_HALF_W - 4, maxRadius);
  const rzLim = Math.min(ARENA_HALF_D - 4, maxRadius);
  for (let attempt = 0; attempt < 12; attempt++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random());
    const x = Math.cos(a) * rxLim * r;
    const z = Math.sin(a) * rzLim * r;
    if (Math.hypot(x, z) <= maxRadius && isSpotClear(x, z, boxes, 1.5)) {
      return { x, z };
    }
  }
  return { x: fallbackX, z: fallbackZ };
}

export function createInitialFighterState(
  slot: number,
  teamId: number,
  teamIndex: number,
  totalTeams: number,
  mateIndex: number,
  loadout: FighterLoadout,
  botDifficulty: BotDifficulty = 'normal',
  boxes: Arena3DBox[] = []
): FighterRuntimeState {
  const def = getFighterById(loadout.fighterId);
  const level = Math.max(1, Math.min(10, loadout.level || 1));
  const weapon = getWeaponById(loadout.weaponId);
  const isBot = Boolean(loadout.isBot);
  const diff = getBotDifficultySpec(botDifficulty);

  const rawMaxHp = Math.round(def.maxHp * (1 + (level - 1) * 0.08)) + weapon.hpBonus;
  const maxHp = isBot ? Math.max(72, Math.round(rawMaxHp * diff.hpScale)) : rawMaxHp;

  let spawnX = 0;
  let spawnZ = 0;
  if (totalTeams <= 2) {
    const side = teamIndex === 0 ? -1 : 1;
    spawnX = side * 52.0;
    spawnZ = (mateIndex - 0.5) * 5.2;
  } else {
    const angle = (teamIndex / totalTeams) * Math.PI * 2 + Math.PI;
    const perpX = -Math.sin(angle);
    const perpZ = Math.cos(angle);
    const offset = (mateIndex - 0.5) * 3.8;
    spawnX = Math.cos(angle) * 57.5 + perpX * offset;
    spawnZ = Math.sin(angle) * 39.5 + perpZ * offset;
  }

  spawnX = Math.max(-ARENA_HALF_W + 2.8, Math.min(ARENA_HALF_W - 2.8, spawnX));
  spawnZ = Math.max(-ARENA_HALF_D + 2.8, Math.min(ARENA_HALF_D - 2.8, spawnZ));

  // Push out if spawn happens to touch a wall or obstacle
  if (boxes.length > 0 && !isSpotClear(spawnX, spawnZ, boxes, 1.3)) {
    const towardLen = Math.hypot(spawnX, spawnZ) || 1;
    for (let step = 1; step <= 6; step++) {
      const tx = spawnX - (spawnX / towardLen) * step * 2.2;
      const tz = spawnZ - (spawnZ / towardLen) * step * 2.2;
      if (isSpotClear(tx, tz, boxes, 1.25)) {
        spawnX = tx;
        spawnZ = tz;
        break;
      }
    }
  }

  const facingAngle = Math.atan2(-spawnZ, -spawnX);

  return {
    slot,
    teamId,
    playerId: loadout.playerId,
    nickname: loadout.nickname,
    fighterId: def.id,
    skinId: loadout.skinId,
    level,
    weaponId: weapon.id,
    isBot,
    x: spawnX,
    y: 0,
    z: spawnZ,
    vx: 0,
    vy: 0,
    vz: 0,
    facingAngle,
    facing: Math.cos(facingAngle) >= 0 ? 1 : -1,
    hp: maxHp,
    maxHp,
    ammo: 3,
    maxAmmo: 3,
    ultCharge: 0,
    jumpsRemaining: getFighterMaxJumps(def),
    prevJumpPressed: false,
    basicCooldownMs: 0,
    specialCooldownMs: 0,
    dashCooldownMs: 0,
    shieldMs: 0,
    counterMs: 0,
    stunMs: 0,
    slowMs: 0,
    speedBoostMs: 0,
    speedPadCooldownMs: 0,
    portalChargeMs: 0,
    portalCooldownMs: 0,
    portalId: null,
    spinMs: 0,
    attackAnimMs: 0,
    dashAnimMs: 0,
    landAnimMs: 0,
    hitFlashMs: 0,
    dyingMs: 0,
    activeEmoteId: null,
    activeEmoteMs: 0,
    outOfCombatMs: 0,
    regenTickMs: 0,
    isGrounded: true,
    inBush: false,
    powerCubes: 0,
    bonusCoins: 0,
    damageDealt: 0,
    kills: 0,
    killStreak: 0,
    multiKillCount: 0,
    multiKillResetMs: 0,
    eliminatedAtMs: null,
    placement: null,
    comboCount: 0,
    comboResetMs: 0,
    furyCharge: 0,
    hyperMs: 0,
    perks: [],
    pendingPerks: null,
    perkDraftsGranted: 0,
    basicShotCounter: 0,
  };
}

function makeCrate(
  id: string,
  x: number,
  z: number,
  kind: CrateKind = 'normal',
  spawnDropMs = 0
): CrateEntity {
  const maxHp = kind === 'golden' ? 125 : kind === 'mystery' ? 60 : kind === 'ink-bomb' ? 45 : 70;
  return {
    id,
    x: Math.max(-ARENA_HALF_W + 2.5, Math.min(ARENA_HALF_W - 2.5, x)),
    z: Math.max(-ARENA_HALF_D + 2.5, Math.min(ARENA_HALF_D - 2.5, z)),
    hp: maxHp,
    maxHp,
    kind,
    hitFlashMs: 0,
    spawnDropMs: spawnDropMs > 0 ? spawnDropMs : undefined,
  };
}

function createInitialCrates(
  boxes: Arena3DBox[],
  fighters: FighterRuntimeState[],
  fighterCount: number,
  mutator: MatchMutator
): CrateEntity[] {
  const baseCount = fighterCount >= 6 ? 18 : fighterCount >= 3 ? 13 : 8;
  const targetCount =
    mutator === 'crate-party' ? baseCount + 8 : mutator === 'gold-rush' ? baseCount + 2 : baseCount;
  const candidates: Array<[number, number]> = [
    [0, 0],
    [-5.0, -3.2],
    [5.0, 3.2],
    [5.0, -3.2],
    [-5.0, 3.2],
    [-11.5, -5.0],
    [11.5, 5.0],
    [-11.5, 5.0],
    [11.5, -5.0],
    [-21.5, -13.0],
    [21.5, 13.0],
    [-21.5, 13.0],
    [21.5, -13.0],
    [-33.0, -14.5],
    [33.0, 14.5],
    [-33.0, 14.5],
    [33.0, -14.5],
    [-11.0, -29.0],
    [11.0, 29.0],
    [-11.0, 29.0],
    [11.0, -29.0],
    [-29.5, -31.0],
    [29.5, 31.0],
    [-29.5, 31.0],
    [29.5, -31.0],
    [-51.0, -20.5],
    [51.0, 20.5],
    [-51.0, 20.5],
    [51.0, -20.5],
    [0, -21.5],
    [0, 21.5],
    [-26.5, 0],
    [26.5, 0],
  ];

  const pickKind = (idx: number): CrateKind => {
    if (mutator === 'gold-rush') {
      if (idx % 2 === 0) return 'golden';
      if (idx % 6 === 5) return 'mystery';
      if (idx % 7 === 3) return 'ink-bomb';
      return 'normal';
    }
    if (mutator === 'crate-party') {
      if (idx === 0 || idx === 8 || idx === 16 || idx === 24) return 'golden';
      if (idx % 5 === 1) return 'mystery';
      if (idx % 4 === 2) return 'ink-bomb';
      return 'normal';
    }
    if (idx === 0 || (targetCount >= 13 && idx === 10)) return 'golden';
    if (idx === 2 || idx === 12) return 'mystery';
    if (idx === 3 || idx === 7 || idx === 14) return 'ink-bomb';
    return 'normal';
  };

  const crates: CrateEntity[] = [];
  for (const [cx, cz] of candidates) {
    if (crates.length >= targetCount) break;
    if (!isSpotClear(cx, cz, boxes, 1.6)) continue;
    if (fighters.some((f) => Math.hypot(f.x - cx, f.z - cz) < 5.2)) continue;
    if (crates.some((c) => Math.hypot(c.x - cx, c.z - cz) < 3.1)) continue;
    crates.push(makeCrate(`cr-init-${crates.length + 1}`, cx, cz, pickKind(crates.length)));
  }

  let extraAttempts = 0;
  while (crates.length < targetCount && extraAttempts < 24) {
    extraAttempts += 1;
    const sp = findSafeSpot(boxes, 52, 0, 0);
    if (fighters.some((f) => Math.hypot(f.x - sp.x, f.z - sp.z) < 5.2)) continue;
    if (crates.some((c) => Math.hypot(c.x - sp.x, c.z - sp.z) < 3.1)) continue;
    crates.push(makeCrate(`cr-init-${crates.length + 1}`, sp.x, sp.z, pickKind(crates.length)));
  }

  return crates;
}

function getPickupLabel(kind: MapPickupEntity['kind']): string {
  switch (kind) {
    case 'cube':
      return 'Kostka Mocy (+12%)';
    case 'heal':
      return 'Kanapka (+26 HP)';
    case 'speed':
      return 'Napój Turbo (Szybkość!)';
    case 'shield':
      return 'Tarcza Kredy (-65% obr.)';
    default:
      return 'Tusz (+35% Super)';
  }
}

function refreshBountyLeader(state: MatchState): void {
  let bestKills = 1; // Minimum 2 kills required for bounty crown
  const leaders: FighterRuntimeState[] = [];
  for (const f of state.fighters) {
    if (f.hp <= 0 || f.eliminatedAtMs !== null) continue;
    if (f.kills > bestKills) {
      bestKills = f.kills;
      leaders.length = 0;
      leaders.push(f);
    } else if (f.kills === bestKills && f.kills >= 2) {
      leaders.push(f);
    }
  }
  if (leaders.length === 0) {
    state.bountySlot = null;
    return;
  }
  const existing = leaders.find((l) => l.slot === state.bountySlot);
  if (existing) {
    state.bountySlot = existing.slot;
    return;
  }
  leaders.sort((a, b) => b.damageDealt - a.damageDealt || a.slot - b.slot);
  state.bountySlot = leaders[0].slot;
}

export function createMatchState(
  loadouts: FighterLoadout[],
  mapId: ArenaMapDefinition['id'] = ARENA_MAPS[0].id,
  teamMode: TeamMode = 'solo',
  rawDifficulty: BotDifficulty = 'normal',
  rawMutator: MatchMutatorChoice = 'classic'
): MatchState {
  const botDifficulty = normalizeBotDifficulty(rawDifficulty);
  const mutator = resolveMatchMutator(rawMutator);
  const clamped = loadouts.slice(0, 10);
  const teamSize = teamMode === 'trio' ? 3 : teamMode === 'duo' ? 2 : 1;
  const boxes = getArena3DGeometry(mapId);

  const resolvedTeams = clamped.map((l, idx) =>
    typeof l.teamId === 'number' ? l.teamId : Math.floor(idx / teamSize) + 1
  );
  const uniqueTeams = Array.from(new Set(resolvedTeams));
  const shuffledTeams = uniqueTeams.slice();
  for (let i = shuffledTeams.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = shuffledTeams[i];
    shuffledTeams[i] = shuffledTeams[j];
    shuffledTeams[j] = tmp;
  }
  const teamMateCounts = new Map<number, number>();

  const fighters = clamped.map((l, idx) => {
    const tId = resolvedTeams[idx];
    const teamIndex = shuffledTeams.indexOf(tId);
    const mateIdx = teamMateCounts.get(tId) || 0;
    teamMateCounts.set(tId, mateIdx + 1);
    const created = createInitialFighterState(
      idx + 1,
      tId,
      teamIndex,
      uniqueTeams.length,
      mateIdx,
      l,
      botDifficulty,
      boxes
    );
    if (mutator === 'hyper-brawl') {
      created.maxHp = Math.round(created.maxHp * 1.3);
      created.hp = created.maxHp;
    }
    return created;
  });

  // Power Cubes NEVER spawn loose on the ground — only from breaking crates!
  const rawPickups: Array<[number, number, MapPickupEntity['kind']]> =
    fighters.length >= 3
      ? [
          [0, 9.2, 'fury'],
          [0, -9.2, 'heal'],
          [-9.6, 0, 'speed'],
          [9.6, 0, 'shield'],
          [-29.5, 18.0, 'heal'],
          [29.5, -18.0, 'speed'],
          [-29.5, -18.0, 'fury'],
          [29.5, 18.0, 'heal'],
          [-46.0, -8.0, 'shield'],
          [46.0, 8.0, 'fury'],
        ]
      : [
          [0, -10.5, 'heal'],
          [0, 10.5, 'speed'],
          [-10.5, 0, 'fury'],
          [10.5, 0, 'shield'],
        ];

  const initialPickups: MapPickupEntity[] = rawPickups.map(([px, pz, kind], idx) => {
    const spot = isSpotClear(px, pz, boxes, 1.35) ? { x: px, z: pz } : findSafeSpot(boxes, 32, 0, 0);
    return {
      id: `pk-init-${idx + 1}`,
      x: spot.x,
      y: 0.55,
      z: spot.z,
      kind,
      label: getPickupLabel(kind),
    };
  });

  const crates = createInitialCrates(boxes, fighters, fighters.length, mutator);
  const modeLabel = teamMode === 'trio' ? 'Trio' : teamMode === 'duo' ? 'Duo' : 'Solo';

  return {
    status: 'fighting',
    mapId,
    teamMode,
    botDifficulty,
    mutator,
    elapsedMs: 0,
    countdownMs: 3000,
    winnerSlot: null,
    winnerTeamId: null,
    bountySlot: null,
    aliveCount: fighters.length,
    stormRadius: fighters.length >= 3 ? 86 : 122,
    fighters,
    projectiles: [],
    effects: [],
    pickups: initialPickups,
    crates,
    hazards: [],
    hotZone: null,
    inkBoss: null,
    killFeed: [],
    activeEvent: null,
    activeEventLabel: '',
    activeEventMs: 0,
    activeEventSeq: 0,
    nextArenaEventMs: 14000,
    eventSubTimerMs: 0,
    superRushMs: 0,
    nextPickupSpawnMs: 4200,
    nextCrateReplenishMs: mutator === 'crate-party' ? 10500 : 15500,
    nextStormTickMs: 1200,
    lastEventText: `Bitwa ${modeLabel} (${fighters.length} os.) — Start za 3...`,
    nextEntitySeq: 1,
  };
}

function addEffect(
  state: MatchState,
  ownerSlot: number,
  x: number,
  y: number,
  z: number,
  radius: number,
  color: string,
  label: string,
  lifeMs: number,
  kind: ArenaEffectEntity['kind'] = 'ring',
  angle?: number
): void {
  const id = `fx-${state.nextEntitySeq++}`;
  const owner = ownerSlot > 0 ? state.fighters.find((f) => f.slot === ownerSlot) : undefined;
  state.effects.push({
    id,
    ownerSlot,
    x,
    y,
    z,
    radius,
    color,
    label,
    lifeMs,
    maxLifeMs: lifeMs,
    kind,
    angle,
    fighterId: owner?.fighterId,
    skinId: owner && owner.skinId && owner.skinId !== 'default' ? owner.skinId : undefined,
  });
}

function addUltCharge(actor: FighterRuntimeState, amount: number): void {
  if (amount <= 0 || actor.hp <= 0) return;
  const rate = getFighterById(actor.fighterId).ultChargeRate ?? 1;
  actor.ultCharge = Math.min(100, actor.ultCharge + amount * rate);
}

function hasPerk(actor: FighterRuntimeState | null | undefined, id: MatchPerkId): boolean {
  return Boolean(actor && Array.isArray(actor.perks) && actor.perks.includes(id));
}

function addFuryCharge(state: MatchState, actor: FighterRuntimeState, amount: number): void {
  if (amount <= 0 || actor.hp <= 0 || actor.hyperMs > 0) return;
  const mult = state.mutator === 'hyper-brawl' ? 2.0 : 1.0;
  actor.furyCharge = Math.min(100, (actor.furyCharge || 0) + amount * mult);
  if (actor.furyCharge >= 100) {
    actor.furyCharge = 0;
    actor.hyperMs = 6000;
    actor.hp = Math.min(actor.maxHp, actor.hp + 12);
    addEffect(state, actor.slot, actor.x, actor.y + 1.0, actor.z, 4.4, '#facc15', 'HIPER-TUSZ!', 980, 'hyper-burst');
    addEffect(state, actor.slot, actor.x, 0.25, actor.z, 4.8, '#d946ef', '', 680, 'ring');
    state.lastEventText = `${actor.nickname} odpala HIPER-TUSZ! (+25% obr., +20% prędkości!)`;
  }
}

function offerPerkDraftIfReady(actor: FighterRuntimeState): void {
  if (actor.hp <= 0) return;
  if (actor.pendingPerks && actor.pendingPerks.length > 0) return;
  const nextThreshold = (actor.perkDraftsGranted + 1) * 2;
  if (actor.perkDraftsGranted >= 2 || actor.powerCubes < nextThreshold) return;
  const pool = MATCH_PERK_ORDER.filter((id) => !actor.perks.includes(id));
  if (pool.length === 0) return;
  // Deterministic-friendly Fisher-Yates shuffle
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  actor.pendingPerks = shuffled.slice(0, 3);
  actor.perkDraftsGranted += 1;
  if (actor.isBot) {
    actor.botPerkTimerMs = 650 + Math.floor(Math.random() * 550);
  }
}

function applyPerkChoice(state: MatchState, actor: FighterRuntimeState, idx: number): void {
  if (!actor.pendingPerks || actor.pendingPerks.length === 0) return;
  const clampedIdx = Math.max(0, Math.min(actor.pendingPerks.length - 1, idx));
  const perkId = actor.pendingPerks[clampedIdx];
  actor.pendingPerks = null;
  actor.botPerkTimerMs = undefined;
  if (!actor.perks.includes(perkId)) {
    actor.perks.push(perkId);
  }
  if (perkId === 'magnet-armor') {
    actor.maxHp += 30;
    actor.hp = Math.min(actor.maxHp, actor.hp + 30);
    addEffect(state, actor.slot, actor.x, actor.y + 2.7, actor.z, 1.1, '#10b981', '+30 HP!', 820, 'damage');
  }
  const spec = MATCH_PERK_CONFIG[perkId];
  addEffect(
    state,
    actor.slot,
    actor.x,
    actor.y + 2.1,
    actor.z,
    2.4,
    '#38bdf8',
    `${spec.emoji} ${spec.shortName.toUpperCase()}!`,
    1050,
    'ring'
  );
  // Immediately queue 2nd draft if player already picked up 4+ cubes
  offerPerkDraftIfReady(actor);
}

function scaledDamage(
  actor: FighterRuntimeState,
  baseDamage: number,
  botDifficulty: BotDifficulty
): number {
  const weapon = getWeaponById(actor.weaponId);
  const levelMult = 1 + (actor.level - 1) * 0.07;
  const weaponMult = 1 + weapon.damageBonusPct / 100;
  const cubeMult = 1 + actor.powerCubes * 0.12;
  const hyperMult = actor.hyperMs > 0 ? 1.25 : 1;
  const frostMult = hasPerk(actor, 'frost') ? 1.1 : 1;
  const botScale = actor.isBot ? getBotDifficultySpec(botDifficulty).damageScale : 1;
  return Math.max(2, Math.round(baseDamage * levelMult * weaponMult * cubeMult * hyperMult * frostMult * botScale));
}

function spawnCrateCube(state: MatchState, x: number, z: number): void {
  state.pickups.push({
    id: `pk-${state.nextEntitySeq++}`,
    x: Math.max(-ARENA_HALF_W + 2, Math.min(ARENA_HALF_W - 2, x)),
    y: 0.55,
    z: Math.max(-ARENA_HALF_D + 2, Math.min(ARENA_HALF_D - 2, z)),
    kind: 'cube',
    label: getPickupLabel('cube'),
  });
}

function spawnFreshCrateOnArena(
  state: MatchState,
  boxes: Arena3DBox[],
  kind: CrateKind,
  safeRadius: number,
  nearX?: number,
  nearZ?: number
): void {
  let sp: { x: number; z: number } | null = null;
  if (typeof nearX === 'number' && typeof nearZ === 'number') {
    const cx = Math.max(-ARENA_HALF_W + 3, Math.min(ARENA_HALF_W - 3, nearX));
    const cz = Math.max(-ARENA_HALF_D + 3, Math.min(ARENA_HALF_D - 3, nearZ));
    if (
      isSpotClear(cx, cz, boxes, 1.45) &&
      !state.crates.some((c) => Math.hypot(c.x - cx, c.z - cz) < 2.2)
    ) {
      sp = { x: cx, z: cz };
    }
  }
  if (!sp) {
    for (let attempt = 0; attempt < 8; attempt++) {
      const cand = findSafeSpot(boxes, Math.min(46, safeRadius), 0, 0);
      if (!state.crates.some((c) => Math.hypot(c.x - cand.x, c.z - cand.z) < 2.6)) {
        sp = cand;
        break;
      }
    }
  }
  if (!sp) sp = findSafeSpot(boxes, Math.min(40, safeRadius), 0, 0);
  const created = makeCrate(`cr-${state.nextEntitySeq++}`, sp.x, sp.z, kind, 650);
  state.crates.push(created);
  const fxColor =
    kind === 'golden'
      ? '#facc15'
      : kind === 'mystery'
        ? '#22d3ee'
        : kind === 'ink-bomb'
          ? '#d946ef'
          : '#f59e0b';
  const fxLabel =
    kind === 'golden'
      ? 'ZŁOTA!'
      : kind === 'mystery'
        ? '? LOS!'
        : kind === 'ink-bomb'
          ? 'BOMBA!'
          : 'SKRZYNKA!';
  addEffect(state, 0, created.x, 0.3, created.z, 3.3, fxColor, fxLabel, 820, 'crate-drop');
}

function damageInkBoss(
  state: MatchState,
  attacker: FighterRuntimeState | null,
  rawDmg: number
): void {
  const boss = state.inkBoss;
  if (!boss || boss.hp <= 0) return;
  const dmg = Math.max(3, Math.round(rawDmg));
  boss.hp = Math.max(0, boss.hp - dmg);
  boss.hitFlashMs = 190;
  const ownerSlot = attacker ? attacker.slot : 0;
  addEffect(state, ownerSlot, boss.x, 2.8, boss.z, 1.05, '#c084fc', `-${dmg}`, 540, 'damage');
  if (attacker && attacker.hp > 0) {
    attacker.damageDealt += dmg;
    attacker.outOfCombatMs = 0;
    attacker.regenTickMs = 0;
    addUltCharge(attacker, Math.min(14, dmg * 0.65));
    addFuryCharge(state, attacker, 9);
  }
  if (boss.hp > 0) return;

  // Boss defeated! Spawn 2 Golden + 1 Mystery crates (NO loose cubes!)
  const bx = boss.x;
  const bz = boss.z;
  state.inkBoss = null;
  if (state.activeEvent === 'ink-boss') {
    state.activeEvent = null;
    state.activeEventLabel = '';
    state.activeEventMs = 0;
  }
  const coinReward = state.mutator === 'gold-rush' ? 40 : 20;
  if (attacker) {
    const winTeam = attacker.teamId;
    for (const f of state.fighters) {
      if (f.hp > 0 && f.teamId === winTeam) {
        f.bonusCoins += coinReward;
        f.hp = Math.min(f.maxHp, f.hp + 30);
        addUltCharge(f, 35);
        addFuryCharge(state, f, 30);
        addEffect(state, f.slot, f.x, f.y + 2.6, f.z, 1.2, '#facc15', `+${coinReward} 🪙 +30 HP!`, 1100, 'damage');
      }
    }
    state.lastEventText = `${attacker.nickname} pokonał Króla Kleksa! (+${coinReward} monet i 3 skrzynki!)`;
  } else {
    state.lastEventText = 'Król Kleks został pokonany!';
  }
  addEffect(state, ownerSlot, bx, 1.2, bz, 5.2, '#d946ef', 'KRÓL POKONANY!', 1200, 'boss-slam');
  addEffect(state, ownerSlot, bx, 0.3, bz, 5.6, '#facc15', '', 820, 'ring');
  const boxes = getArena3DGeometry(state.mapId);
  const safeR = Math.max(14, Math.min(ARENA_HALF_W - 6, state.stormRadius - 6));
  spawnFreshCrateOnArena(state, boxes, 'golden', safeR, bx - 2.4, bz - 1.2);
  spawnFreshCrateOnArena(state, boxes, 'golden', safeR, bx + 2.4, bz - 1.2);
  spawnFreshCrateOnArena(state, boxes, 'mystery', safeR, bx, bz + 2.3);
}

function triggerBoomThirdBlast(
  state: MatchState,
  attacker: FighterRuntimeState,
  cx: number,
  cz: number
): void {
  const radius = 3.5;
  const bonusDmg = scaledDamage(attacker, 12, state.botDifficulty);
  addEffect(state, attacker.slot, cx, 0.9, cz, radius, '#f97316', 'BOOM!', 480, 'burst');
  addEffect(state, attacker.slot, cx, 0.24, cz, radius * 1.1, '#facc15', '', 380, 'ring');
  for (const foe of state.fighters) {
    if (foe.teamId === attacker.teamId || foe.hp <= 0) continue;
    const dx = foe.x - cx;
    const dz = foe.z - cz;
    const d = Math.hypot(dx, dz);
    if (d <= radius && foe.y < 3.0) {
      const len = d || 1;
      applyDamage(state, attacker, foe, bonusDmg, (dx / len) * 6.0, (dz / len) * 6.0, 'Wybuchowy Strzał', 0, 0, false);
    }
  }
  damageCratesInRadius(state, attacker, cx, cz, radius, bonusDmg);
  if (state.inkBoss && Math.hypot(state.inkBoss.x - cx, state.inkBoss.z - cz) <= radius + 1.45) {
    damageInkBoss(state, attacker, bonusDmg);
  }
}

function damageCrate(
  state: MatchState,
  crateIndex: number,
  attacker: FighterRuntimeState | null,
  rawDmg: number
): void {
  const crate = state.crates[crateIndex];
  if (!crate) return;
  const dmg = Math.max(4, Math.round(rawDmg));
  crate.hp = Math.max(0, crate.hp - dmg);
  crate.hitFlashMs = 200;
  const ownerSlot = attacker ? attacker.slot : 0;
  const hitColor =
    crate.kind === 'golden'
      ? '#eab308'
      : crate.kind === 'mystery'
        ? '#22d3ee'
        : crate.kind === 'ink-bomb'
          ? '#db2777'
          : '#d97706';
  addEffect(state, ownerSlot, crate.x, 1.85, crate.z, 0.9, hitColor, `-${dmg}`, 520, 'damage');
  if (crate.hp > 0) {
    addEffect(state, ownerSlot, crate.x, 0.95, crate.z, 1.1, hitColor, '', 210, 'crate-hit');
    return;
  }

  // Remove BEFORE triggering chain reactions to guarantee no infinite recursion
  state.crates.splice(crateIndex, 1);

  if (attacker && attacker.hp > 0) {
    addUltCharge(attacker, crate.kind === 'golden' ? 18 : 10);
    addFuryCharge(state, attacker, crate.kind === 'golden' ? 22 : 14);
  }

  if (crate.kind === 'golden') {
    const coinBonus = state.mutator === 'gold-rush' ? 12 : 6;
    if (attacker && attacker.hp > 0) {
      attacker.bonusCoins += coinBonus;
      addEffect(
        state,
        ownerSlot,
        attacker.x,
        attacker.y + 2.6,
        attacker.z,
        1.1,
        '#f59e0b',
        `+${coinBonus} MONET!`,
        900,
        'damage'
      );
    }
    addEffect(state, ownerSlot, crate.x, 1.1, crate.z, 3.0, '#facc15', 'ZŁOTA! x2', 780, 'crate-break');
    addEffect(state, ownerSlot, crate.x, 0.28, crate.z, 3.6, '#f59e0b', '', 560, 'ring');
    // ONLY place Power Cubes are created: 2 cubes from a Golden Crate + 1 bonus orb
    spawnCrateCube(state, crate.x - 0.95, crate.z);
    spawnCrateCube(state, crate.x + 0.95, crate.z);
    const bonusKind: MapPickupEntity['kind'] = Math.random() < 0.55 ? 'fury' : 'heal';
    state.pickups.push({
      id: `pk-${state.nextEntitySeq++}`,
      x: Math.max(-ARENA_HALF_W + 2, Math.min(ARENA_HALF_W - 2, crate.x)),
      y: 0.55,
      z: Math.max(-ARENA_HALF_D + 2, Math.min(ARENA_HALF_D - 2, crate.z + 0.95)),
      kind: bonusKind,
      label: getPickupLabel(bonusKind),
    });
    if (attacker) {
      state.lastEventText = `${attacker.nickname} rozbił Złotą Skrzynkę (+${coinBonus} monet, 2× Kostka)!`;
    }
  } else if (crate.kind === 'ink-bomb') {
    const blastRadius = 4.8;
    addEffect(state, ownerSlot, crate.x, 1.0, crate.z, blastRadius, '#d946ef', 'BUM TUSZ!', 760, 'ink-boom');
    addEffect(state, ownerSlot, crate.x, 0.25, crate.z, blastRadius * 1.1, '#a21caf', '', 560, 'ring');
    spawnCrateCube(state, crate.x, crate.z);
    for (const f of state.fighters) {
      if (f.hp <= 0) continue;
      const dx = f.x - crate.x;
      const dz = f.z - crate.z;
      const d = Math.hypot(dx, dz);
      if (d <= blastRadius && f.y < 3.4) {
        const blastDmg = f.shieldMs > 0 ? 12 : 28;
        f.hp = Math.max(0, f.hp - blastDmg);
        f.slowMs = Math.max(f.slowMs, 1400);
        f.hitFlashMs = 240;
        f.outOfCombatMs = 0;
        f.regenTickMs = 0;
        const len = d || 1;
        f.vx += (dx / len) * 8.5;
        f.vz += (dz / len) * 8.5;
        f.vy = Math.max(f.vy, 4.4);
        f.isGrounded = false;
        addEffect(state, f.slot, f.x, f.y + 2.25, f.z, 1.05, '#c026d3', `-${blastDmg} BUM!`, 680, 'damage');
        if (f.hp <= 0) {
          const killer = attacker && attacker.teamId !== f.teamId ? attacker : null;
          eliminateFighter(state, f, killer, 'wyleciał w powietrze od bomby atramentu');
        }
      }
    }
    damageCratesInRadius(state, attacker, crate.x, crate.z, blastRadius, 60);
    if (state.inkBoss && Math.hypot(state.inkBoss.x - crate.x, state.inkBoss.z - crate.z) <= blastRadius + 1.5) {
      damageInkBoss(state, attacker, 55);
    }
  } else if (crate.kind === 'mystery') {
    addEffect(state, ownerSlot, crate.x, 1.05, crate.z, 2.9, '#22d3ee', '? NIESPODZIANKA!', 840, 'mystery-pop');
    addEffect(state, ownerSlot, crate.x, 0.25, crate.z, 3.2, '#a855f7', '', 560, 'ring');
    // Strictly 1 Power Cube via spawnCrateCube + 1 fun surprise!
    spawnCrateCube(state, crate.x, crate.z);
    const surprise = Math.floor(Math.random() * 4);
    if (surprise === 0) {
      const pair: Array<MapPickupEntity['kind']> = Math.random() < 0.5 ? ['speed', 'shield'] : ['heal', 'fury'];
      pair.forEach((pKind, i) => {
        state.pickups.push({
          id: `pk-${state.nextEntitySeq++}`,
          x: Math.max(-ARENA_HALF_W + 2, Math.min(ARENA_HALF_W - 2, crate.x + (i === 0 ? -1.1 : 1.1))),
          y: 0.55,
          z: Math.max(-ARENA_HALF_D + 2, Math.min(ARENA_HALF_D - 2, crate.z + 0.6)),
          kind: pKind,
          label: getPickupLabel(pKind),
        });
      });
    } else if (surprise === 1 && attacker && attacker.hp > 0) {
      attacker.speedBoostMs = Math.max(attacker.speedBoostMs, 2600);
      addFuryCharge(state, attacker, 55);
      addEffect(state, attacker.slot, attacker.x, attacker.y + 2.5, attacker.z, 1.1, '#22d3ee', '+FURIA +TURBO!', 900, 'damage');
    } else if (surprise === 2) {
      for (const f of state.fighters) {
        if (f.hp <= 0 || (attacker && f.teamId === attacker.teamId)) continue;
        const dx = f.x - crate.x;
        const dz = f.z - crate.z;
        const d = Math.hypot(dx, dz);
        if (d <= 5.2 && f.y < 3.2) {
          const len = d || 1;
          f.vx += (dx / len) * 9.0;
          f.vz += (dz / len) * 9.0;
          f.vy = Math.max(f.vy, 4.2);
          f.isGrounded = false;
          if (attacker && attacker.hp > 0) {
            applyDamage(state, attacker, f, 18, 0, 0, 'Skrzynka Niespodzianka', 900);
          }
        }
      }
      addEffect(state, ownerSlot, crate.x, 0.3, crate.z, 5.2, '#38bdf8', 'FALA!', 520, 'ring');
    } else if (attacker && attacker.hp > 0) {
      const coins = state.mutator === 'gold-rush' ? 20 : 10;
      attacker.bonusCoins += coins;
      addEffect(state, attacker.slot, attacker.x, attacker.y + 2.5, attacker.z, 1.1, '#facc15', `+${coins} MONET!`, 900, 'damage');
    }
  } else {
    addEffect(state, ownerSlot, crate.x, 1.0, crate.z, 2.2, '#f59e0b', 'ROZBITE!', 620, 'crate-break');
    addEffect(state, ownerSlot, crate.x, 0.25, crate.z, 2.4, '#10b981', '', 480, 'ring');
    spawnCrateCube(state, crate.x, crate.z);
  }
}

function damageCratesInRadius(
  state: MatchState,
  attacker: FighterRuntimeState | null,
  cx: number,
  cz: number,
  radius: number,
  dmg: number
): void {
  // Snapshot IDs first so chain-exploding ink-bombs cannot corrupt reverse iteration indices
  const hitIds = state.crates
    .filter((c) => Math.hypot(c.x - cx, c.z - cz) <= radius + 0.95)
    .map((c) => c.id);
  for (const id of hitIds) {
    const idx = state.crates.findIndex((c) => c.id === id);
    if (idx >= 0) {
      damageCrate(state, idx, attacker, dmg);
    }
  }
}

function eliminateFighter(
  state: MatchState,
  victim: FighterRuntimeState,
  killer: FighterRuntimeState | null,
  hazardReason?: string
): void {
  if (victim.eliminatedAtMs !== null) return;
  const wasBounty = state.bountySlot === victim.slot;
  const aliveBefore = state.fighters.filter((f) => f.hp > 0 && f.eliminatedAtMs === null).length;
  victim.eliminatedAtMs = state.elapsedMs;
  victim.placement = aliveBefore + 1;
  victim.hp = 0;
  victim.dyingMs = 520;
  victim.vy = 5.5;
  victim.isGrounded = false;
  victim.portalChargeMs = 0;
  victim.portalId = null;
  victim.killStreak = 0;
  victim.multiKillCount = 0;

  const isDirectKill = Boolean(killer && killer.slot !== victim.slot);
  let streakVal = 0;
  let multiVal = 0;
  let claimedBounty = false;
  if (isDirectKill && killer) {
    killer.kills += 1;
    killer.killStreak += 1;
    killer.multiKillCount = killer.multiKillResetMs > 0 ? killer.multiKillCount + 1 : 1;
    killer.multiKillResetMs = 6500;
    streakVal = killer.killStreak;
    multiVal = killer.multiKillCount;
    addUltCharge(killer, 28);
    addFuryCharge(state, killer, 32);
    if (wasBounty) {
      claimedBounty = true;
      const bountyCoins = state.mutator === 'gold-rush' ? 30 : 15;
      killer.bonusCoins += bountyCoins;
      addUltCharge(killer, 45);
      addFuryCharge(state, killer, 28);
      if (killer.hp > 0) {
        killer.hp = Math.min(killer.maxHp, killer.hp + 20);
      }
      addEffect(
        state,
        killer.slot,
        victim.x,
        victim.y + 1.4,
        victim.z,
        3.8,
        '#facc15',
        `NAGRODA +${bountyCoins}!`,
        1100,
        'bounty'
      );
      state.lastEventText = `${killer.nickname} zgarnął Koronę Lidera od ${victim.nickname} (+${bountyCoins} monet)!`;
    } else {
      state.lastEventText = `${killer.nickname} wyeliminował ${victim.nickname}!`;
    }
  } else {
    state.lastEventText = hazardReason
      ? `${victim.nickname} ${hazardReason}!`
      : `${victim.nickname} odpadł w Atramentowej Burzy!`;
  }

  state.killFeed.push({
    id: `kf-${state.nextEntitySeq++}`,
    killerSlot: isDirectKill && killer ? killer.slot : null,
    killerName: isDirectKill && killer ? killer.nickname : null,
    killerTeamId: isDirectKill && killer ? killer.teamId : null,
    victimSlot: victim.slot,
    victimName: victim.nickname,
    victimTeamId: victim.teamId,
    isStorm: !isDirectKill,
    isBounty: claimedBounty || undefined,
    streak: streakVal > 0 ? streakVal : undefined,
    multiKill: multiVal >= 2 ? multiVal : undefined,
    timeMs: state.elapsedMs,
  });
  if (state.killFeed.length > 6) {
    state.killFeed.splice(0, state.killFeed.length - 6);
  }

  addEffect(state, victim.slot, victim.x, victim.y + 0.9, victim.z, 3.6, '#ef4444', 'KO!', 950, 'burst');
  addEffect(state, victim.slot, victim.x, 0.2, victim.z, 3.8, '#f97316', '', 700, 'ring');
  addEffect(state, victim.slot, victim.x, 0.35, victim.z, 5.2, '#facc15', '', 540, 'ring');

  // Drop 1/3 of the eliminated fighter's Power Cubes scattered safely nearby
  const droppedCubes = Math.floor((victim.powerCubes || 0) / 3);
  if (droppedCubes > 0) {
    const boxes = getArena3DGeometry(state.mapId);
    const scatterR = droppedCubes === 1 ? 0.95 : Math.min(2.6, 1.15 + droppedCubes * 0.22);
    const baseAngle = Math.random() * Math.PI * 2;
    for (let i = 0; i < droppedCubes; i++) {
      const a = baseAngle + (i / droppedCubes) * Math.PI * 2;
      let cx = Math.max(-ARENA_HALF_W + 2, Math.min(ARENA_HALF_W - 2, victim.x + Math.cos(a) * scatterR));
      let cz = Math.max(-ARENA_HALF_D + 2, Math.min(ARENA_HALF_D - 2, victim.z + Math.sin(a) * scatterR));
      if (!isSpotClear(cx, cz, boxes, 0.85)) {
        const safe = findSafeSpot(boxes, 3.8, victim.x, victim.z);
        cx = safe.x;
        cz = safe.z;
      }
      spawnCrateCube(state, cx, cz);
    }
    const cubeWord = droppedCubes === 1 ? 'KOSTKA' : droppedCubes <= 4 ? 'KOSTKI' : 'KOSTEK';
    addEffect(state, victim.slot, victim.x, 0.9, victim.z, 2.6, '#10b981', `+${droppedCubes} ${cubeWord}`, 900, 'ring');
  }

  // Drop 1 support orb (heal/fury)
  const dropKind: MapPickupEntity['kind'] = victim.powerCubes >= 2 ? 'fury' : 'heal';
  state.pickups.push({
    id: `pk-${state.nextEntitySeq++}`,
    x: Math.max(-ARENA_HALF_W + 2, Math.min(ARENA_HALF_W - 2, victim.x)),
    y: 0.55,
    z: Math.max(-ARENA_HALF_D + 2, Math.min(ARENA_HALF_D - 2, victim.z + (droppedCubes > 0 ? 0.55 : 0))),
    kind: dropKind,
    label: getPickupLabel(dropKind),
  });

  refreshBountyLeader(state);
}

function applyDamage(
  state: MatchState,
  attacker: FighterRuntimeState,
  defender: FighterRuntimeState,
  rawDamage: number,
  knockX: number,
  knockZ: number,
  label: string,
  slowMs = 0,
  stunMs = 0,
  allowOnHit = true
): void {
  if (defender.hp <= 0 || attacker.hp <= 0 || defender.teamId === attacker.teamId) return;

  if (defender.counterMs > 0) {
    defender.counterMs = 0;
    const reflected = Math.max(4, Math.round(rawDamage * 0.85));
    attacker.hp = Math.max(0, attacker.hp - reflected);
    attacker.hitFlashMs = 240;
    attacker.outOfCombatMs = 0;
    attacker.regenTickMs = 0;
    const len = Math.hypot(knockX, knockZ) || 1;
    attacker.vx -= (knockX / len) * 6.5;
    attacker.vz -= (knockZ / len) * 6.5;
    defender.damageDealt += reflected;
    addUltCharge(defender, 22);
    addFuryCharge(state, defender, 16);
    addEffect(
      state,
      defender.slot,
      attacker.x,
      attacker.y + 2.1,
      attacker.z,
      1.2,
      '#f59e0b',
      `-${reflected} KONTRA!`,
      700,
      'damage'
    );
    state.lastEventText = `${defender.nickname} skontrował ${label} (-${reflected} HP)!`;
    if (attacker.hp <= 0) eliminateFighter(state, attacker, defender);
    return;
  }

  const multiplier = defender.shieldMs > 0 ? 0.35 : 1;
  // Slow down bot-vs-bot fights so matches stay lively and bots do not wipe each other out instantly
  const botVsBotMult = attacker.isBot && defender.isBot ? 0.46 : 1;
  const dmg = Math.max(1, Math.round(rawDamage * multiplier * botVsBotMult));
  defender.hp = Math.max(0, defender.hp - dmg);
  defender.hitFlashMs = 240;
  defender.outOfCombatMs = 0;
  defender.regenTickMs = 0;
  attacker.outOfCombatMs = 0;
  attacker.regenTickMs = 0;

  const kbScale = defender.shieldMs > 0 ? 0.35 : 1;
  defender.vx += knockX * kbScale;
  defender.vz += knockZ * kbScale;
  if (defender.isGrounded && (knockX !== 0 || knockZ !== 0)) {
    defender.vy = 4.2;
    defender.isGrounded = false;
  }
  const effectiveSlow = allowOnHit && hasPerk(attacker, 'frost') ? Math.max(slowMs, 1200) : slowMs;
  if (effectiveSlow > 0) defender.slowMs = Math.max(defender.slowMs, effectiveSlow);
  if (stunMs > 0) defender.stunMs = Math.max(defender.stunMs, stunMs);

  attacker.damageDealt += dmg;
  attacker.comboCount += 1;
  attacker.comboResetMs = 2400;
  const weapon = getWeaponById(attacker.weaponId);
  const ultGain = Math.min(28, Math.round(dmg * (1.25 + weapon.reloadBonusPct / 100)));
  addUltCharge(attacker, ultGain);
  addUltCharge(defender, 8);
  addFuryCharge(state, attacker, Math.min(18, 9 + attacker.comboCount * 1.5));

  if (allowOnHit && hasPerk(attacker, 'vampire') && attacker.hp < attacker.maxHp) {
    const vamp = Math.max(2, Math.round(dmg * 0.2));
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + vamp);
    if (vamp >= 3) {
      addEffect(state, attacker.slot, attacker.x, attacker.y + 2.0, attacker.z, 0.85, '#fb7185', `+${vamp}`, 480, 'damage');
    }
  }

  const comboTag = attacker.comboCount >= 2 ? ` x${attacker.comboCount}` : '';
  addEffect(
    state,
    attacker.slot,
    defender.x,
    defender.y + 2.3,
    defender.z,
    1.15,
    defender.shieldMs > 0 ? '#0284c7' : '#dc2626',
    `-${dmg}${comboTag}`,
    650,
    'damage'
  );
  const isHeavyHit = dmg >= 14 || attacker.comboCount >= 2;
  addEffect(
    state,
    attacker.slot,
    defender.x,
    defender.y + 1.0,
    defender.z,
    isHeavyHit ? 2.05 : 1.55,
    defender.shieldMs > 0 ? '#38bdf8' : isHeavyHit ? '#facc15' : '#f97316',
    '',
    isHeavyHit ? 340 : 280,
    'burst'
  );
  if (isHeavyHit) {
    addEffect(
      state,
      attacker.slot,
      defender.x,
      0.24,
      defender.z,
      Math.min(3.4, 1.9 + attacker.comboCount * 0.25),
      defender.shieldMs > 0 ? '#0ea5e9' : '#ef4444',
      '',
      320,
      'ring'
    );
  }
  state.lastEventText = `${attacker.nickname}: ${label} (-${dmg} HP)`;

  if (defender.hp <= 0) {
    eliminateFighter(state, defender, attacker);
  }
}

function addProjectile(
  state: MatchState,
  ownerSlot: number,
  teamId: number,
  x: number,
  y: number,
  z: number,
  vx: number,
  vy: number,
  vz: number,
  radius: number,
  damage: number,
  color: string,
  kind: ProjectileEntity['kind'],
  lifeMs: number,
  slowMs = 0,
  piercing = false,
  isBoom = false,
  isTwinBeam = false
): void {
  const id = `proj-${state.nextEntitySeq++}`;
  const owner = ownerSlot > 0 ? state.fighters.find((f) => f.slot === ownerSlot) : undefined;
  const isHyper = Boolean(owner && owner.hyperMs > 0);
  const isFrost = Boolean(owner && hasPerk(owner, 'frost'));
  const canBounce = kind !== 'beam' && kind !== 'boss-orb' && Math.abs(vy) < 1;
  const bouncesLeft = canBounce
    ? (state.mutator === 'ricochet' ? 2 : 0) + (owner && hasPerk(owner, 'ricochet') ? 1 : 0)
    : 0;
  const sizeMult =
    (ownerSlot > 0 && state.mutator === 'hyper-brawl' ? 1.22 : 1) * (isHyper ? 1.18 : 1);
  state.projectiles.push({
    id,
    ownerSlot,
    teamId,
    x,
    y,
    z,
    vx,
    vy,
    vz,
    radius: radius * sizeMult,
    damage,
    color,
    kind,
    lifeMs,
    slowMs,
    piercing,
    bouncesLeft: bouncesLeft > 0 ? bouncesLeft : undefined,
    isHyper: isHyper || undefined,
    isFrost: isFrost || undefined,
    isBoom: isBoom || undefined,
    isTwinBeam: isTwinBeam || undefined,
    fighterId: owner?.fighterId,
    skinId: owner && owner.skinId && owner.skinId !== 'default' ? owner.skinId : undefined,
  });
}

function findNearestOpponent(
  state: MatchState,
  actor: FighterRuntimeState,
  maxDist = Infinity
): FighterRuntimeState | null {
  let best: FighterRuntimeState | null = null;
  let bestD = maxDist;
  for (const f of state.fighters) {
    if (f.teamId === actor.teamId || f.hp <= 0) continue;
    const d = Math.hypot(f.x - actor.x, f.z - actor.z);
    if (d < bestD) {
      bestD = d;
      best = f;
    }
  }
  return best;
}

function resolveAimDir(
  state: MatchState,
  actor: FighterRuntimeState,
  input: PlayerInputState
): { dirX: number; dirZ: number; target: FighterRuntimeState | null } {
  const nearest = findNearestOpponent(state, actor);
  if (typeof input.aimX === 'number' && typeof input.aimZ === 'number') {
    const dx = input.aimX - actor.x;
    const dz = input.aimZ - actor.z;
    const len = Math.hypot(dx, dz);
    if (len > 0.25) {
      return { dirX: dx / len, dirZ: dz / len, target: nearest };
    }
  }
  if (nearest) {
    const dx = nearest.x - actor.x;
    const dz = nearest.z - actor.z;
    const len = Math.hypot(dx, dz);
    if (len > 0.1 && len <= 17) {
      return { dirX: dx / len, dirZ: dz / len, target: nearest };
    }
  }
  // Auto-assist toward Król Kleks mini-boss when no enemy is closer
  if (state.inkBoss) {
    const bd = Math.hypot(state.inkBoss.x - actor.x, state.inkBoss.z - actor.z);
    if (bd > 0.2 && bd <= 14.5) {
      return {
        dirX: (state.inkBoss.x - actor.x) / bd,
        dirZ: (state.inkBoss.z - actor.z) / bd,
        target: nearest,
      };
    }
  }
  // Auto-assist toward a nearby destructible crate when no enemy is close
  let bestCrate: CrateEntity | null = null;
  let bestCrateDist = 11.5;
  for (const c of state.crates) {
    const d = Math.hypot(c.x - actor.x, c.z - actor.z);
    if (d < bestCrateDist) {
      bestCrateDist = d;
      bestCrate = c;
    }
  }
  if (bestCrate && bestCrateDist > 0.2) {
    return {
      dirX: (bestCrate.x - actor.x) / bestCrateDist,
      dirZ: (bestCrate.z - actor.z) / bestCrateDist,
      target: nearest,
    };
  }
  return {
    dirX: Math.cos(actor.facingAngle),
    dirZ: Math.sin(actor.facingAngle),
    target: nearest,
  };
}

function triggerPower(
  state: MatchState,
  actor: FighterRuntimeState,
  input: PlayerInputState,
  power: CombatPower
): void {
  actor.attackAnimMs = 340;
  actor.lastAttackSlot = power.slot;
  actor.outOfCombatMs = 0;
  actor.regenTickMs = 0;
  const { dirX, dirZ, target } = resolveAimDir(state, actor, input);
  actor.facingAngle = Math.atan2(dirZ, dirX);
  actor.facing = dirX >= 0 ? 1 : -1;

  const weapon = getWeaponById(actor.weaponId);
  const spdMult = 1 + weapon.projectileSpeedPct / 100;
  const dmg = scaledDamage(actor, power.damage, state.botDifficulty);
  const enemies = state.fighters.filter((f) => f.teamId !== actor.teamId && f.hp > 0);
  const worldRange = Math.max(3.1, power.range * 0.03) * (state.mutator === 'hyper-brawl' ? 1.1 : 1);
  const hitBossAoE = (cx: number, cz: number, rad: number, amt: number) => {
    if (state.inkBoss && Math.hypot(state.inkBoss.x - cx, state.inkBoss.z - cz) <= rad + 1.55) {
      damageInkBoss(state, actor, amt);
    }
  };

  if (power.slot === 'basic') {
    if (actor.ammo < 1) return;
    actor.ammo = Math.max(0, actor.ammo - 1);
    actor.basicCooldownMs = Math.min(340, power.cooldownMs);
    actor.basicShotCounter = (actor.basicShotCounter || 0) + 1;
    const isBoomShot = hasPerk(actor, 'boom-third') && actor.basicShotCounter % 3 === 0;

    if (power.kind === 'melee') {
      addEffect(
        state,
        actor.slot,
        actor.x + dirX * 1.5,
        actor.y + 0.9,
        actor.z + dirZ * 1.5,
        worldRange * 0.72,
        power.color,
        '',
        280,
        'ring'
      );
      addEffect(
        state,
        actor.slot,
        actor.x + dirX * 1.6,
        actor.y + 0.95,
        actor.z + dirZ * 1.6,
        1.1,
        power.color,
        '',
        220,
        'burst'
      );
      for (const foe of enemies) {
        const dx = foe.x - actor.x;
        const dz = foe.z - actor.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= worldRange + 0.7 && Math.abs(foe.y - actor.y) <= 2.6) {
          const dot = dist > 0.01 ? (dx * dirX + dz * dirZ) / dist : 1;
          if (dot >= 0.08 || dist <= 1.8) {
            applyDamage(state, actor, foe, dmg, dirX * 5.8, dirZ * 5.8, power.name);
          }
        }
      }
      damageCratesInRadius(state, actor, actor.x + dirX * 1.6, actor.z + dirZ * 1.6, worldRange * 0.78, dmg);
      hitBossAoE(actor.x + dirX * 1.6, actor.z + dirZ * 1.6, worldRange * 0.85, dmg);
      addEffect(state, actor.slot, actor.x + dirX * 1.4, actor.y + 0.9, actor.z + dirZ * 1.4, worldRange * 0.75, power.color, '', 220, 'slash-wave');
      if (isBoomShot) {
        triggerBoomThirdBlast(state, actor, actor.x + dirX * 1.9, actor.z + dirZ * 1.9);
      }
    } else if (power.kind === 'projectile') {
      const pKind: ProjectileEntity['kind'] =
        actor.fighterId === 'liner'
          ? 'ruler'
          : actor.fighterId === 'woren'
            ? 'pencil'
            : actor.fighterId === 'admiros'
              ? 'rune'
              : actor.fighterId === 'takis'
                ? 'spice'
                : actor.fighterId === 'klucz'
                  ? 'key'
                  : actor.fighterId === 'marchewkowy-kolor'
                    ? 'carrot'
                    : actor.fighterId === 'mysi-ninja'
                      ? 'shuriken'
                      : 'ink';
      const pSpeed = 17.5 * spdMult;
      if (actor.fighterId === 'doublemark') {
        const perpX = -dirZ;
        const perpZ = dirX;
        addProjectile(
          state,
          actor.slot,
          actor.teamId,
          actor.x + dirX * 0.9 + perpX * 0.38,
          actor.y + 1.0,
          actor.z + dirZ * 0.9 + perpZ * 0.38,
          dirX * pSpeed,
          0,
          dirZ * pSpeed,
          0.48,
          Math.round(dmg * 0.53),
          power.color,
          'ink',
          1150,
          0,
          false,
          isBoomShot
        );
        addProjectile(
          state,
          actor.slot,
          actor.teamId,
          actor.x + dirX * 0.9 - perpX * 0.38,
          actor.y + 1.0,
          actor.z + dirZ * 0.9 - perpZ * 0.38,
          dirX * pSpeed,
          0,
          dirZ * pSpeed,
          0.48,
          Math.round(dmg * 0.53),
          '#0284c7',
          'ink',
          1150
        );
      } else if (actor.fighterId === 'carlos') {
        const baseAngle = Math.atan2(dirZ, dirX);
        const spreadAngles = [-0.15, 0, 0.15];
        for (let i = 0; i < spreadAngles.length; i++) {
          const a = baseAngle + spreadAngles[i];
          const gx = Math.cos(a);
          const gz = Math.sin(a);
          const dropDmg = i === 1 ? Math.round(dmg * 0.44) : Math.round(dmg * 0.34);
          const dropSpd = i === 1 ? pSpeed * 1.06 : pSpeed * 0.98;
          addProjectile(
            state,
            actor.slot,
            actor.teamId,
            actor.x + gx * 1.0,
            actor.y + 0.95,
            actor.z + gz * 1.0,
            gx * dropSpd,
            0,
            gz * dropSpd,
            i === 1 ? 0.56 : 0.46,
            dropDmg,
            i === 1 ? '#f8fafc' : power.color,
            'ink',
            1220,
            950,
            false,
            isBoomShot && i === 1
          );
        }
        addEffect(state, actor.slot, actor.x + dirX * 1.15, actor.y + 0.85, actor.z + dirZ * 1.15, 1.55, '#f97316', '', 280, 'burst');
      } else {
        addProjectile(
          state,
          actor.slot,
          actor.teamId,
          actor.x + dirX * 0.95,
          actor.y + 1.0,
          actor.z + dirZ * 0.95,
          dirX * pSpeed,
          0,
          dirZ * pSpeed,
          0.54,
          dmg,
          power.color,
          pKind,
          1250,
          0,
          false,
          isBoomShot
        );
      }
    }
    return;
  }

  if (power.slot === 'special') {
    actor.specialCooldownMs = power.cooldownMs;
    switch (power.kind) {
      case 'spin': {
        actor.spinMs = 820;
        addEffect(state, actor.slot, actor.x, actor.y + 0.85, actor.z, worldRange * 1.05, power.color, power.name, 520);
        for (const foe of enemies) {
          const dx = foe.x - actor.x;
          const dz = foe.z - actor.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= worldRange + 0.6 && Math.abs(foe.y - actor.y) <= 2.6) {
            const kLen = dist || 1;
            applyDamage(state, actor, foe, dmg, (dx / kLen) * 7.5, (dz / kLen) * 7.5, power.name);
          }
        }
        damageCratesInRadius(state, actor, actor.x, actor.z, worldRange + 0.4, dmg);
        hitBossAoE(actor.x, actor.z, worldRange + 0.5, dmg);
        break;
      }
      case 'cloud': {
        const cx = actor.x + dirX * 2.1;
        const cz = actor.z + dirZ * 2.1;
        addEffect(state, actor.slot, cx, actor.y + 0.8, cz, worldRange * 0.82, power.color, power.name, 800, 'burst');
        for (const foe of enemies) {
          if (Math.hypot(foe.x - cx, foe.z - cz) <= worldRange * 0.88 && Math.abs(foe.y - actor.y) <= 2.8) {
            applyDamage(state, actor, foe, dmg, dirX * 4.2, dirZ * 4.2, power.name, 1650);
          }
        }
        damageCratesInRadius(state, actor, cx, cz, worldRange * 0.85, dmg);
        hitBossAoE(cx, cz, worldRange * 0.88, dmg);
        break;
      }
      case 'dash':
      case 'roll': {
        const isCarlosSpecial = power.id === 'carlos-special';
        const isKregSpecial = power.id === 'kregielon-special';
        const dashSpd = isKregSpecial ? 29.0 : isCarlosSpecial ? 26.5 : power.kind === 'roll' ? 21.5 : 16.5;
        const dashMs = isKregSpecial ? 480 : isCarlosSpecial ? 460 : 250;
        actor.vx = dirX * dashSpd;
        actor.vz = dirZ * dashSpd;
        actor.dashAnimMs = dashMs;
        addEffect(state, actor.slot, actor.x + dirX * 1.4, actor.y + 0.8, actor.z + dirZ * 1.4, isKregSpecial || isCarlosSpecial ? 3.2 : 2.5, power.color, power.name, 480, 'burst');
        if (isKregSpecial || isCarlosSpecial) {
          addEffect(state, actor.slot, actor.x, actor.y + 0.35, actor.z, 2.4, power.color, '', 420, 'ring');
          addEffect(state, actor.slot, actor.x - dirX * 0.9, actor.y + 0.3, actor.z - dirZ * 0.9, 1.9, isKregSpecial ? '#fde047' : '#fef08a', '', 380, 'dust');
        }
        for (const foe of enemies) {
          if (Math.hypot(foe.x - actor.x, foe.z - actor.z) <= worldRange + 0.7 && Math.abs(foe.y - actor.y) <= 2.5) {
            applyDamage(
              state,
              actor,
              foe,
              dmg,
              dirX * 8.8,
              dirZ * 8.8,
              power.name,
              0,
              power.kind === 'roll' ? 580 : 0
            );
          }
        }
        damageCratesInRadius(state, actor, actor.x + dirX * 1.6, actor.z + dirZ * 1.6, worldRange * 0.78, dmg);
        hitBossAoE(actor.x + dirX * 1.6, actor.z + dirZ * 1.6, worldRange * 0.85, dmg);
        break;
      }
      case 'trap': {
        const isCarlosTrap = power.id === 'carlos-special';
        const forwardDist = isCarlosTrap ? 4.2 : 2.0;
        const tx = actor.x + dirX * forwardDist;
        const tz = actor.z + dirZ * forwardDist;
        const trapRadius = isCarlosTrap ? worldRange * 0.78 : worldRange * 0.7;
        addEffect(state, actor.slot, tx, 0.25, tz, trapRadius, power.color, power.name, 950, isCarlosTrap ? 'ink-boom' : 'ring');
        if (isCarlosTrap) {
          addEffect(state, actor.slot, tx, 0.18, tz, trapRadius * 1.15, '#f8fafc', '', 720, 'ring');
          addEffect(state, actor.slot, actor.x + dirX * 1.1, actor.y + 0.85, actor.z + dirZ * 1.1, 1.45, '#eab308', '', 320, 'burst');
          addEffect(state, actor.slot, tx, 0.3, tz, trapRadius * 0.85, '#fef08a', '', 560, 'dust');
        }
        for (const foe of enemies) {
          if (Math.hypot(foe.x - tx, foe.z - tz) <= (isCarlosTrap ? trapRadius + 0.6 : worldRange * 0.78) && Math.abs(foe.y - actor.y) <= 2.5) {
            applyDamage(
              state,
              actor,
              foe,
              dmg,
              0,
              0,
              power.name,
              isCarlosTrap ? 2200 : 1900,
              isCarlosTrap ? 1050 : 1250
            );
          }
        }
        damageCratesInRadius(state, actor, tx, tz, trapRadius, dmg);
        hitBossAoE(tx, tz, trapRadius + 0.4, dmg);
        break;
      }
      case 'counter': {
        actor.counterMs = 1350;
        addEffect(state, actor.slot, actor.x, actor.y + 1.0, actor.z, 2.2, power.color, 'Kontra!', 700);
        state.lastEventText = `${actor.nickname} ustawia blok kontry!`;
        break;
      }
      case 'shield': {
        actor.shieldMs = 2500;
        addUltCharge(actor, 22);
        addEffect(state, actor.slot, actor.x, actor.y + 1.0, actor.z, 2.5, power.color, 'Tarcza Geometrii', 680);
        for (const foe of enemies) {
          const dx = foe.x - actor.x;
          const dz = foe.z - actor.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= worldRange) {
            const len = dist || 1;
            applyDamage(state, actor, foe, dmg, (dx / len) * 5.6, (dz / len) * 5.6, power.name);
          }
        }
        damageCratesInRadius(state, actor, actor.x, actor.z, worldRange, dmg);
        hitBossAoE(actor.x, actor.z, worldRange, dmg);
        break;
      }
      case 'blink': {
        addEffect(state, actor.slot, actor.x, actor.y + 0.9, actor.z, 1.7, power.color, 'Skok!', 340);
        actor.x = Math.max(-ARENA_HALF_W + 1, Math.min(ARENA_HALF_W - 1, actor.x + dirX * 6.2));
        actor.z = Math.max(-ARENA_HALF_D + 1, Math.min(ARENA_HALF_D - 1, actor.z + dirZ * 6.2));
        addEffect(state, actor.slot, actor.x, actor.y + 0.9, actor.z, 2.5, power.color, power.name, 420);
        for (const foe of enemies) {
          if (Math.hypot(foe.x - actor.x, foe.z - actor.z) <= 3.6 && Math.abs(foe.y - actor.y) <= 2.6) {
            applyDamage(state, actor, foe, dmg, dirX * 5.4, dirZ * 5.4, power.name);
          }
        }
        damageCratesInRadius(state, actor, actor.x, actor.z, 3.6, dmg);
        hitBossAoE(actor.x, actor.z, 3.8, dmg);
        break;
      }
      case 'aura': {
        addEffect(state, actor.slot, actor.x, actor.y + 0.9, actor.z, worldRange * 0.85, power.color, power.name, 680);
        for (const foe of enemies) {
          const dx = foe.x - actor.x;
          const dz = foe.z - actor.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= worldRange) {
            const len = dist || 1;
            applyDamage(state, actor, foe, dmg, (dx / len) * 6.4, (dz / len) * 6.4, power.name);
          }
        }
        damageCratesInRadius(state, actor, actor.x, actor.z, worldRange, dmg);
        hitBossAoE(actor.x, actor.z, worldRange, dmg);
        break;
      }
      case 'lifesteal': {
        actor.vx = dirX * 11.5;
        actor.vz = dirZ * 11.5;
        addEffect(state, actor.slot, actor.x + dirX * 1.3, actor.y + 0.9, actor.z + dirZ * 1.3, 2.4, power.color, power.name, 460);
        let healed = false;
        for (const foe of enemies) {
          if (Math.hypot(foe.x - actor.x, foe.z - actor.z) <= worldRange && Math.abs(foe.y - actor.y) <= 2.5) {
            applyDamage(state, actor, foe, dmg, dirX * 5.2, dirZ * 5.2, power.name);
            healed = true;
          }
        }
        damageCratesInRadius(state, actor, actor.x + dirX * 1.3, actor.z + dirZ * 1.3, worldRange * 0.85, dmg);
        if (state.inkBoss && Math.hypot(state.inkBoss.x - (actor.x + dirX * 1.3), state.inkBoss.z - (actor.z + dirZ * 1.3)) <= worldRange + 1.2) {
          damageInkBoss(state, actor, dmg);
          healed = true;
        }
        if (healed) {
          actor.hp = Math.min(actor.maxHp, actor.hp + 18);
          addEffect(state, actor.slot, actor.x, actor.y + 2.3, actor.z, 1.0, '#16a34a', '+18 HP', 650, 'damage');
        }
        break;
      }
    }
    return;
  }

  // ULTIMATE (SUPER)
  if (actor.ultCharge < 100) return;
  actor.ultCharge = 0;

  switch (power.kind) {
    case 'slam': {
      actor.vy = 11.5;
      actor.isGrounded = false;
      addEffect(state, actor.slot, actor.x, 0.35, actor.z, worldRange * 0.95, power.color, power.name, 800, 'burst');
      addEffect(state, actor.slot, actor.x, 0.25, actor.z, worldRange * 1.05, '#facc15', '', 600, 'ring');
      for (const foe of enemies) {
        const dx = foe.x - actor.x;
        const dz = foe.z - actor.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= worldRange) {
          const len = dist || 1;
          applyDamage(state, actor, foe, dmg, (dx / len) * 9.5, (dz / len) * 9.5, power.name, 0, 560);
        }
      }
      damageCratesInRadius(state, actor, actor.x, actor.z, worldRange, dmg);
      hitBossAoE(actor.x, actor.z, worldRange, dmg);
      break;
    }
    case 'frenzy': {
      actor.vx = dirX * 19.5;
      actor.vz = dirZ * 19.5;
      addEffect(state, actor.slot, actor.x + dirX * 2.2, actor.y + 0.9, actor.z + dirZ * 2.2, 3.6, power.color, power.name, 600, 'burst');
      for (const foe of enemies) {
        if (Math.hypot(foe.x - actor.x, foe.z - actor.z) <= worldRange + 0.6) {
          applyDamage(state, actor, foe, dmg, dirX * 7.8, dirZ * 7.8, power.name);
        }
      }
      damageCratesInRadius(state, actor, actor.x + dirX * 1.8, actor.z + dirZ * 1.8, worldRange, dmg);
      hitBossAoE(actor.x + dirX * 1.8, actor.z + dirZ * 1.8, worldRange, dmg);
      break;
    }
    case 'flood': {
      const isCarlosUlt = power.id === 'carlos-ult';
      const fx = actor.x + dirX * (isCarlosUlt ? 4.4 : 3.8);
      const fz = actor.z + dirZ * (isCarlosUlt ? 4.4 : 3.8);
      addEffect(state, actor.slot, fx, 0.25, fz, worldRange * 0.9, power.color, power.name, 1020, isCarlosUlt ? 'ink-boom' : 'burst');
      addEffect(state, actor.slot, fx, 0.18, fz, worldRange * 1.12, '#f8fafc', '', 760, 'ring');
      if (isCarlosUlt) {
        addEffect(state, actor.slot, fx, 0.22, fz, worldRange * 0.72, '#fde047', '', 680, 'ring');
        const sprayCount = 8;
        for (let i = 0; i < sprayCount; i++) {
          const sa = (i / sprayCount) * Math.PI * 2;
          const sgx = Math.cos(sa);
          const sgz = Math.sin(sa);
          addProjectile(
            state,
            actor.slot,
            actor.teamId,
            fx + sgx * 0.9,
            0.9,
            fz + sgz * 0.9,
            sgx * 13.5,
            0,
            sgz * 13.5,
            0.5,
            Math.round(dmg * 0.24),
            i % 2 === 0 ? '#f8fafc' : '#f97316',
            'ink',
            680,
            1500
          );
        }
      }
      for (const foe of enemies) {
        if (Math.hypot(foe.x - fx, foe.z - fz) <= worldRange * (isCarlosUlt ? 0.92 : 0.85)) {
          applyDamage(state, actor, foe, dmg, dirX * (isCarlosUlt ? 4.2 : 6.8), dirZ * (isCarlosUlt ? 4.2 : 6.8), power.name, isCarlosUlt ? 2600 : 2200, isCarlosUlt ? 420 : 0);
        }
      }
      damageCratesInRadius(state, actor, fx, fz, worldRange * 0.88, dmg);
      hitBossAoE(fx, fz, worldRange * 0.92, dmg);
      break;
    }
    case 'fortress': {
      actor.shieldMs = 3500;
      actor.hp = Math.min(actor.maxHp, actor.hp + 30);
      addEffect(state, actor.slot, actor.x, actor.y + 0.9, actor.z, worldRange * 0.88, power.color, power.name, 780);
      addEffect(state, actor.slot, actor.x, actor.y + 2.3, actor.z, 1.1, '#16a34a', '+30 HP', 700, 'damage');
      for (const foe of enemies) {
        const dx = foe.x - actor.x;
        const dz = foe.z - actor.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= worldRange) {
          const len = dist || 1;
          applyDamage(state, actor, foe, dmg, (dx / len) * 8.2, (dz / len) * 8.2, power.name);
        }
      }
      damageCratesInRadius(state, actor, actor.x, actor.z, worldRange, dmg);
      hitBossAoE(actor.x, actor.z, worldRange, dmg);
      break;
    }
    case 'laser':
    case 'twinbeam': {
      const isTwin = power.kind === 'twinbeam';
      const bSpeed = (isTwin ? 26 : 29) * spdMult;
      const bLife = isTwin ? 1200 : 1080;
      const beamAngle = Math.atan2(dirZ, dirX);
      addProjectile(
        state,
        actor.slot,
        actor.teamId,
        actor.x + dirX * 1.2,
        actor.y + 1.0,
        actor.z + dirZ * 1.2,
        dirX * bSpeed,
        0,
        dirZ * bSpeed,
        isTwin ? 1.05 : 0.82,
        dmg,
        power.color,
        'beam',
        bLife,
        0,
        true,
        false,
        isTwin
      );
      if (isTwin) {
        addEffect(
          state,
          actor.slot,
          actor.x + dirX * 1.05,
          actor.y + 0.95,
          actor.z + dirZ * 1.05,
          30,
          '#9333ea',
          '',
          680,
          'twin-beam-flash',
          beamAngle
        );
        addEffect(
          state,
          actor.slot,
          actor.x + dirX * 1.25,
          actor.y + 1.05,
          actor.z + dirZ * 1.25,
          3.4,
          '#06b6d4',
          '',
          520,
          'burst'
        );
        addEffect(
          state,
          actor.slot,
          actor.x + dirX * 4.8,
          actor.y + 1.1,
          actor.z + dirZ * 4.8,
          4.0,
          '#7c3aed',
          power.name,
          720,
          'ring'
        );
      } else {
        addEffect(state, actor.slot, actor.x + dirX * 4.8, actor.y + 1.0, actor.z + dirZ * 4.8, 3.2, power.color, power.name, 560);
      }
      break;
    }
    case 'triangles': {
      const baseAngle = Math.atan2(dirZ, dirX);
      for (const offset of [-0.26, 0, 0.26]) {
        const a = baseAngle + offset;
        addProjectile(
          state,
          actor.slot,
          actor.teamId,
          actor.x + Math.cos(a) * 1.0,
          actor.y + 1.0,
          actor.z + Math.sin(a) * 1.0,
          Math.cos(a) * 19.5 * spdMult,
          0,
          Math.sin(a) * 19.5 * spdMult,
          0.62,
          Math.round(dmg * 0.42),
          power.color,
          actor.fighterId === 'mysi-ninja' ? 'shuriken' : 'triangle',
          1350
        );
      }
      addEffect(state, actor.slot, actor.x + dirX * 1.3, actor.y + 1.0, actor.z + dirZ * 1.3, 2.8, power.color, power.name, 560);
      break;
    }
    case 'spiral': {
      addEffect(state, actor.slot, actor.x, actor.y + 1.0, actor.z, worldRange * 0.92, power.color, power.name, 820, 'burst');
      for (const foe of enemies) {
        const dx = foe.x - actor.x;
        const dz = foe.z - actor.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= worldRange) {
          foe.x = actor.x + dirX * 1.9 + (Math.random() - 0.5) * 1.1;
          foe.z = actor.z + dirZ * 1.9 + (Math.random() - 0.5) * 1.1;
          applyDamage(state, actor, foe, dmg, dirX * 8.4, dirZ * 8.4, power.name, 0, 500);
        }
      }
      damageCratesInRadius(state, actor, actor.x, actor.z, worldRange, dmg);
      hitBossAoE(actor.x, actor.z, worldRange, dmg);
      break;
    }
    case 'roar': {
      addEffect(state, actor.slot, actor.x, actor.y + 1.0, actor.z, worldRange * 0.95, power.color, power.name, 820, 'burst');
      addEffect(state, actor.slot, actor.x, 0.25, actor.z, worldRange * 1.05, power.color, '', 600, 'ring');
      for (const foe of enemies) {
        const dx = foe.x - actor.x;
        const dz = foe.z - actor.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= worldRange) {
          const len = dist || 1;
          applyDamage(state, actor, foe, dmg, (dx / len) * 9.5, (dz / len) * 9.5, power.name, 0, 820);
        }
      }
      damageCratesInRadius(state, actor, actor.x, actor.z, worldRange, dmg);
      hitBossAoE(actor.x, actor.z, worldRange, dmg);
      break;
    }
    case 'rain': {
      const tx = target ? target.x : actor.x + dirX * 6;
      const tz = target ? target.z : actor.z + dirZ * 6;
      const offsets = [
        [0, 0],
        [2.0, 1.5],
        [-2.0, -1.5],
        [2.0, -1.5],
        [-2.0, 1.5],
      ];
      const rainKind: ProjectileEntity['kind'] =
        actor.fighterId === 'marchewkowy-kolor' ? 'carrot' : 'apple';
      offsets.forEach(([ox, oz], idx) => {
        addProjectile(
          state,
          actor.slot,
          actor.teamId,
          Math.max(-ARENA_HALF_W + 1, Math.min(ARENA_HALF_W - 1, tx + ox)),
          10.5 + idx * 1.2,
          Math.max(-ARENA_HALF_D + 1, Math.min(ARENA_HALF_D - 1, tz + oz)),
          0,
          -14,
          0,
          0.72,
          Math.round(dmg * 0.42),
          power.color,
          rainKind,
          1350
        );
      });
      addEffect(state, actor.slot, tx, 0.3, tz, 3.6, power.color, power.name, 680);
      break;
    }
  }
}

export function stepMatchState(
  state: MatchState,
  inputs: PlayerInputState[],
  dtMs: number
): void {
  if (state.status !== 'fighting') return;

  const dtSec = Math.min(0.05, dtMs / 1000);
  state.elapsedMs += dtMs;
  const boxes = getArena3DGeometry(state.mapId);

  // 3-second Round Start Countdown before movement/attacks begin
  if (state.countdownMs > 0) {
    state.countdownMs = Math.max(0, state.countdownMs - dtMs);
    for (let i = 0; i < state.fighters.length; i++) {
      const actor = state.fighters[i];
      const input = inputs[i];
      if (input && typeof input.aimX === 'number' && typeof input.aimZ === 'number') {
        const dx = input.aimX - actor.x;
        const dz = input.aimZ - actor.z;
        if (Math.hypot(dx, dz) > 0.25) {
          actor.facingAngle = Math.atan2(dz, dx);
          actor.facing = dx >= 0 ? 1 : -1;
        }
      }
      if (actor.activeEmoteMs > 0) {
        actor.activeEmoteMs = Math.max(0, actor.activeEmoteMs - dtMs);
        if (actor.activeEmoteMs <= 0) actor.activeEmoteId = null;
      }
      if (input?.emoteId && actor.activeEmoteMs <= 0) {
        actor.activeEmoteId = input.emoteId;
        actor.activeEmoteMs = 2000;
      }
    }
    if (state.countdownMs > 0) {
      const secLeft = Math.ceil(state.countdownMs / 1000);
      state.lastEventText = `Przygotuj się! Start za ${secLeft}...`;
      return;
    }
    state.lastEventText = 'WALCZ! Powodzenia na arenie!';
    addEffect(state, 0, 0, 0.4, 0, 5.5, '#facc15', 'START!', 900, 'ring');
    return;
  }

  // Closing Ink Storm on the expansive 136x96 arena (starts after 38s)
  if (state.fighters.length >= 3 && state.elapsedMs > 38000) {
    state.stormRadius = Math.max(10.5, state.stormRadius - dtSec * 0.58);
    state.nextStormTickMs -= dtMs;
    if (state.nextStormTickMs <= 0) {
      state.nextStormTickMs = 1000;
      for (const f of state.fighters) {
        if (f.hp <= 0) continue;
        const distFromCenter = Math.hypot(f.x, f.z);
        if (distFromCenter > state.stormRadius) {
          f.hp = Math.max(0, f.hp - 8);
          f.hitFlashMs = 180;
          f.outOfCombatMs = 0;
          f.regenTickMs = 0;
          addEffect(state, f.slot, f.x, f.y + 2.1, f.z, 1.0, '#7c3aed', '-8 BURZA', 600, 'damage');
          if (f.hp <= 0) {
            eliminateFighter(state, f, null);
          }
        }
      }
    }
  }

  // Decay crate hit flash & drop-in bounce timers
  for (const c of state.crates) {
    if (c.hitFlashMs > 0) c.hitFlashMs = Math.max(0, c.hitFlashMs - dtMs);
    if (c.spawnDropMs && c.spawnDropMs > 0) {
      c.spawnDropMs = Math.max(0, c.spawnDropMs - dtMs);
      if (c.spawnDropMs <= 0) c.spawnDropMs = undefined;
    }
  }

  // Super Rush & Dynamic Mid-Match Arena Events
  if (state.superRushMs > 0) {
    state.superRushMs = Math.max(0, state.superRushMs - dtMs);
  }
  const safeRadius = Math.max(14, Math.min(ARENA_HALF_W - 6, state.stormRadius - 6));

  const spawnFreshCrate = (kind: CrateKind, nearX?: number, nearZ?: number) => {
    spawnFreshCrateOnArena(state, boxes, kind, safeRadius, nearX, nearZ);
  };

  if (state.activeEventMs > 0) {
    state.activeEventMs = Math.max(0, state.activeEventMs - dtMs);
    if (state.activeEvent === 'meteor') {
      state.eventSubTimerMs -= dtMs;
      if (state.eventSubTimerMs <= 0 && state.hazards.length < 5) {
        state.eventSubTimerMs = 1300;
        const alive = state.fighters.filter((f) => f.hp > 0);
        const burstCount = state.fighters.length >= 6 ? 2 : 1;
        for (let m = 0; m < burstCount; m++) {
          let hx = 0;
          let hz = 0;
          if (alive.length > 0 && Math.random() < 0.72) {
            const pick = alive[Math.floor(Math.random() * alive.length)];
            const a = Math.random() * Math.PI * 2;
            const d = 1.6 + Math.random() * 4.8;
            hx = Math.max(-ARENA_HALF_W + 4, Math.min(ARENA_HALF_W - 4, pick.x + Math.cos(a) * d));
            hz = Math.max(-ARENA_HALF_D + 4, Math.min(ARENA_HALF_D - 4, pick.z + Math.sin(a) * d));
          } else {
            const sp = findSafeSpot(boxes, safeRadius, 0, 0);
            hx = sp.x;
            hz = sp.z;
          }
          state.hazards.push({
            id: `hz-${state.nextEntitySeq++}`,
            x: hx,
            z: hz,
            radius: 3.4,
            delayMs: 1350,
            maxDelayMs: 1350,
            kind: 'meteor',
          });
        }
      }
    }
    if (state.activeEventMs <= 0) {
      state.activeEvent = null;
      state.activeEventLabel = '';
    }
  } else {
    state.nextArenaEventMs -= dtMs;
    if (state.nextArenaEventMs <= 0) {
      state.nextArenaEventMs = 20000 + Math.floor(Math.random() * 3500);
      const allEvents: ArenaEventKind[] = [
        'crate-drop',
        'hot-zone',
        'ink-boss',
        'meteor',
        'healing-break',
        'super-rush',
      ];
      const chosen = allEvents[state.activeEventSeq % allEvents.length];
      state.activeEventSeq += 1;
      state.activeEvent = chosen;

      if (chosen === 'meteor') {
        state.activeEventLabel = 'Deszcz Atramentu!';
        state.activeEventMs = 8500;
        state.eventSubTimerMs = 250;
        state.lastEventText = 'WYDARZENIE: Deszcz Atramentu — unikaj czerwonych pól!';
      } else if (chosen === 'crate-drop') {
        state.activeEventLabel = 'Zrzut Skrzynek!';
        state.activeEventMs = 5800;
        const count = state.mutator === 'crate-party' ? 6 : 5;
        for (let k = 0; k < count; k++) {
          const kind: CrateKind =
            k === 0 || (state.mutator === 'gold-rush' && k === 2)
              ? 'golden'
              : k === 1
                ? 'mystery'
                : k === 3
                  ? 'ink-bomb'
                  : 'normal';
          spawnFreshCrate(kind);
        }
        state.lastEventText = 'WYDARZENIE: Zrzut Skrzynek — rozbijaj je, by zdobyć Kostki Mocy!';
      } else if (chosen === 'ink-boss') {
        const sp = findSafeSpot(boxes, Math.min(18, Math.max(8, safeRadius - 6)), 0, 0);
        const aliveNow = state.fighters.filter((f) => f.hp > 0).length;
        const bossMaxHp = 260 + aliveNow * 45;
        state.inkBoss = {
          id: `boss-${state.nextEntitySeq++}`,
          x: sp.x,
          z: sp.z,
          hp: bossMaxHp,
          maxHp: bossMaxHp,
          facingAngle: 0,
          hitFlashMs: 0,
          slamCooldownMs: 2800,
          shotCooldownMs: 2000,
          remainingMs: 30000,
          maxMs: 30000,
        };
        state.activeEventLabel = 'Boss: Król Kleks!';
        state.activeEventMs = 30000;
        addEffect(state, 0, sp.x, 1.0, sp.z, 5.2, '#a855f7', 'KRÓL KLEKS!', 1200, 'boss-slam');
        state.lastEventText = 'BOSS: Pojawił się Król Kleks! Pokonaj go, by zgarnąć skrzynki i monety!';
      } else if (chosen === 'hot-zone') {
        const sp = findSafeSpot(boxes, Math.min(20, Math.max(8, safeRadius - 6)), 0, 0);
        state.hotZone = {
          id: `zone-${state.nextEntitySeq++}`,
          x: sp.x,
          z: sp.z,
          radius: 6.2,
          remainingMs: 18000,
          maxMs: 18000,
          progress: 0,
          capturingTeamId: null,
          contested: false,
        };
        state.activeEventLabel = 'Gorąca Strefa!';
        state.activeEventMs = 18000;
        addEffect(state, 0, sp.x, 0.3, sp.z, 6.4, '#facc15', 'GORĄCA STREFA!', 1000, 'ring');
        state.lastEventText = 'WYDARZENIE: Przejmij Gorącą Strefę, by zgarnąć Złotą Skrzynkę i monety!';
      } else if (chosen === 'healing-break') {
        state.activeEventLabel = 'Przerwa na Kanapkę!';
        state.activeEventMs = 5200;
        for (let k = 0; k < 3; k++) {
          const sp = findSafeSpot(boxes, Math.min(42, safeRadius), 0, 0);
          state.pickups.push({
            id: `pk-${state.nextEntitySeq++}`,
            x: sp.x,
            y: 0.55,
            z: sp.z,
            kind: 'heal',
            label: getPickupLabel('heal'),
          });
          addEffect(state, 0, sp.x, 0.3, sp.z, 2.8, '#22c55e', '', 700, 'ring');
        }
        for (const f of state.fighters) {
          if (f.hp > 0 && f.hp < f.maxHp) {
            f.hp = Math.min(f.maxHp, f.hp + 14);
            addEffect(state, f.slot, f.x, f.y + 2.3, f.z, 1.0, '#16a34a', '+14 HP', 700, 'damage');
          }
        }
        state.lastEventText = 'WYDARZENIE: Przerwa na Kanapkę (+14 HP dla wszystkich)!';
      } else {
        state.activeEventLabel = 'Gorączka Super Mocy!';
        state.activeEventMs = 10000;
        state.superRushMs = 10000;
        const kinds: MapPickupEntity['kind'][] = ['speed', 'shield', 'fury'];
        for (const kind of kinds) {
          const sp = findSafeSpot(boxes, Math.min(42, safeRadius), 0, 0);
          state.pickups.push({
            id: `pk-${state.nextEntitySeq++}`,
            x: sp.x,
            y: 0.55,
            z: sp.z,
            kind,
            label: getPickupLabel(kind),
          });
          addEffect(state, 0, sp.x, 0.3, sp.z, 3.0, '#facc15', '', 700, 'ring');
        }
        state.lastEventText = 'WYDARZENIE: Gorączka Super Mocy — super ładuje się błyskawicznie!';
      }
    }
  }

  // Update active Hot Zone capture circle
  if (state.hotZone) {
    const hz = state.hotZone;
    hz.remainingMs = Math.max(0, hz.remainingMs - dtMs);
    const teamsInside = new Set<number>();
    for (const f of state.fighters) {
      if (f.hp <= 0 || f.y >= 3.6) continue;
      if (Math.hypot(f.x - hz.x, f.z - hz.z) <= hz.radius) {
        teamsInside.add(f.teamId);
        addUltCharge(f, dtSec * 22);
        if (f.hp < f.maxHp) {
          f.hp = Math.min(f.maxHp, f.hp + dtSec * 6);
        }
      }
    }
    if (teamsInside.size === 1) {
      const [soleTeam] = Array.from(teamsInside);
      hz.contested = false;
      if (hz.capturingTeamId === soleTeam || hz.capturingTeamId === null || hz.progress <= 0) {
        hz.capturingTeamId = soleTeam;
        hz.progress = Math.min(100, hz.progress + dtSec * 20);
      } else {
        hz.progress = Math.max(0, hz.progress - dtSec * 28);
        if (hz.progress <= 0) {
          hz.capturingTeamId = soleTeam;
        }
      }
    } else if (teamsInside.size >= 2) {
      hz.contested = true;
    } else {
      hz.contested = false;
      hz.progress = Math.max(0, hz.progress - dtSec * 6);
      if (hz.progress <= 0) {
        hz.capturingTeamId = null;
      }
    }

    if (hz.progress >= 100 && hz.capturingTeamId !== null) {
      const coinReward = state.mutator === 'gold-rush' ? 24 : 12;
      const winTeam = hz.capturingTeamId;
      for (const f of state.fighters) {
        if (f.hp > 0 && f.teamId === winTeam) {
          f.bonusCoins += coinReward;
          f.shieldMs = Math.max(f.shieldMs, 2800);
          addUltCharge(f, 40);
          addEffect(
            state,
            f.slot,
            f.x,
            f.y + 2.5,
            f.z,
            1.2,
            '#facc15',
            `+${coinReward} 🪙 +TARCZA!`,
            1000,
            'damage'
          );
        }
      }
      addEffect(state, 0, hz.x, 0.9, hz.z, hz.radius, '#facc15', 'STREFA PRZEJĘTA!', 1050, 'zone-burst');
      spawnFreshCrate('golden', hz.x, hz.z);
      const leader = state.fighters.find((f) => f.teamId === winTeam);
      state.lastEventText = `${leader ? leader.nickname : 'Drużyna'} przejął Gorącą Strefę (+${coinReward} monet i Złota Skrzynka)!`;
      state.hotZone = null;
      if (state.activeEvent === 'hot-zone') {
        state.activeEvent = null;
        state.activeEventLabel = '';
        state.activeEventMs = 0;
      }
    } else if (hz.remainingMs <= 0) {
      state.hotZone = null;
    }
  }

  // Update Król Kleks mini-boss AI
  if (state.inkBoss) {
    const boss = state.inkBoss;
    boss.remainingMs = Math.max(0, boss.remainingMs - dtMs);
    boss.hitFlashMs = Math.max(0, boss.hitFlashMs - dtMs);
    boss.slamCooldownMs = Math.max(0, boss.slamCooldownMs - dtMs);
    boss.shotCooldownMs = Math.max(0, boss.shotCooldownMs - dtMs);

    let closest: FighterRuntimeState | null = null;
    let closestDist = Infinity;
    for (const f of state.fighters) {
      if (f.hp <= 0) continue;
      const d = Math.hypot(f.x - boss.x, f.z - boss.z);
      if (d < closestDist) {
        closestDist = d;
        closest = f;
      }
    }
    if (closest) {
      const dx = closest.x - boss.x;
      const dz = closest.z - boss.z;
      boss.facingAngle = Math.atan2(dz, dx);
      if (closestDist > 3.8) {
        const steered = steerAroundWalls(boss.x, boss.z, dx, dz, boxes);
        const speed = 2.4;
        boss.x = Math.max(-ARENA_HALF_W + 4, Math.min(ARENA_HALF_W - 4, boss.x + steered.mx * speed * dtSec));
        boss.z = Math.max(-ARENA_HALF_D + 4, Math.min(ARENA_HALF_D - 4, boss.z + steered.mz * speed * dtSec));
      }
      if (boss.slamCooldownMs <= 0 && closestDist < 19 && state.hazards.length < 6) {
        boss.slamCooldownMs = 3700;
        state.hazards.push({
          id: `hz-${state.nextEntitySeq++}`,
          x: closest.x,
          z: closest.z,
          radius: 4.8,
          delayMs: 2000,
          maxDelayMs: 2000,
          kind: 'boss-slam',
        });
      }
      if (boss.shotCooldownMs <= 0 && closestDist < 26) {
        boss.shotCooldownMs = 2750;
        const baseA = boss.facingAngle + Math.sin(state.elapsedMs * 0.002) * 0.4;
        for (let k = 0; k < 4; k++) {
          const a = baseA + (k / 4) * Math.PI * 2;
          addProjectile(
            state,
            0,
            0,
            boss.x + Math.cos(a) * 1.4,
            1.15,
            boss.z + Math.sin(a) * 1.4,
            Math.cos(a) * 8.6,
            0,
            Math.sin(a) * 8.6,
            0.58,
            16,
            '#a855f7',
            'boss-orb',
            2400,
            800
          );
        }
      }
    }
    if (boss.remainingMs <= 0) {
      addEffect(state, 0, boss.x, 1.0, boss.z, 4.0, '#7c3aed', 'KRÓL ZNIKNĄŁ', 900, 'ring');
      state.inkBoss = null;
      if (state.activeEvent === 'ink-boss') {
        state.activeEvent = null;
        state.activeEventLabel = '';
        state.activeEventMs = 0;
      }
    }
  }

  // Gently replenish crates when the arena runs low so Power Cubes stay earnable
  state.nextCrateReplenishMs -= dtMs;
  if (state.nextCrateReplenishMs <= 0) {
    const lowThreshold = state.mutator === 'crate-party' ? 9 : 4;
    state.nextCrateReplenishMs = state.mutator === 'crate-party' ? 10500 : 14500;
    if (state.crates.length < lowThreshold && state.stormRadius > 20) {
      const toAdd = state.mutator === 'crate-party' ? 3 : 2;
      for (let i = 0; i < toAdd; i++) {
        const roll = Math.random();
        const kind: CrateKind =
          state.mutator === 'gold-rush' || roll < 0.16
            ? 'golden'
            : roll < 0.34
              ? 'mystery'
              : roll < 0.5
                ? 'ink-bomb'
                : 'normal';
        spawnFreshCrate(kind);
      }
    }
  }

  // Update active meteor & boss-slam hazards
  for (let hIdx = state.hazards.length - 1; hIdx >= 0; hIdx--) {
    const hz = state.hazards[hIdx];
    hz.delayMs -= dtMs;
    if (hz.delayMs <= 0) {
      state.hazards.splice(hIdx, 1);
      const isBossSlam = hz.kind === 'boss-slam';
      addEffect(
        state,
        0,
        hz.x,
        0.85,
        hz.z,
        hz.radius * 1.15,
        isBossSlam ? '#a21caf' : '#7c3aed',
        isBossSlam ? 'TUPOT!' : 'BUM!',
        720,
        isBossSlam ? 'boss-slam' : 'meteor-boom'
      );
      addEffect(state, 0, hz.x, 0.2, hz.z, hz.radius * 1.25, isBossSlam ? '#d946ef' : '#ef4444', '', 560, 'ring');
      for (const f of state.fighters) {
        if (f.hp <= 0) continue;
        const dx = f.x - hz.x;
        const dz = f.z - hz.z;
        const d = Math.hypot(dx, dz);
        if (d <= hz.radius + 0.55 && f.y < 3.4) {
          const dmg = f.shieldMs > 0 ? 10 : 24;
          f.hp = Math.max(0, f.hp - dmg);
          f.hitFlashMs = 240;
          f.outOfCombatMs = 0;
          f.regenTickMs = 0;
          if (isBossSlam) f.slowMs = Math.max(f.slowMs, 1100);
          const len = d || 1;
          f.vx += (dx / len) * 7.8;
          f.vz += (dz / len) * 7.8;
          f.vy = Math.max(f.vy, 5.2);
          f.isGrounded = false;
          addEffect(
            state,
            f.slot,
            f.x,
            f.y + 2.3,
            f.z,
            1.1,
            isBossSlam ? '#c026d3' : '#dc2626',
            `-${dmg} ${isBossSlam ? 'KLEKS!' : 'METEOR'}`,
            680,
            'damage'
          );
          if (f.hp <= 0) {
            eliminateFighter(
              state,
              f,
              null,
              isBossSlam ? 'został zmiażdżony przez Króla Kleksa' : 'został trafiony meteorem atramentu'
            );
          }
        }
      }
      damageCratesInRadius(state, null, hz.x, hz.z, hz.radius + 0.4, 48);
    }
  }

  // Ambient support pickups (Power Cubes ONLY come from breaking crates!)
  const maxPickups = state.fighters.length >= 5 ? 16 : 10;
  state.nextPickupSpawnMs -= dtMs;
  if (state.nextPickupSpawnMs <= 0 && state.pickups.length < maxPickups) {
    state.nextPickupSpawnMs = state.fighters.length >= 4 ? 4400 : 5800;
    const roll = Math.random();
    const kind: MapPickupEntity['kind'] =
      roll < 0.38 ? 'heal' : roll < 0.62 ? 'fury' : roll < 0.82 ? 'speed' : 'shield';
    const sp = findSafeSpot(boxes, safeRadius, 0, 0);
    state.pickups.push({
      id: `pk-${state.nextEntitySeq++}`,
      x: sp.x,
      y: 0.55,
      z: sp.z,
      kind,
      label: getPickupLabel(kind),
    });
  }

  const effectiveGravity = state.mutator === 'low-gravity' ? GRAVITY * 0.56 : GRAVITY;
  const jumpMutMult = state.mutator === 'low-gravity' ? 1.18 : 1;
  const turboSpeedMult = state.mutator === 'turbo' ? 1.18 : 1;
  const turboReloadMult = state.mutator === 'turbo' ? 1.28 : 1;

  for (let i = 0; i < state.fighters.length; i++) {
    const actor = state.fighters[i];

    // Advance death animation timer
    if (actor.hp <= 0) {
      if (actor.dyingMs > 0) {
        actor.dyingMs = Math.max(0, actor.dyingMs - dtMs);
        actor.vy -= effectiveGravity * dtSec;
        actor.y = Math.max(0, actor.y + actor.vy * dtSec);
      }
      continue;
    }

    const input = inputs[i] || {
      moveX: 0,
      moveZ: 0,
      jump: false,
      dash: false,
      basic: false,
      special: false,
      ultimate: false,
    };
    const def = getFighterById(actor.fighterId);
    const weapon = getWeaponById(actor.weaponId);

    actor.basicCooldownMs = Math.max(0, actor.basicCooldownMs - dtMs);
    actor.specialCooldownMs = Math.max(0, actor.specialCooldownMs - dtMs);
    actor.dashCooldownMs = Math.max(0, actor.dashCooldownMs - dtMs);
    actor.shieldMs = Math.max(0, actor.shieldMs - dtMs);
    actor.counterMs = Math.max(0, actor.counterMs - dtMs);
    actor.stunMs = Math.max(0, actor.stunMs - dtMs);
    actor.slowMs = Math.max(0, actor.slowMs - dtMs);
    actor.speedBoostMs = Math.max(0, actor.speedBoostMs - dtMs);
    actor.speedPadCooldownMs = Math.max(0, actor.speedPadCooldownMs - dtMs);
    actor.portalCooldownMs = Math.max(0, actor.portalCooldownMs - dtMs);
    actor.spinMs = Math.max(0, actor.spinMs - dtMs);
    actor.attackAnimMs = Math.max(0, actor.attackAnimMs - dtMs);
    actor.dashAnimMs = Math.max(0, actor.dashAnimMs - dtMs);
    actor.landAnimMs = Math.max(0, actor.landAnimMs - dtMs);
    actor.hitFlashMs = Math.max(0, actor.hitFlashMs - dtMs);
    if (actor.activeEmoteMs > 0) {
      actor.activeEmoteMs = Math.max(0, actor.activeEmoteMs - dtMs);
      if (actor.activeEmoteMs <= 0) actor.activeEmoteId = null;
    }
    actor.comboResetMs = Math.max(0, actor.comboResetMs - dtMs);
    if (actor.comboResetMs <= 0) actor.comboCount = 0;
    actor.multiKillResetMs = Math.max(0, actor.multiKillResetMs - dtMs);
    if (actor.multiKillResetMs <= 0) actor.multiKillCount = 0;
    actor.hyperMs = Math.max(0, (actor.hyperMs || 0) - dtMs);

    // Handle Ściągi Mocy perk selection (player input or bot auto-pick)
    if (actor.pendingPerks && actor.pendingPerks.length > 0) {
      if (actor.isBot) {
        actor.botPerkTimerMs = Math.max(0, (actor.botPerkTimerMs ?? 700) - dtMs);
        if (actor.botPerkTimerMs <= 0) {
          applyPerkChoice(state, actor, Math.floor(Math.random() * actor.pendingPerks.length));
        }
      } else if (typeof input.pickPerkIndex === 'number' && input.pickPerkIndex >= 0) {
        applyPerkChoice(state, actor, input.pickPerkIndex);
      }
    }

    if (input.emoteId && actor.activeEmoteMs <= 0) {
      actor.activeEmoteId = input.emoteId;
      actor.activeEmoteMs = 2200;
      addEffect(state, actor.slot, actor.x, actor.y + 0.65, actor.z, 1.5, '#facc15', '', 340, 'ring');
    }

    // 3 seconds out-of-combat automatic self-healing!
    actor.outOfCombatMs += dtMs;
    if (actor.outOfCombatMs > 5500 && actor.hyperMs <= 0 && (actor.furyCharge || 0) > 0) {
      actor.furyCharge = Math.max(0, actor.furyCharge - dtSec * 3.5);
    }
    if (actor.outOfCombatMs >= 3000 && actor.hp < actor.maxHp) {
      actor.regenTickMs += dtMs;
      if (actor.regenTickMs >= 850) {
        actor.regenTickMs -= 850;
        const healAmt = Math.max(8, Math.round(actor.maxHp * 0.11));
        actor.hp = Math.min(actor.maxHp, actor.hp + healAmt);
        addEffect(state, actor.slot, actor.x, actor.y + 2.25, actor.z, 1.0, '#16a34a', `+${healAmt} HP`, 650, 'damage');
        addEffect(state, actor.slot, actor.x, actor.y + 0.5, actor.z, 1.5, '#22c55e', '', 420, 'ring');
      }
    } else if (actor.hp >= actor.maxHp) {
      actor.regenTickMs = 0;
    }

    const diffSpec = getBotDifficultySpec(state.botDifficulty);
    const perkReloadMult = hasPerk(actor, 'turbo-reload') ? 1.32 : 1;
    const hyperReloadMult = actor.hyperMs > 0 ? 1.3 : 1;
    const reloadMult =
      (1 + weapon.reloadBonusPct / 100) *
      (actor.isBot ? diffSpec.reloadScale : 1) *
      turboReloadMult *
      perkReloadMult *
      hyperReloadMult;
    actor.ammo = Math.min(actor.maxAmmo, actor.ammo + dtSec * 0.9 * reloadMult);
    const rushBonus = state.superRushMs > 0 ? 14 : 0;
    addUltCharge(actor, dtSec * (4.0 * reloadMult + rushBonus));

    const jumpJustPressed = input.jump && !actor.prevJumpPressed;
    actor.prevJumpPressed = input.jump;

    if (actor.stunMs <= 0) {
      const botSpeedScale = actor.isBot ? diffSpec.speedScale : 1;
      const bushPerkMult = actor.inBush && hasPerk(actor, 'magnet-armor') ? 1.2 : 1;
      const moveSpeed =
        def.speed *
        BASE_MOVE_SPEED *
        botSpeedScale *
        turboSpeedMult *
        bushPerkMult *
        (actor.hyperMs > 0 ? 1.2 : 1) *
        (actor.slowMs > 0 ? 0.56 : 1) *
        (actor.speedBoostMs > 0 ? 1.42 : 1) *
        (actor.spinMs > 0 ? 1.2 : 1);

      let mx = input.moveX;
      let mz = input.moveZ;
      const mLen = Math.hypot(mx, mz);
      if (mLen > 1) {
        mx /= mLen;
        mz /= mLen;
      }

      const keepLongDashMomentum = actor.dashAnimMs > 180;
      if (keepLongDashMomentum) {
        actor.vx *= 0.935;
        actor.vz *= 0.935;
        if (Math.hypot(actor.vx, actor.vz) > 0.6) {
          actor.facingAngle = Math.atan2(actor.vz, actor.vx);
          actor.facing = actor.vx >= 0 ? 1 : -1;
        }
      } else if (mLen > 0.05) {
        actor.vx = actor.vx * 0.55 + mx * moveSpeed * 0.45;
        actor.vz = actor.vz * 0.55 + mz * moveSpeed * 0.45;
        actor.facingAngle = Math.atan2(mz, mx);
        actor.facing = mx >= 0 ? 1 : -1;
      } else {
        actor.vx *= 0.78;
        actor.vz *= 0.78;
      }

      if (input.dash && actor.dashCooldownMs <= 0) {
        const dashCdMult = def.dashCooldownMult ?? 1;
        const dashSpdMult = def.dashSpeedMult ?? 1;
        const isKregielonDash = actor.fighterId === 'kregielon';
        actor.dashCooldownMs = Math.round(1650 * dashCdMult * (hasPerk(actor, 'turbo-reload') ? 0.72 : 1));
        actor.dashAnimMs = isKregielonDash ? 280 : 240;
        const dAngle = mLen > 0.1 ? Math.atan2(mz, mx) : actor.facingAngle;
        const dashSpeed = 16.5 * dashSpdMult;
        actor.vx = Math.cos(dAngle) * dashSpeed;
        actor.vz = Math.sin(dAngle) * dashSpeed;
        addEffect(
          state,
          actor.slot,
          actor.x,
          actor.y + 0.3,
          actor.z,
          isKregielonDash ? 1.85 : 1.4,
          isKregielonDash ? '#f97316' : '#64748b',
          '',
          isKregielonDash ? 320 : 260,
          'dust'
        );
        addEffect(
          state,
          actor.slot,
          actor.x - Math.cos(dAngle) * 0.75,
          actor.y + 0.35,
          actor.z - Math.sin(dAngle) * 0.75,
          isKregielonDash ? 1.55 : 1.1,
          isKregielonDash ? '#fb923c' : '#94a3b8',
          '',
          isKregielonDash ? 300 : 240,
          isKregielonDash ? 'ring' : 'burst'
        );
      }

      if (jumpJustPressed && actor.jumpsRemaining > 0) {
        const maxJumps = getFighterMaxJumps(def);
        const isAirJump = !actor.isGrounded;
        const jumpNumber = isAirJump ? Math.max(2, maxJumps - actor.jumpsRemaining + 1) : 1;
        const jf = def.jumpForce * BASE_JUMP_VEL * jumpMutMult;
        actor.vy = jumpNumber >= 3 ? jf * 0.9 : jumpNumber === 2 ? jf * 0.92 : jf;
        actor.isGrounded = false;
        actor.jumpsRemaining -= 1;
        addEffect(
          state,
          actor.slot,
          actor.x,
          actor.y + 0.15,
          actor.z,
          jumpNumber >= 3 ? 1.9 : jumpNumber === 2 ? 1.5 : 1.0,
          jumpNumber >= 3 ? '#f97316' : jumpNumber === 2 ? '#3b82f6' : '#94a3b8',
          jumpNumber >= 3 ? '3x SKOK' : jumpNumber === 2 ? '2x SKOK' : '',
          jumpNumber >= 3 ? 340 : 280,
          isAirJump ? 'ring' : 'dust'
        );
        if (jumpNumber >= 3) {
          addEffect(state, actor.slot, actor.x, actor.y + 0.28, actor.z, 1.3, '#facc15', '', 260, 'burst');
        }
      }

      if (input.ultimate && actor.ultCharge >= 100) {
        triggerPower(state, actor, input, def.powers.ultimate);
      } else if (input.special && actor.specialCooldownMs <= 0) {
        triggerPower(state, actor, input, def.powers.special);
      } else if (input.basic && actor.basicCooldownMs <= 0 && actor.ammo >= 1) {
        triggerPower(state, actor, input, def.powers.basic);
      }
    } else {
      actor.vx *= 0.84;
      actor.vz *= 0.84;
    }

    const prevX = actor.x;
    const prevY = actor.y;
    const prevZ = actor.z;
    const wasGrounded = actor.isGrounded;
    actor.vy -= effectiveGravity * dtSec;
    actor.x += actor.vx * dtSec;
    actor.z += actor.vz * dtSec;
    actor.y += actor.vy * dtSec;

    let landed = false;
    let bounced = false;
    let touchedPortal: Arena3DBox | null = null;
    const radius = 0.62;

    for (const box of boxes) {
      if (box.kind === 'bush') continue;
      if (box.kind === 'portal') {
        if (actor.y <= 0.95 && Math.hypot(actor.x - box.x, actor.z - box.z) <= box.w * 0.58) {
          touchedPortal = box;
        }
        continue;
      }
      const halfW = box.w / 2 + radius;
      const halfD = box.d / 2 + radius;

      if (Math.abs(actor.x - box.x) < halfW && Math.abs(actor.z - box.z) < halfD) {
        if (box.kind === 'speed') {
          if (actor.y <= 0.85) {
            if (actor.speedPadCooldownMs <= 0) {
              actor.speedBoostMs = Math.max(actor.speedBoostMs, 2400);
              actor.speedPadCooldownMs = 950;
              if (box.dirX || box.dirZ) {
                actor.vx += (box.dirX || 0) * 7.5;
                actor.vz += (box.dirZ || 0) * 7.5;
              }
              addEffect(state, actor.slot, actor.x, 0.22, actor.z, 1.9, '#06b6d4', 'TURBO!', 380, 'ring');
            } else {
              actor.speedBoostMs = Math.max(actor.speedBoostMs, 1700);
            }
          }
          continue;
        }
        if (box.kind === 'bounce' && actor.y <= box.h + 0.45 && actor.vy <= 3.5) {
          actor.y = box.h + 0.08;
          actor.vy =
            def.jumpForce * BASE_JUMP_VEL * 1.28 * (state.mutator === 'low-gravity' ? 1.08 : 1);
          actor.isGrounded = false;
          actor.jumpsRemaining = Math.max(0, getFighterMaxJumps(def) - 1);
          bounced = true;
          landed = true;
          addEffect(state, actor.slot, actor.x, box.h + 0.25, actor.z, 1.85, '#f59e0b', 'HOP!', 340, 'ring');
        } else if (prevY >= box.h - 0.25 && actor.y <= box.h && actor.vy <= 0) {
          actor.y = box.h;
          actor.vy = 0;
          actor.isGrounded = true;
          actor.jumpsRemaining = getFighterMaxJumps(def);
          landed = true;
        } else if (box.kind === 'wall' && actor.y < box.h - 0.15) {
          const overlapX = halfW - Math.abs(actor.x - box.x);
          const overlapZ = halfD - Math.abs(actor.z - box.z);
          if (overlapX < overlapZ) {
            actor.x = prevX >= box.x ? box.x + halfW : box.x - halfW;
            actor.vx = 0;
          } else {
            actor.z = prevZ >= box.z ? box.z + halfD : box.z - halfD;
            actor.vz = 0;
          }
        }
      }
    }

    if (touchedPortal && actor.portalCooldownMs <= 0) {
      if (actor.portalId !== touchedPortal.id) {
        actor.portalId = touchedPortal.id;
        actor.portalChargeMs = 0;
      }
      actor.portalChargeMs += dtMs;
      if (actor.portalChargeMs >= 750) {
        const dest = boxes.find(
          (b) => b.kind === 'portal' && b.pairId === touchedPortal!.pairId && b.id !== touchedPortal!.id
        );
        if (dest) {
          const pCol = touchedPortal.portalColor || '#06b6d4';
          addEffect(state, actor.slot, actor.x, 0.85, actor.z, 2.8, pCol, '', 520, 'portal-warp');
          actor.x = dest.x;
          actor.z = dest.z;
          actor.y = Math.max(actor.y, 0.28);
          actor.portalChargeMs = 0;
          actor.portalId = null;
          actor.portalCooldownMs = 5500;
          addEffect(state, actor.slot, dest.x, 0.85, dest.z, 3.0, pCol, 'PORTAL!', 620, 'portal-warp');
        }
      }
    } else {
      actor.portalChargeMs = Math.max(0, actor.portalChargeMs - dtMs * 2.2);
      if (actor.portalChargeMs <= 0) actor.portalId = null;
    }

    if (!landed && actor.y <= 0) {
      actor.y = 0;
      actor.vy = 0;
      actor.isGrounded = true;
      actor.jumpsRemaining = getFighterMaxJumps(def);
      landed = true;
    }

    if (!wasGrounded && landed && !bounced) {
      actor.landAnimMs = 220;
      addEffect(state, actor.slot, actor.x, actor.y + 0.12, actor.z, 0.95, '#94a3b8', '', 220, 'dust');
    }

    if (!landed && actor.vy !== 0) {
      actor.isGrounded = false;
    }

    actor.x = Math.max(-ARENA_HALF_W + 0.8, Math.min(ARENA_HALF_W - 0.8, actor.x));
    actor.z = Math.max(-ARENA_HALF_D + 0.8, Math.min(ARENA_HALF_D - 0.8, actor.z));

    actor.inBush = boxes.some(
      (b) =>
        b.kind === 'bush' &&
        Math.abs(actor.x - b.x) <= b.w / 2 &&
        Math.abs(actor.z - b.z) <= b.d / 2 &&
        actor.y < 1.6
    );

    for (let pkIdx = state.pickups.length - 1; pkIdx >= 0; pkIdx--) {
      const pk = state.pickups[pkIdx];
      const pDist = Math.hypot(actor.x - pk.x, actor.z - pk.z);
      // Gentle magnet pull for nearby Power Cubes & pickups (boosted by magnet-armor perk)
      const magMult = hasPerk(actor, 'magnet-armor') ? 1.85 : 1;
      const pullMult = hasPerk(actor, 'magnet-armor') ? 1.45 : 1;
      if (pDist > 0.25 && pDist < (pk.kind === 'cube' ? 3.2 : 2.3) * magMult && Math.abs(actor.y - pk.y) <= 2.1) {
        const pull = dtSec * (pk.kind === 'cube' ? 6.4 : 4.2) * pullMult;
        pk.x += ((actor.x - pk.x) / pDist) * pull;
        pk.z += ((actor.z - pk.z) / pDist) * pull;
      }
      if (pDist <= 1.6 && Math.abs(actor.y - pk.y) <= 1.9) {
        if (pk.kind === 'heal') {
          actor.hp = Math.min(actor.maxHp, actor.hp + 26);
          addEffect(state, actor.slot, actor.x, actor.y + 2.2, actor.z, 1.0, '#16a34a', '+26 HP!', 700, 'damage');
        } else if (pk.kind === 'cube') {
          actor.powerCubes += 1;
          actor.maxHp += 14;
          actor.hp = Math.min(actor.maxHp, actor.hp + 14);
          addEffect(state, actor.slot, actor.x, actor.y + 2.3, actor.z, 1.15, '#10b981', '⚡ KOSTKA MOCY!', 820, 'damage');
          addEffect(state, actor.slot, actor.x, 0.25, actor.z, 2.2, '#10b981', '', 420, 'ring');
          offerPerkDraftIfReady(actor);
        } else if (pk.kind === 'speed') {
          actor.speedBoostMs = Math.max(actor.speedBoostMs, 3200);
          addEffect(state, actor.slot, actor.x, actor.y + 2.2, actor.z, 1.0, '#06b6d4', 'TURBO!', 720, 'damage');
          addEffect(state, actor.slot, actor.x, 0.25, actor.z, 2.0, '#06b6d4', '', 380, 'ring');
        } else if (pk.kind === 'shield') {
          actor.shieldMs = Math.max(actor.shieldMs, 3800);
          addEffect(state, actor.slot, actor.x, actor.y + 2.2, actor.z, 1.0, '#38bdf8', 'TARCZA!', 740, 'damage');
        } else {
          addUltCharge(actor, 35);
          addFuryCharge(state, actor, 25);
          addEffect(state, actor.slot, actor.x, actor.y + 2.2, actor.z, 1.0, '#2563eb', '+35% MOCY!', 700, 'damage');
        }
        state.lastEventText = `${actor.nickname} zebrał: ${pk.label}`;
        state.pickups.splice(pkIdx, 1);
      }
    }
  }

  // Update 3D Projectiles
  const remainingProjectiles: ProjectileEntity[] = [];
  for (const proj of state.projectiles) {
    const prevLifeMs = proj.lifeMs;
    proj.lifeMs -= dtMs;
    proj.x += proj.vx * dtSec;
    proj.y += proj.vy * dtSec;
    proj.z += proj.vz * dtSec;

    if (
      proj.kind === 'beam' &&
      proj.isTwinBeam &&
      proj.lifeMs > 40 &&
      Math.floor(prevLifeMs / 95) !== Math.floor(proj.lifeMs / 95)
    ) {
      const alt = Math.floor(proj.lifeMs / 95) % 2 === 0;
      addEffect(state, proj.ownerSlot, proj.x, proj.y * 0.35 + 0.18, proj.z, 2.15, alt ? '#9333ea' : '#06b6d4', '', 290, 'ring');
    }

    // Arena boundary bounce for ricochet projectiles
    if ((proj.bouncesLeft || 0) > 0 && Math.abs(proj.x) > ARENA_HALF_W - 0.5) {
      proj.x = Math.sign(proj.x) * (ARENA_HALF_W - 0.55);
      const boost = state.mutator === 'ricochet' ? 1.1 : 1.0;
      proj.vx = -proj.vx * boost;
      proj.vz *= boost;
      proj.bouncesLeft = (proj.bouncesLeft || 1) - 1;
      proj.damage = Math.round(proj.damage * 1.15);
      proj.lifeMs += 260;
      addEffect(state, proj.ownerSlot, proj.x, proj.y, proj.z, 1.25, '#2dd4bf', '', 240, 'ricochet');
    } else if ((proj.bouncesLeft || 0) > 0 && Math.abs(proj.z) > ARENA_HALF_D - 0.5) {
      proj.z = Math.sign(proj.z) * (ARENA_HALF_D - 0.55);
      const boost = state.mutator === 'ricochet' ? 1.1 : 1.0;
      proj.vz = -proj.vz * boost;
      proj.vx *= boost;
      proj.bouncesLeft = (proj.bouncesLeft || 1) - 1;
      proj.damage = Math.round(proj.damage * 1.15);
      proj.lifeMs += 260;
      addEffect(state, proj.ownerSlot, proj.x, proj.y, proj.z, 1.25, '#2dd4bf', '', 240, 'ricochet');
    }

    if (
      proj.lifeMs <= 0 ||
      Math.abs(proj.x) > ARENA_HALF_W + 1.5 ||
      Math.abs(proj.z) > ARENA_HALF_D + 1.5 ||
      proj.y < -0.2
    ) {
      if ((proj.kind === 'apple' || proj.kind === 'carrot') && proj.y <= 0.1) {
        addEffect(state, proj.ownerSlot, proj.x, 0.2, proj.z, 1.6, proj.color, '', 260, 'burst');
      }
      continue;
    }

    if (proj.kind !== 'beam') {
      const hitWallBox = boxes.find(
        (b) =>
          b.kind === 'wall' &&
          Math.abs(proj.x - b.x) <= b.w / 2 + proj.radius * 0.4 &&
          Math.abs(proj.z - b.z) <= b.d / 2 + proj.radius * 0.4 &&
          proj.y <= b.h + 0.3
      );
      if (hitWallBox) {
        if ((proj.bouncesLeft || 0) > 0) {
          const halfW = hitWallBox.w / 2 + proj.radius * 0.42;
          const halfD = hitWallBox.d / 2 + proj.radius * 0.42;
          const overlapX = halfW - Math.abs(proj.x - hitWallBox.x);
          const overlapZ = halfD - Math.abs(proj.z - hitWallBox.z);
          const boost = state.mutator === 'ricochet' ? 1.1 : 1.0;
          if (overlapX < overlapZ) {
            proj.x = proj.x >= hitWallBox.x ? hitWallBox.x + halfW + 0.08 : hitWallBox.x - halfW - 0.08;
            proj.vx = -proj.vx * boost;
            proj.vz *= boost;
          } else {
            proj.z = proj.z >= hitWallBox.z ? hitWallBox.z + halfD + 0.08 : hitWallBox.z - halfD - 0.08;
            proj.vz = -proj.vz * boost;
            proj.vx *= boost;
          }
          proj.bouncesLeft = (proj.bouncesLeft || 1) - 1;
          proj.damage = Math.round(proj.damage * 1.15);
          proj.lifeMs += 260;
          addEffect(state, proj.ownerSlot, proj.x, proj.y, proj.z, 1.3, '#2dd4bf', '', 240, 'ricochet');
        } else {
          const att = proj.ownerSlot > 0 ? state.fighters.find((f) => f.slot === proj.ownerSlot) : undefined;
          if (proj.isBoom && att && att.hp > 0) {
            triggerBoomThirdBlast(state, att, proj.x, proj.z);
          } else {
            addEffect(state, proj.ownerSlot, proj.x, proj.y, proj.z, 0.9, '#94a3b8', '', 180, 'dust');
          }
          continue;
        }
      }
    }

    const attacker = proj.ownerSlot > 0 ? state.fighters.find((f) => f.slot === proj.ownerSlot) : undefined;
    let consumed = false;

    if (proj.ownerSlot === 0 && proj.kind === 'boss-orb') {
      for (const target of state.fighters) {
        if (target.hp <= 0) continue;
        const hitDist = Math.hypot(proj.x - target.x, proj.z - target.z);
        const hitDy = Math.abs(proj.y - (target.y + 0.9));
        if (hitDist <= proj.radius + 0.68 && hitDy <= proj.radius + 1.2) {
          const bDmg = target.shieldMs > 0 ? 7 : proj.damage;
          target.hp = Math.max(0, target.hp - bDmg);
          target.hitFlashMs = 220;
          target.slowMs = Math.max(target.slowMs, proj.slowMs || 800);
          target.outOfCombatMs = 0;
          target.regenTickMs = 0;
          const speedLen = Math.hypot(proj.vx, proj.vz) || 1;
          target.vx += (proj.vx / speedLen) * 5.2;
          target.vz += (proj.vz / speedLen) * 5.2;
          addEffect(state, target.slot, target.x, target.y + 2.2, target.z, 1.0, '#c026d3', `-${bDmg} KLEKS`, 620, 'damage');
          addEffect(state, 0, proj.x, proj.y, proj.z, 1.4, '#a855f7', '', 260, 'burst');
          if (target.hp <= 0) {
            eliminateFighter(state, target, null, 'został pokonany przez Króla Kleksa');
          }
          consumed = true;
          break;
        }
      }
    } else if (attacker && attacker.hp > 0) {
      for (const target of state.fighters) {
        if (target.teamId === proj.teamId || target.hp <= 0) continue;
        const hitDist = Math.hypot(proj.x - target.x, proj.z - target.z);
        const hitDy = Math.abs(proj.y - (target.y + 0.9));

        if (hitDist <= proj.radius + 0.72 && hitDy <= proj.radius + 1.2) {
          const speedLen = Math.hypot(proj.vx, proj.vz) || 1;
          const kx = proj.kind === 'apple' ? 0 : (proj.vx / speedLen) * 4.8;
          const kz = proj.kind === 'apple' ? 0 : (proj.vz / speedLen) * 4.8;
          applyDamage(
            state,
            attacker,
            target,
            proj.damage,
            kx,
            kz,
            'Trafienie pociskiem',
            proj.slowMs || 0
          );
          if (proj.isBoom) {
            triggerBoomThirdBlast(state, attacker, proj.x, proj.z);
          } else {
            addEffect(state, attacker.slot, proj.x, proj.y, proj.z, 1.45, proj.color, '', 240, 'burst');
          }
          if (!proj.piercing) {
            consumed = true;
            break;
          }
        }
      }

      if (!consumed && state.inkBoss && proj.y <= 3.6) {
        const bDist = Math.hypot(proj.x - state.inkBoss.x, proj.z - state.inkBoss.z);
        if (bDist <= proj.radius + 1.45) {
          damageInkBoss(state, attacker, proj.damage);
          if (proj.isBoom) {
            triggerBoomThirdBlast(state, attacker, proj.x, proj.z);
          } else {
            addEffect(state, attacker.slot, proj.x, proj.y, proj.z, 1.45, proj.color, '', 220, 'burst');
          }
          if (!proj.piercing) {
            consumed = true;
          }
        }
      }
    }

    if (!consumed && proj.y <= 2.4 && proj.ownerSlot !== 0) {
      for (let cIdx = state.crates.length - 1; cIdx >= 0; cIdx--) {
        const c = state.crates[cIdx];
        if (Math.hypot(proj.x - c.x, proj.z - c.z) <= proj.radius + 0.95) {
          damageCrate(state, cIdx, attacker && attacker.hp > 0 ? attacker : null, proj.damage);
          if (proj.isBoom && attacker && attacker.hp > 0) {
            triggerBoomThirdBlast(state, attacker, proj.x, proj.z);
          }
          if (!proj.piercing) {
            consumed = true;
            break;
          }
        }
      }
    }

    if (!consumed) {
      remainingProjectiles.push(proj);
    }
  }
  state.projectiles = remainingProjectiles;

  state.effects = state.effects
    .map((fx) => ({ ...fx, lifeMs: fx.lifeMs - dtMs }))
    .filter((fx) => fx.lifeMs > 0);

  if (state.killFeed.length > 0) {
    state.killFeed = state.killFeed.filter((entry) => state.elapsedMs - entry.timeMs <= 8200);
  }

  refreshBountyLeader(state);

  // Check alive fighters & teams (Wait briefly if someone is still in dyingMs animation)
  const aliveFighters = state.fighters.filter((f) => f.hp > 0);
  state.aliveCount = aliveFighters.length;
  const aliveTeams = new Set(aliveFighters.map((f) => f.teamId));

  if (aliveTeams.size <= 1 && state.fighters.length > 0) {
    // Accelerate final KO death animation slightly so victory triggers snappily with no empty-arena hang
    for (const f of state.fighters) {
      if (f.hp > 0) {
        if (f.dyingMs > 0) f.dyingMs = 0;
      } else if (f.dyingMs > 0) {
        f.dyingMs = Math.max(0, Math.min(520, f.dyingMs) - dtMs * 0.6);
      }
    }
    const anyDying = state.fighters.some((f) => f.hp <= 0 && f.dyingMs > 0);
    if (!anyDying) {
      state.status = 'finished';
      const winner = aliveFighters[0] || state.fighters[0];
      winner.placement = 1;
      for (const f of state.fighters) {
        if (f.teamId === winner.teamId && f.placement === null) {
          f.placement = 1;
        }
      }
      state.winnerSlot = winner.slot;
      state.winnerTeamId = winner.teamId;
      state.lastEventText =
        state.teamMode === 'solo'
          ? `${winner.nickname} wygrywa bitwę!`
          : `Drużyna #${winner.teamId} (${winner.nickname}) wygrywa bitwę!`;
    }
  }
}

function isBlockedByWall(x: number, z: number, boxes: Arena3DBox[]): boolean {
  if (Math.abs(x) > ARENA_HALF_W - 1.4 || Math.abs(z) > ARENA_HALF_D - 1.4) {
    return true;
  }
  return boxes.some(
    (b) =>
      b.kind === 'wall' &&
      Math.abs(x - b.x) < b.w / 2 + 1.0 &&
      Math.abs(z - b.z) < b.d / 2 + 1.0
  );
}

function steerAroundWalls(
  x: number,
  z: number,
  mx: number,
  mz: number,
  boxes: Arena3DBox[]
): { mx: number; mz: number } {
  const mLen = Math.hypot(mx, mz);
  if (mLen < 0.05) return { mx: 0, mz: 0 };
  const nx = mx / mLen;
  const nz = mz / mLen;
  const lookAhead = 2.5;
  if (!isBlockedByWall(x + nx * lookAhead, z + nz * lookAhead, boxes)) {
    return { mx: nx, mz: nz };
  }
  const baseAngle = Math.atan2(nz, nx);
  const candidates = [0.65, -0.65, 1.25, -1.25, 1.9, -1.9, Math.PI];
  for (const offset of candidates) {
    const a = baseAngle + offset;
    const cx = Math.cos(a);
    const cz = Math.sin(a);
    if (!isBlockedByWall(x + cx * lookAhead, z + cz * lookAhead, boxes)) {
      return { mx: cx, mz: cz };
    }
  }
  return { mx: nx, mz: nz };
}

export function computeBotInput(
  bot: FighterRuntimeState,
  state: MatchState
): PlayerInputState {
  const input: PlayerInputState = {
    moveX: 0,
    moveZ: 0,
    jump: false,
    dash: false,
    basic: false,
    special: false,
    ultimate: false,
  };

  if (bot.hp <= 0) return input;

  const def = getFighterById(bot.fighterId);
  const diff = getBotDifficultySpec(state.botDifficulty);
  const boxes = getArena3DGeometry(state.mapId);

  let target: FighterRuntimeState | null = null;
  let bestScoreDist = Infinity;
  let bestDist = Infinity;
  for (const f of state.fighters) {
    if (f.teamId === bot.teamId || f.hp <= 0) continue;
    const d = Math.hypot(f.x - bot.x, f.z - bot.z);
    if (f.inBush && d > 5.2) continue;
    const scoreD = f.slot === state.bountySlot ? d * 0.85 : d;
    if (scoreD < bestScoreDist) {
      bestScoreDist = scoreD;
      bestDist = d;
      target = f;
    }
  }

  if (!target) {
    target = findNearestOpponent(state, bot);
    if (!target) return input;
    bestDist = Math.hypot(target.x - bot.x, target.z - bot.z);
  }

  const dx = target.x - bot.x;
  const dz = target.z - bot.z;
  const dist = Math.max(0.01, bestDist);
  const dirX = dx / dist;
  const dirZ = dz / dist;

  // Difficulty-scaled velocity prediction & aim jitter
  const aimLeadX = target.x + target.vx * diff.aimLead;
  const aimLeadZ = target.z + target.vz * diff.aimLead;
  const jitterAngle = Math.sin(state.elapsedMs * 0.002 + bot.slot * 2.1) * diff.aimJitter;
  const cosJ = Math.cos(jitterAngle);
  const sinJ = Math.sin(jitterAngle);
  const adx = aimLeadX - bot.x;
  const adz = aimLeadZ - bot.z;
  input.aimX = bot.x + (adx * cosJ - adz * sinJ);
  input.aimZ = bot.z + (adx * sinJ + adz * cosJ);

  const phase = Math.floor((state.elapsedMs + bot.slot * 290) / 420) % 12;

  // 1. Avoid Ink Storm edge cleanly
  const distCenter = Math.hypot(bot.x, bot.z);
  if (distCenter > state.stormRadius - 3.8) {
    const steered = steerAroundWalls(
      bot.x,
      bot.z,
      -bot.x / Math.max(1, distCenter),
      -bot.z / Math.max(1, distCenter),
      boxes
    );
    input.moveX = steered.mx;
    input.moveZ = steered.mz;
    return input;
  }

  // 2. Dodge incoming enemy projectiles & active meteor hazards
  let dodgeX = 0;
  let dodgeZ = 0;
  let urgentProjectile = false;
  for (const hz of state.hazards) {
    const hx = bot.x - hz.x;
    const hzDiff = bot.z - hz.z;
    const hDist = Math.hypot(hx, hzDiff);
    if (hDist < hz.radius + 1.8) {
      const len = hDist || 1;
      dodgeX += (hx / len) * 2.1;
      dodgeZ += (hzDiff / len) * 2.1;
      if (hz.delayMs < 500 && diff.id !== 'easy') urgentProjectile = true;
    }
  }
  for (const p of state.projectiles) {
    if (p.teamId === bot.teamId) continue;
    const rx = bot.x - p.x;
    const rz = bot.z - p.z;
    const pDist = Math.hypot(rx, rz);
    if (pDist > 7.8 || pDist < 0.1) continue;
    const pSpd = Math.hypot(p.vx, p.vz) || 1;
    const pDirX = p.vx / pSpd;
    const pDirZ = p.vz / pSpd;
    const dot = (rx / pDist) * pDirX + (rz / pDist) * pDirZ;
    if (dot > 0.65) {
      const sideSign = pDirX * rz - pDirZ * rx >= 0 ? 1 : -1;
      dodgeX += -pDirZ * sideSign;
      dodgeZ += pDirX * sideSign;
      if (pDist < 3.5) urgentProjectile = true;
    }
  }

  // 3. SMART LOW-HP BEHAVIOR: Retreat behind cover/bush & hold fire so 3s self-heal kicks in!
  const needsHeal = bot.hp < bot.maxHp * 0.56;
  const alreadyHealing = bot.outOfCombatMs >= 1900 && bot.hp < bot.maxHp * 0.84;
  if (needsHeal || (alreadyHealing && dist > 6.8)) {
    let desiredX = -dirX;
    let desiredZ = -dirZ;

    // Look for a nearby heal sandwich first
    let nearestHeal: MapPickupEntity | null = null;
    let nearestHealDist = 18;
    for (const pk of state.pickups) {
      if (pk.kind !== 'heal') continue;
      const hd = Math.hypot(pk.x - bot.x, pk.z - bot.z);
      if (hd < nearestHealDist) {
        nearestHealDist = hd;
        nearestHeal = pk;
      }
    }

    if (nearestHeal) {
      desiredX = nearestHeal.x - bot.x;
      desiredZ = nearestHeal.z - bot.z;
    } else if (!bot.inBush) {
      // Otherwise sprint to the safest bush away from attacker
      let bestBush: Arena3DBox | null = null;
      let bestScore = -Infinity;
      for (const b of boxes) {
        if (b.kind !== 'bush') continue;
        const dBot = Math.hypot(b.x - bot.x, b.z - bot.z);
        const dEnemy = Math.hypot(b.x - target.x, b.z - target.z);
        if (Math.hypot(b.x, b.z) > state.stormRadius - 3.5) continue;
        const score = dEnemy * 1.15 - dBot;
        if (score > bestScore) {
          bestScore = score;
          bestBush = b;
        }
      }
      if (bestBush) {
        desiredX = bestBush.x - bot.x;
        desiredZ = bestBush.z - bot.z;
      } else {
        const weave = Math.sin(state.elapsedMs * 0.0035 + bot.slot) * 0.35;
        desiredX = -dirX - dirZ * weave;
        desiredZ = -dirZ + dirX * weave;
      }
    } else if (dist < 7.0) {
      desiredX = -dirX;
      desiredZ = -dirZ;
    } else {
      desiredX = 0;
      desiredZ = 0;
    }

    const steered = steerAroundWalls(bot.x, bot.z, desiredX + dodgeX * 0.8, desiredZ + dodgeZ * 0.8, boxes);
    input.moveX = steered.mx;
    input.moveZ = steered.mz;

    const sk = def.powers.special.kind;
    if (
      bot.specialCooldownMs <= 0 &&
      dist < 8.0 &&
      (sk === 'shield' || sk === 'counter' || sk === 'blink' || sk === 'dash' || sk === 'roll' || sk === 'lifesteal' || sk === 'spin')
    ) {
      if (sk === 'blink' || sk === 'dash' || sk === 'roll') {
        input.aimX = bot.x - dirX * 9;
        input.aimZ = bot.z - dirZ * 9;
      }
      input.special = true;
    } else if (bot.dashCooldownMs <= 0 && (dist < 8.0 || urgentProjectile)) {
      input.dash = true;
    } else if (urgentProjectile || (phase === 3 && dist < 6.0)) {
      input.jump = true;
    }

    // Hold fire when retreating at safe distance so 3s out-of-combat heal triggers!
    if (dist < 6.2 && bot.basicCooldownMs <= 0 && bot.ammo >= 1.3 && phase % 3 === 0) {
      input.basic = true;
    }
    return input;
  }

  // 4. Smart pickup collection, crate farming & spacing when healthy
  let bestPickup: MapPickupEntity | null = null;
  let bestPickupDist = 17.5;
  for (const pk of state.pickups) {
    if (Math.hypot(pk.x, pk.z) > state.stormRadius - 3) continue;
    const d = Math.hypot(pk.x - bot.x, pk.z - bot.z);
    if (
      pk.kind === 'cube' ||
      pk.kind === 'fury' ||
      pk.kind === 'speed' ||
      pk.kind === 'shield' ||
      bot.hp < bot.maxHp * 0.82
    ) {
      const effectiveD = pk.kind === 'cube' ? d * 0.78 : d;
      if (effectiveD < bestPickupDist) {
        bestPickupDist = effectiveD;
        bestPickup = pk;
      }
    }
  }

  // Avoid standing right next to a low-HP ink-bomb crate
  for (const c of state.crates) {
    if (c.kind === 'ink-bomb' && c.hp <= 22) {
      const cx = bot.x - c.x;
      const cz = bot.z - c.z;
      const cd = Math.hypot(cx, cz);
      if (cd < 4.5 && cd > 0.05) {
        dodgeX += (cx / cd) * 1.9;
        dodgeZ += (cz / cd) * 1.9;
      }
    }
  }

  let bestCrate: CrateEntity | null = null;
  let bestCrateScore = 15.0;
  let bestCrateDist = Infinity;
  if (diff.breakCrates && dist > 6.8) {
    for (const c of state.crates) {
      if (Math.hypot(c.x, c.z) > state.stormRadius - 4) continue;
      const d = Math.hypot(c.x - bot.x, c.z - bot.z);
      const effD =
        c.kind === 'golden'
          ? d * 0.7
          : c.kind === 'mystery'
            ? d * 0.78
            : c.kind === 'ink-bomb'
              ? d * 1.15
              : d;
      if (effD < bestCrateScore) {
        bestCrateScore = effD;
        bestCrateDist = d;
        bestCrate = c;
      }
    }
  }

  const prefersRange = def.powers.basic.kind === 'projectile';
  const strafe = Math.sin(state.elapsedMs * 0.0017 + bot.slot * 1.4) * 0.55;
  const enemyMuchStronger = target.powerCubes >= bot.powerCubes + 3 && bot.hp < target.hp;
  const hotZone = state.hotZone;
  const chaseHotZone =
    hotZone &&
    Math.hypot(hotZone.x - bot.x, hotZone.z - bot.z) < 28 &&
    Math.hypot(hotZone.x - bot.x, hotZone.z - bot.z) > hotZone.radius * 0.55 &&
    !enemyMuchStronger;
  const boss = state.inkBoss;
  const bossDist = boss ? Math.hypot(boss.x - bot.x, boss.z - bot.z) : Infinity;
  const fightBoss = Boolean(boss && bossDist < 22 && dist > 8.5 && bot.hp > bot.maxHp * 0.62);

  let wantX = 0;
  let wantZ = 0;
  let farmingCrate = false;

  if (bestPickup && dist > 5.2) {
    wantX = bestPickup.x - bot.x;
    wantZ = bestPickup.z - bot.z;
  } else if (chaseHotZone && hotZone && dist > 6.0) {
    wantX = hotZone.x - bot.x - dirZ * strafe * 1.4;
    wantZ = hotZone.z - bot.z + dirX * strafe * 1.4;
  } else if (fightBoss && boss) {
    const bdx = boss.x - bot.x;
    const bdz = boss.z - bot.z;
    const bLen = bossDist || 1;
    wantX = bossDist < 6.5 ? -bdx / bLen - (bdz / bLen) * strafe : bdx / bLen - (bdz / bLen) * strafe;
    wantZ = bossDist < 6.5 ? -bdz / bLen + (bdx / bLen) * strafe : bdz / bLen + (bdx / bLen) * strafe;
    input.aimX = boss.x;
    input.aimZ = boss.z;
    if (bossDist < (prefersRange ? 15 : 5.2) && bot.basicCooldownMs <= 0 && bot.ammo >= 1.1 && phase % Math.max(1, diff.aggressionMod) === 0) {
      input.basic = true;
    }
  } else if (bestCrate && dist > 7.8) {
    wantX = bestCrate.x - bot.x;
    wantZ = bestCrate.z - bot.z;
    farmingCrate = true;
    input.aimX = bestCrate.x;
    input.aimZ = bestCrate.z;
  } else if (enemyMuchStronger && dist < 11.5) {
    wantX = -dirX - dirZ * strafe;
    wantZ = -dirZ + dirX * strafe;
  } else if (prefersRange) {
    if (dist < 5.5) {
      wantX = -dirX - dirZ * strafe;
      wantZ = -dirZ + dirX * strafe;
    } else if (dist > 13.5) {
      wantX = dirX - dirZ * strafe * 0.35;
      wantZ = dirZ + dirX * strafe * 0.35;
    } else {
      wantX = -dirZ * strafe;
      wantZ = dirX * strafe;
    }
  } else {
    if (dist > 2.8) {
      wantX = dirX - dirZ * strafe * 0.45;
      wantZ = dirZ + dirX * strafe * 0.45;
    } else {
      wantX = -dirZ * strafe;
      wantZ = dirX * strafe;
    }
  }

  const steered = steerAroundWalls(
    bot.x,
    bot.z,
    wantX + dodgeX * diff.dodgeWeight,
    wantZ + dodgeZ * diff.dodgeWeight,
    boxes
  );
  input.moveX = steered.mx;
  input.moveZ = steered.mz;

  const botTargetMod = target.isBot ? diff.aggressionMod + 2 : diff.aggressionMod;
  if (farmingCrate && bestCrate) {
    const cRange = prefersRange ? 10.5 : 3.9;
    if (bestCrateDist <= cRange && bot.basicCooldownMs <= 0 && bot.ammo >= 1.1 && phase % Math.max(1, diff.aggressionMod) === 0) {
      input.basic = true;
    }
  } else if (prefersRange) {
    if (phase % botTargetMod === 0 && bot.basicCooldownMs <= 0 && bot.ammo >= 1.2 && dist < 16.5) {
      input.basic = true;
    }
  } else {
    if (phase % Math.max(1, botTargetMod - 1) === 0 && bot.basicCooldownMs <= 0 && bot.ammo >= 1.1 && dist <= 4.7) {
      input.basic = true;
    }
  }

  const ultPhaseHit = target.isBot
    ? phase === 5
    : diff.id === 'insane'
      ? phase % 2 === 0
      : diff.id === 'hard'
        ? phase % 4 === 1
        : phase === 5;
  const specPhaseHit = target.isBot
    ? phase === 7
    : diff.id === 'insane'
      ? phase % 3 === 1
      : diff.id === 'hard'
        ? phase % 5 === 2
        : phase === 7;
  if (bot.ultCharge >= 100 && dist < 11.5 && ultPhaseHit) {
    input.ultimate = true;
  } else if (bot.specialCooldownMs <= 0 && dist < 6.8 && specPhaseHit) {
    input.special = true;
  }

  if (urgentProjectile && phase % 2 === 0 && bot.dashCooldownMs <= 0 && diff.id !== 'easy') {
    input.dash = true;
  } else if ((urgentProjectile && phase % 2 === 1) || (phase === 8 && dist < 6.2)) {
    input.jump = true;
  }

  if (bot.activeEmoteMs <= 0 && bot.hp > bot.maxHp * 0.6 && Math.random() < 0.0018) {
    const botEmotes = ['gg-antek', 'haha-tusz', 'koronka-flex', 'blue-heat'];
    input.emoteId = botEmotes[bot.slot % botEmotes.length];
  }

  return input;
}

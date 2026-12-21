import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'crypto';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { WebSocketServer, WebSocket } from 'ws';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  ARENA_MAPS,
  type ArenaMapDefinition,
  type BotDifficulty,
  EMOTES,
  FIGHTERS,
  type MatchMutatorChoice,
  WEAPONS,
  getBotDifficultySpec,
  getFighterById,
  normalizeBotDifficulty,
  normalizeMutatorChoice,
  pickNonRepeatingBotSkin,
  pickRandomBotPicks,
} from './src/shared/gameData.ts';
import {
  computeBotInput,
  createMatchState,
  type FighterLoadout,
  type MatchState,
  type PlayerInputState,
  stepMatchState,
  type TeamMode,
} from './src/shared/combatEngine.ts';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const PROFILES_FILE = path.join(DATA_DIR, 'profiles.json');
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');

interface ServerConfig {
  announcement: string;
  doubleCoinsEvent: boolean;
  skinDropMultiplier: number;
  maintenanceMode: boolean;
}

interface AccountRecord {
  username: string;
  usernameLower: string;
  passwordHash: string;
  isAdmin: boolean;
  banned: boolean;
  playerId: string;
  save: Record<string, unknown> | null;
  createdAt: number;
  updatedAt: number;
  lastLoginAt: number;
}

interface AccountsStoreFile {
  accounts: AccountRecord[];
  serverConfig: ServerConfig;
}

interface AuthSessionRecord {
  usernameLower: string;
  expiresAt: number;
}

const DEFAULT_SERVER_CONFIG: ServerConfig = {
  announcement: '',
  doubleCoinsEvent: false,
  skinDropMultiplier: 1,
  maintenanceMode: false,
};

const accounts = new Map<string, AccountRecord>();
const authSessions = new Map<string, AuthSessionRecord>();
const authRateLimits = new Map<string, { count: number; resetAt: number }>();
let serverConfig: ServerConfig = { ...DEFAULT_SERVER_CONFIG };

function normalizeSupabaseUrl(raw: string): string | null {
  let cleaned = raw.trim().replace(/^['"]|['"]$/g, '').trim();
  if (!cleaned) return null;
  if (/^SUPABASE_URL\s*=/i.test(cleaned)) {
    cleaned = cleaned.replace(/^SUPABASE_URL\s*=\s*/i, '').trim().replace(/^['"]|['"]$/g, '').trim();
  }
  if (/^[a-z0-9-]+\.supabase\.co\/?$/i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (parsed.hostname.toLowerCase() === 'mcp.supabase.com') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

const RAW_SUPABASE_URL = (process.env.SUPABASE_URL || '').trim();
const RAW_SUPABASE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '')
  .trim()
  .replace(/^['"]|['"]$/g, '')
  .trim();
const SUPABASE_URL = normalizeSupabaseUrl(RAW_SUPABASE_URL);
const SUPABASE_SERVICE_ROLE_KEY = RAW_SUPABASE_KEY;

let supabase: SupabaseClient | null = null;
let supabaseStatus: 'supabase' | 'supabase-error' | 'local-file' = 'local-file';
let supabaseLastError: string | null = null;
let supabaseLastErrorCode: string | null = null;

function classifySupabaseError(err: { code?: unknown; message?: unknown } | null | undefined): {
  category: string;
  code: string;
} {
  const rawCode = typeof err?.code === 'string' ? err.code : '';
  const msg = typeof err?.message === 'string' ? err.message : '';
  const safeCode = rawCode.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
  if (
    safeCode === '42P01' ||
    safeCode === 'PGRST205' ||
    /does not exist|schema cache|could not find the table/i.test(msg)
  ) {
    return { category: 'missing-tables', code: safeCode || 'missing-tables' };
  }
  if (
    safeCode === '401' ||
    safeCode === 'PGRST301' ||
    /invalid api key|invalid jwt|unauthorized|jwt expired|no api key/i.test(msg)
  ) {
    return { category: 'invalid-supabase-key', code: safeCode || '401' };
  }
  if (
    safeCode === '42501' ||
    safeCode === '403' ||
    /permission denied|row-level security|forbidden/i.test(msg)
  ) {
    return { category: 'permission-denied', code: safeCode || '403' };
  }
  if (/fetch failed|enotfound|econnrefused|etimedout|timeout|network/i.test(msg)) {
    return { category: 'network-unreachable', code: safeCode || 'network' };
  }
  return { category: 'load-accounts-failed', code: safeCode || 'unknown' };
}

if (RAW_SUPABASE_URL || RAW_SUPABASE_KEY) {
  if (!SUPABASE_URL) {
    supabaseStatus = 'supabase-error';
    supabaseLastError = 'invalid-supabase-url';
    console.warn(
      'Invalid SUPABASE_URL — expected https://<project-ref>.supabase.co. Falling back to local .data/accounts.json store.'
    );
  } else if (!SUPABASE_SERVICE_ROLE_KEY) {
    supabaseStatus = 'supabase-error';
    supabaseLastError = 'missing-service-role-key';
    console.warn(
      'Missing SUPABASE_SERVICE_ROLE_KEY. Falling back to local .data/accounts.json store.'
    );
  } else {
    try {
      supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      supabaseStatus = 'supabase';
    } catch (err) {
      supabase = null;
      supabaseStatus = 'supabase-error';
      supabaseLastError = 'invalid-supabase-config';
      console.error('Failed to initialize Supabase client — falling back to local store:', err);
    }
  }
}

const AUTH_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const USERNAME_RE = /^[a-zA-Z0-9._-]{3,24}$/;

function getEnvAdminCredentials(): { username: string; password: string } | null {
  const username = (process.env.ADMIN_USERNAME || '').trim();
  const password = process.env.ADMIN_PASSWORD || '';
  if (username.length >= 3 && password.length >= 6) {
    return { username, password };
  }
  return null;
}

function hasAnyAdminAccount(): boolean {
  for (const acc of accounts.values()) {
    if (acc.isAdmin) return true;
  }
  return false;
}

function isAdminSetupRequired(): boolean {
  return !getEnvAdminCredentials() && !hasAnyAdminAccount();
}

function hashPasswordAsync(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, (err, derived) => {
      if (err) return reject(err);
      resolve(`${salt}:${derived.toString('hex')}`);
    });
  });
}

function verifyPasswordAsync(password: string, storedHash: string): Promise<boolean> {
  return new Promise((resolve) => {
    const parts = storedHash.split(':');
    if (parts.length !== 2) return resolve(false);
    const [salt, expectedHex] = parts;
    if (!salt || !expectedHex) return resolve(false);
    let expectedBuf: Buffer;
    try {
      expectedBuf = Buffer.from(expectedHex, 'hex');
    } catch {
      return resolve(false);
    }
    if (expectedBuf.length !== 64) return resolve(false);
    crypto.scrypt(password, salt, 64, (err, derived) => {
      if (err || derived.length !== expectedBuf.length) return resolve(false);
      resolve(crypto.timingSafeEqual(derived, expectedBuf));
    });
  });
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function stripDangerousKeys(value: unknown, depth = 0): unknown {
  if (depth > 8) return null;
  if (value === null || value === undefined) return value;
  if (typeof value === 'boolean' || typeof value === 'string') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (Array.isArray(value)) {
    return value.slice(0, 500).map((item) => stripDangerousKeys(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      out[k] = stripDangerousKeys(v, depth + 1);
    }
    return out;
  }
  return null;
}

function sanitizeSavePayload(raw: unknown, enforcedPlayerId: string, enforcedNickname?: string): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const clean = stripDangerousKeys(raw) as Record<string, unknown>;
  clean.playerId = enforcedPlayerId;
  if (enforcedNickname) {
    clean.nickname = String(clean.nickname || enforcedNickname).slice(0, 20);
  }
  delete clean.isAdmin;
  delete clean.passwordHash;
  return clean;
}

function sanitizeAccountForClient(acc: AccountRecord) {
  const save = acc.save as Record<string, any> | null;
  const fighterCrowns = (save?.fighterCrowns && typeof save.fighterCrowns === 'object') ? save.fighterCrowns : {};
  const totalCrowns = Object.values(fighterCrowns).reduce<number>(
    (sum, v) => sum + (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0),
    0
  );
  const unlockedFightersCount = Array.isArray(save?.unlockedFighters) ? save.unlockedFighters.length : 1;
  const unlockedSkinsCount =
    save?.unlockedSkins && typeof save.unlockedSkins === 'object'
      ? Object.values(save.unlockedSkins).reduce<number>(
          (sum, list) => sum + (Array.isArray(list) ? list.filter((x) => x !== 'default').length : 0),
          0
        )
      : 0;
  const unlockedFighters = Array.isArray(save?.unlockedFighters)
    ? save.unlockedFighters.filter((x: unknown): x is string => typeof x === 'string')
    : ['woren'];
  const unlockedSkins: Record<string, string[]> = {};
  if (save?.unlockedSkins && typeof save.unlockedSkins === 'object') {
    for (const [k, v] of Object.entries(save.unlockedSkins)) {
      if (Array.isArray(v)) {
        unlockedSkins[k] = v.filter((x: unknown): x is string => typeof x === 'string');
      }
    }
  }
  const unlockedWeapons = Array.isArray(save?.unlockedWeapons)
    ? save.unlockedWeapons.filter((x: unknown): x is string => typeof x === 'string')
    : ['olowek-hb'];
  const unlockedEmotes = Array.isArray(save?.unlockedEmotes)
    ? save.unlockedEmotes.filter((x: unknown): x is string => typeof x === 'string')
    : ['gg-antek'];
  const fighterLevels: Record<string, number> = {};
  if (save?.fighterLevels && typeof save.fighterLevels === 'object') {
    for (const [k, v] of Object.entries(save.fighterLevels)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        fighterLevels[k] = Math.max(1, Math.min(10, Math.floor(v)));
      }
    }
  }
  const sanitizedCrowns: Record<string, number> = {};
  for (const [k, v] of Object.entries(fighterCrowns)) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      sanitizedCrowns[k] = Math.max(0, Math.min(99_999, Math.floor(v)));
    }
  }
  return {
    username: acc.username,
    isAdmin: acc.isAdmin,
    banned: acc.banned,
    playerId: acc.playerId,
    nickname: typeof save?.nickname === 'string' ? save.nickname : acc.username,
    coins: typeof save?.coins === 'number' ? Math.max(0, Math.floor(save.coins)) : 0,
    wins: typeof save?.wins === 'number' ? Math.max(0, Math.floor(save.wins)) : 0,
    matchesPlayed: typeof save?.matchesPlayed === 'number' ? Math.max(0, Math.floor(save.matchesPlayed)) : 0,
    chestsOpened: typeof save?.chestsOpened === 'number' ? Math.max(0, Math.floor(save.chestsOpened)) : 0,
    doubleCoinMatches: typeof save?.doubleCoinMatches === 'number' ? Math.max(0, Math.floor(save.doubleCoinMatches)) : 0,
    crownShieldMatches: typeof save?.crownShieldMatches === 'number' ? Math.max(0, Math.floor(save.crownShieldMatches)) : 0,
    totalCrowns,
    unlockedFightersCount,
    unlockedSkinsCount,
    unlockedFighters,
    unlockedSkins,
    unlockedWeapons,
    unlockedEmotes,
    fighterLevels,
    fighterCrowns: sanitizedCrowns,
    selectedFighterId: typeof save?.selectedFighterId === 'string' ? save.selectedFighterId : 'woren',
    createdAt: acc.createdAt,
    updatedAt: acc.updatedAt,
    lastLoginAt: acc.lastLoginAt,
  };
}

function loadAccountsStore(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(ACCOUNTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf-8')) as Partial<AccountsStoreFile>;
      if (Array.isArray(parsed.accounts)) {
        for (const acc of parsed.accounts) {
          if (acc && typeof acc.usernameLower === 'string' && typeof acc.passwordHash === 'string') {
            accounts.set(acc.usernameLower, {
              username: acc.username || acc.usernameLower,
              usernameLower: acc.usernameLower,
              passwordHash: acc.passwordHash,
              isAdmin: Boolean(acc.isAdmin),
              banned: Boolean(acc.banned),
              playerId: typeof acc.playerId === 'string' ? acc.playerId : `p-${crypto.randomBytes(6).toString('hex')}`,
              save: acc.save && typeof acc.save === 'object' ? (acc.save as Record<string, unknown>) : null,
              createdAt: typeof acc.createdAt === 'number' ? acc.createdAt : Date.now(),
              updatedAt: typeof acc.updatedAt === 'number' ? acc.updatedAt : Date.now(),
              lastLoginAt: typeof acc.lastLoginAt === 'number' ? acc.lastLoginAt : Date.now(),
            });
          }
        }
      }
      if (parsed.serverConfig && typeof parsed.serverConfig === 'object') {
        serverConfig = {
          announcement: typeof parsed.serverConfig.announcement === 'string' ? parsed.serverConfig.announcement.slice(0, 200) : '',
          doubleCoinsEvent: Boolean(parsed.serverConfig.doubleCoinsEvent),
          skinDropMultiplier:
            typeof parsed.serverConfig.skinDropMultiplier === 'number' && Number.isFinite(parsed.serverConfig.skinDropMultiplier)
              ? Math.max(0.5, Math.min(5, parsed.serverConfig.skinDropMultiplier))
              : 1,
          maintenanceMode: Boolean(parsed.serverConfig.maintenanceMode),
        };
      }
    }
  } catch (err) {
    console.error('Could not load accounts store:', err);
  }
}

function saveAccountsStoreNow(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const payload: AccountsStoreFile = {
      accounts: Array.from(accounts.values()),
      serverConfig,
    };
    fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(payload, null, 2), { mode: 0o600 });
  } catch (err) {
    console.error('Failed saving accounts store:', err);
  }
}

function accountToDbRow(acc: AccountRecord) {
  return {
    username_lower: acc.usernameLower,
    username: acc.username,
    password_hash: acc.passwordHash,
    is_admin: acc.isAdmin,
    banned: acc.banned,
    player_id: acc.playerId,
    save: acc.save,
    created_at: acc.createdAt,
    updated_at: acc.updatedAt,
    last_login_at: acc.lastLoginAt,
  };
}

function dbRowToAccount(row: Record<string, any>): AccountRecord | null {
  if (!row || typeof row.username_lower !== 'string' || typeof row.password_hash !== 'string') {
    return null;
  }
  return {
    username: typeof row.username === 'string' ? row.username : row.username_lower,
    usernameLower: row.username_lower,
    passwordHash: row.password_hash,
    isAdmin: Boolean(row.is_admin),
    banned: Boolean(row.banned),
    playerId:
      typeof row.player_id === 'string' && row.player_id
        ? row.player_id
        : `p-${crypto.randomBytes(6).toString('hex')}`,
    save: row.save && typeof row.save === 'object' ? (row.save as Record<string, unknown>) : null,
    createdAt: Number(row.created_at) || Date.now(),
    updatedAt: Number(row.updated_at) || Date.now(),
    lastLoginAt: Number(row.last_login_at) || Date.now(),
  };
}

function persistAccount(acc: AccountRecord): void {
  saveAccountsStoreNow();
  if (!supabase) return;
  supabase
    .from('game_accounts')
    .upsert(accountToDbRow(acc), { onConflict: 'username_lower' })
    .then(({ error }) => {
      if (error) {
        const info = classifySupabaseError(error);
        supabaseStatus = 'supabase-error';
        supabaseLastError = info.category;
        supabaseLastErrorCode = info.code;
        console.error('Supabase account upsert failed:', info.category, info.code, error.message);
      } else if (supabaseStatus === 'supabase-error') {
        supabaseStatus = 'supabase';
        supabaseLastError = null;
        supabaseLastErrorCode = null;
      }
    });
}

function persistDeleteAccount(usernameLower: string): void {
  saveAccountsStoreNow();
  if (!supabase) return;
  supabase
    .from('game_accounts')
    .delete()
    .eq('username_lower', usernameLower)
    .then(({ error }) => {
      if (error) {
        const info = classifySupabaseError(error);
        supabaseStatus = 'supabase-error';
        supabaseLastError = info.category;
        supabaseLastErrorCode = info.code;
        console.error('Supabase account delete failed:', info.category, info.code, error.message);
      }
    });
}

function persistServerConfig(): void {
  saveAccountsStoreNow();
  if (!supabase) return;
  supabase
    .from('game_server_config')
    .upsert(
      {
        id: 'main',
        announcement: serverConfig.announcement,
        double_coins_event: serverConfig.doubleCoinsEvent,
        skin_drop_multiplier: serverConfig.skinDropMultiplier,
        maintenance_mode: serverConfig.maintenanceMode,
        updated_at: Date.now(),
      },
      { onConflict: 'id' }
    )
    .then(({ error }) => {
      if (error) {
        const info = classifySupabaseError(error);
        console.error('Supabase server config upsert failed:', info.category, info.code, error.message);
      }
    });
}

async function loadAccountsStoreFromSupabase(): Promise<void> {
  if (!supabase) {
    if (!supabaseLastError) {
      supabaseStatus = 'local-file';
      console.log('Supabase not configured — using local .data/accounts.json store.');
    }
    return;
  }
  try {
    const { data: accRows, error: accErr } = await supabase
      .from('game_accounts')
      .select('*');
    if (accErr) {
      const info = classifySupabaseError(accErr);
      supabaseStatus = 'supabase-error';
      supabaseLastError = info.category;
      supabaseLastErrorCode = info.code;
      console.error('Supabase load game_accounts failed:', info.category, info.code, accErr.message);
      return;
    }

    supabaseStatus = 'supabase';
    supabaseLastError = null;
    supabaseLastErrorCode = null;

    if (Array.isArray(accRows) && accRows.length > 0) {
      accounts.clear();
      for (const row of accRows) {
        const parsed = dbRowToAccount(row);
        if (parsed) accounts.set(parsed.usernameLower, parsed);
      }
      console.log(`Loaded ${accounts.size} account(s) from Supabase.`);
    } else if (accounts.size > 0) {
      const seedRows = Array.from(accounts.values()).map(accountToDbRow);
      const { error: seedErr } = await supabase
        .from('game_accounts')
        .upsert(seedRows, { onConflict: 'username_lower' });
      if (seedErr) {
        const info = classifySupabaseError(seedErr);
        supabaseStatus = 'supabase-error';
        supabaseLastError = info.category;
        supabaseLastErrorCode = info.code;
        console.error('Supabase initial account seed failed:', info.category, info.code, seedErr.message);
      } else {
        console.log(`Seeded ${seedRows.length} local account(s) into Supabase.`);
      }
    } else {
      console.log('Connected to Supabase (storage=supabase, 0 accounts yet).');
    }

    const { data: cfgRow, error: cfgErr } = await supabase
      .from('game_server_config')
      .select('*')
      .eq('id', 'main')
      .maybeSingle();
    if (cfgErr) {
      console.error('Supabase load game_server_config failed:', cfgErr.message);
    } else if (cfgRow) {
      serverConfig = {
        announcement:
          typeof cfgRow.announcement === 'string' ? cfgRow.announcement.slice(0, 200) : '',
        doubleCoinsEvent: Boolean(cfgRow.double_coins_event),
        skinDropMultiplier:
          typeof cfgRow.skin_drop_multiplier === 'number' &&
          Number.isFinite(cfgRow.skin_drop_multiplier)
            ? Math.max(0.5, Math.min(5, cfgRow.skin_drop_multiplier))
            : 1,
        maintenanceMode: Boolean(cfgRow.maintenance_mode),
      };
    } else {
      persistServerConfig();
    }
  } catch (err) {
    supabaseStatus = 'supabase-error';
    supabaseLastError = 'startup-sync-error';
    console.error('Supabase startup sync error:', err);
  }
}

function createAuthSession(usernameLower: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  authSessions.set(token, {
    usernameLower,
    expiresAt: Date.now() + AUTH_SESSION_TTL_MS,
  });
  return token;
}

function revokeUserSessions(usernameLower: string): void {
  for (const [tok, sess] of authSessions.entries()) {
    if (sess.usernameLower === usernameLower) {
      authSessions.delete(tok);
    }
  }
}

function getAuthenticatedAccount(req: Request): AccountRecord | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  const sess = authSessions.get(token);
  if (!sess) return null;
  if (sess.expiresAt < Date.now()) {
    authSessions.delete(token);
    return null;
  }
  const acc = accounts.get(sess.usernameLower);
  if (!acc || acc.banned) {
    authSessions.delete(token);
    return null;
  }
  return acc;
}

function checkRateLimit(ip: string, bucket: string, maxRequests: number, windowMs: number): boolean {
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const cur = authRateLimits.get(key);
  if (!cur || cur.resetAt <= now) {
    authRateLimits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (cur.count >= maxRequests) return false;
  cur.count += 1;
  return true;
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const acc = getAuthenticatedAccount(req);
  if (!acc) {
    res.status(401).json({ error: 'Wymagane zalogowanie.' });
    return;
  }
  (req as any).authAccount = acc;
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const acc = getAuthenticatedAccount(req);
  if (!acc) {
    res.status(401).json({ error: 'Wymagane zalogowanie jako administrator.' });
    return;
  }
  if (!acc.isAdmin) {
    res.status(403).json({ error: 'Brak uprawnień administratora.' });
    return;
  }
  (req as any).authAccount = acc;
  next();
}

function ensureSaveObject(acc: AccountRecord): Record<string, any> {
  if (acc.save && typeof acc.save === 'object') {
    return acc.save as Record<string, any>;
  }
  const base: Record<string, any> = {
    playerId: acc.playerId,
    nickname: acc.username,
    friendCode: `ANTEK-${randomCode(4)}`,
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
  };
  acc.save = base;
  return base;
}

function grantUnlockAllOnSave(save: Record<string, any>): void {
  const allFighterIds = FIGHTERS.map((f) => f.id);
  const unlockedSkins: Record<string, string[]> = {};
  const fighterLevels: Record<string, number> = { ...(save.fighterLevels || {}) };
  const equippedSkins: Record<string, string> = { ...(save.equippedSkins || {}) };
  for (const f of FIGHTERS) {
    unlockedSkins[f.id] = f.skins.map((s) => s.id);
    if (!fighterLevels[f.id]) fighterLevels[f.id] = 1;
    if (!equippedSkins[f.id]) equippedSkins[f.id] = 'default';
  }
  save.unlockedFighters = allFighterIds;
  save.unlockedSkins = unlockedSkins;
  save.equippedSkins = equippedSkins;
  save.fighterLevels = fighterLevels;
  save.unlockedWeapons = WEAPONS.map((w) => w.id);
  save.unlockedEmotes = EMOTES.map((e) => e.id);
}

loadAccountsStore();

interface StoredProfile {
  playerId: string;
  nickname: string;
  friendCode: string;
  fighterId: string;
  skinId: string;
  level: number;
  weaponId: string;
  wins: number;
  updatedAt: number;
}

interface OnlineSession {
  ws: WebSocket;
  playerId: string;
  friendIds: Set<string>;
  roomId: string | null;
  squadId: string | null;
}

interface PendingChallenge {
  id: string;
  fromPlayerId: string;
  toPlayerId: string;
  createdAt: number;
}

interface SquadMember {
  kind: 'human' | 'bot';
  playerId: string;
  nickname: string;
  fighterId: string;
  skinId: string;
  level: number;
  weaponId: string;
}

interface SquadLobby {
  id: string;
  code: string;
  leaderId: string;
  teamMode: TeamMode;
  mapId: ArenaMapDefinition['id'];
  members: SquadMember[];
}

interface PvPRoom {
  id: string;
  code: string;
  mapId: ArenaMapDefinition['id'];
  teamMode: TeamMode;
  isBotMatch?: boolean;
  isSquadMatch?: boolean;
  botCount?: number;
  botDifficulty?: BotDifficulty;
  mutator?: MatchMutatorChoice;
  botLoadout?: { fighterId: string; skinId: string; level: number; weaponId: string };
  p1Id: string;
  p2Id: string | null;
  humanSlots: Map<string, number>; // playerId -> 1-based slot
  inputs: PlayerInputState[];
  state: MatchState | null;
  interval: ReturnType<typeof setInterval> | null;
}

const emptyInput = (): PlayerInputState => ({
  moveX: 0,
  moveZ: 0,
  jump: false,
  dash: false,
  basic: false,
  special: false,
  ultimate: false,
  emoteId: null,
});

const profiles = new Map<string, StoredProfile>();
const sessions = new Map<string, OnlineSession>();
const pendingDisconnects = new Map<string, ReturnType<typeof setTimeout>>();
const queue: string[] = [];
const rooms = new Map<string, PvPRoom>();
const squads = new Map<string, SquadLobby>();
const challenges = new Map<string, PendingChallenge>();

const DISCONNECT_GRACE_MS = 8_000;
const HEARTBEAT_INTERVAL_MS = 20_000;
const HEARTBEAT_TIMEOUT_MS = 70_000;

function loadProfiles(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(PROFILES_FILE)) {
      const raw = JSON.parse(fs.readFileSync(PROFILES_FILE, 'utf-8')) as StoredProfile[];
      for (const p of raw) {
        if (p && p.playerId) profiles.set(p.playerId, p);
      }
    }
  } catch (err) {
    console.error('Could not load saved player profiles:', err);
  }
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSaveProfiles(): void {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(PROFILES_FILE, JSON.stringify(Array.from(profiles.values()), null, 2));
    } catch (err) {
      console.error('Failed saving profiles:', err);
    }
  }, 500);
}

loadProfiles();

function sendJson(ws: WebSocket, payload: unknown, maxBufferedBytes = 0): void {
  if (ws.readyState === WebSocket.OPEN) {
    if (maxBufferedBytes > 0 && ws.bufferedAmount > maxBufferedBytes) {
      return;
    }
    try {
      ws.send(JSON.stringify(payload), () => {});
    } catch {
      // Ignore send failure on closing socket
    }
  }
}

function sendRaw(ws: WebSocket, rawJson: string, maxBufferedBytes = 0): void {
  if (ws.readyState === WebSocket.OPEN) {
    if (maxBufferedBytes > 0 && ws.bufferedAmount > maxBufferedBytes) {
      return;
    }
    try {
      ws.send(rawJson, () => {});
    } catch {
      // Ignore send failure on closing socket
    }
  }
}

function getFriendView(friendId: string) {
  const p = profiles.get(friendId);
  if (!p) return null;
  const session = sessions.get(friendId);
  return {
    playerId: p.playerId,
    nickname: p.nickname,
    friendCode: p.friendCode,
    fighterId: p.fighterId,
    skinId: p.skinId,
    wins: p.wins,
    online: Boolean(session),
    inMatch: Boolean(session?.roomId),
  };
}

function pushFriendsStatus(playerId: string): void {
  const session = sessions.get(playerId);
  if (!session) return;
  const list = Array.from(session.friendIds)
    .map((id) => getFriendView(id))
    .filter(Boolean);
  sendJson(session.ws, {
    type: 'friends:update',
    friends: list,
    onlineCount: sessions.size,
  });
}

function notifyFollowersOf(playerId: string): void {
  for (const [otherId, session] of sessions.entries()) {
    if (session.friendIds.has(playerId) || otherId === playerId) {
      pushFriendsStatus(otherId);
    }
  }
}

function broadcastOnlineCount(): void {
  const onlineCount = sessions.size;
  for (const session of sessions.values()) {
    sendJson(session.ws, { type: 'presence:count', onlineCount });
  }
}

function removeFromQueue(playerId: string): void {
  const idx = queue.indexOf(playerId);
  if (idx !== -1) queue.splice(idx, 1);
}

function broadcastSquad(squad: SquadLobby): void {
  for (const m of squad.members) {
    if (m.kind !== 'human') continue;
    const sess = sessions.get(m.playerId);
    if (sess) {
      sendJson(sess.ws, {
        type: 'squad:update',
        squad: {
          id: squad.id,
          code: squad.code,
          leaderId: squad.leaderId,
          teamMode: squad.teamMode,
          mapId: squad.mapId,
          members: squad.members,
        },
      });
    }
  }
}

function leaveSquad(playerId: string): void {
  const sess = sessions.get(playerId);
  if (!sess || !sess.squadId) return;
  const squad = squads.get(sess.squadId);
  sess.squadId = null;
  sendJson(sess.ws, { type: 'squad:update', squad: null });

  if (!squad) return;
  squad.members = squad.members.filter((m) => m.playerId !== playerId);
  const humanMembers = squad.members.filter((m) => m.kind === 'human');
  if (humanMembers.length === 0) {
    squads.delete(squad.id);
    return;
  }
  if (squad.leaderId === playerId) {
    squad.leaderId = humanMembers[0].playerId;
  }
  broadcastSquad(squad);
}

function startSquadMatch(
  squad: SquadLobby,
  requestedTotal?: number,
  rawDifficulty?: unknown,
  rawMutator?: unknown
): void {
  const botDifficulty = normalizeBotDifficulty(rawDifficulty);
  const mutator = normalizeMutatorChoice(rawMutator);
  const diffSpec = getBotDifficultySpec(botDifficulty);
  const teamMode = squad.teamMode;
  const teamSize = teamMode === 'trio' ? 3 : teamMode === 'duo' ? 2 : 1;
  const minTotal = teamMode === 'trio' ? 6 : teamMode === 'duo' ? 4 : 2;
  const clampedReq = Math.max(minTotal, Math.min(10, Number(requestedTotal) || minTotal));
  const totalFighters =
    teamSize === 1 ? clampedReq : Math.max(minTotal, Math.floor(clampedReq / teamSize) * teamSize);

  const loadouts: FighterLoadout[] = [];
  const humanSlots = new Map<string, number>();

  for (let i = 0; i < Math.min(teamSize, squad.members.length); i++) {
    const m = squad.members[i];
    const slotNum = loadouts.length + 1;
    if (m.kind === 'human') {
      humanSlots.set(m.playerId, slotNum);
    }
    loadouts.push({
      playerId: m.playerId,
      nickname: m.nickname,
      fighterId: m.fighterId,
      skinId: m.skinId,
      level: m.level,
      weaponId: m.weaponId,
      isBot: m.kind === 'bot',
      teamId: 1,
    });
  }

  const neededBots = Math.max(0, totalFighters - loadouts.length);
  const botPicks = pickRandomBotPicks(
    neededBots,
    loadouts.map((l) => l.fighterId)
  );
  let botCursor = 0;

  // Pad remaining slots on Team 1 with allied bots if Duo/Trio isn't full
  while (loadouts.length < teamSize) {
    const pick = botPicks[botCursor++];
    loadouts.push({
      playerId: `ally-bot-${loadouts.length}`,
      nickname: `Sojusznik ${pick.fighter.name}`,
      fighterId: pick.fighter.id,
      skinId: pick.skinId,
      level: 2,
      weaponId: 'olowek-hb',
      isBot: true,
      teamId: 1,
    });
  }

  // Fill enemy teams
  while (loadouts.length < totalFighters) {
    const idx = loadouts.length;
    const teamId = Math.floor(idx / teamSize) + 1;
    const pick = botPicks[botCursor++];
    loadouts.push({
      playerId: `enemy-bot-${idx}`,
      nickname: `Bot ${pick.fighter.name}`,
      fighterId: pick.fighter.id,
      skinId: pick.skinId,
      level: 2,
      weaponId: 'olowek-hb',
      isBot: true,
      teamId,
    });
  }

  const roomId = `room-${Date.now()}-${randomCode(4)}`;
  const room: PvPRoom = {
    id: roomId,
    code: squad.code,
    mapId: squad.mapId,
    teamMode,
    isSquadMatch: true,
    botDifficulty,
    mutator,
    p1Id: squad.leaderId,
    p2Id: null,
    humanSlots,
    inputs: loadouts.map(() => emptyInput()),
    state: createMatchState(loadouts, squad.mapId, teamMode, botDifficulty, mutator),
    interval: null,
  };
  rooms.set(roomId, room);

  for (const [pid, slot] of humanSlots.entries()) {
    const sess = sessions.get(pid);
    if (sess) {
      sess.roomId = roomId;
      removeFromQueue(pid);
      sendJson(sess.ws, {
        type: 'match:start',
        roomId,
        code: room.code,
        yourSlot: slot,
        state: room.state,
      });
      notifyFollowersOf(pid);
    }
  }

  const humanSlotSet = new Set(humanSlots.values());
  let lastTickAt = Date.now();

  room.interval = setInterval(() => {
    if (!room.state) return;
    const now = Date.now();
    const dtMs = Math.max(16, Math.min(50, now - lastTickAt));
    lastTickAt = now;
    for (let i = 0; i < room.state.fighters.length; i++) {
      const f = room.state.fighters[i];
      if (!humanSlotSet.has(f.slot)) {
        room.inputs[i] = computeBotInput(f, room.state);
      }
    }
    stepMatchState(room.state, room.inputs, dtMs);

    const packet = JSON.stringify({ type: 'match:state', roomId, state: room.state });
    for (const pid of humanSlots.keys()) {
      const sess = sessions.get(pid);
      if (sess) {
        sendRaw(sess.ws, packet, 65536);
      }
    }

    const squadTeamAliveOrDying = room.state.fighters.some(
      (f) => f.teamId === 1 && (f.hp > 0 || f.dyingMs > 0)
    );
    const anyDying = room.state.fighters.some((f) => f.hp <= 0 && f.dyingMs > 0);
    const aliveTeams = new Set(room.state.fighters.filter((f) => f.hp > 0).map((f) => f.teamId));

    if ((room.state.status === 'finished' && !anyDying) || !squadTeamAliveOrDying || (room.state.countdownMs <= 0 && aliveTeams.size <= 1 && !anyDying)) {
      if (room.state.status !== 'finished') {
        room.state.status = 'finished';
      }
      if (!room.state.winnerTeamId) {
        const aliveWinner = room.state.fighters.find((f) => f.hp > 0) || room.state.fighters[0];
        if (aliveWinner) {
          room.state.winnerSlot = aliveWinner.slot;
          room.state.winnerTeamId = aliveWinner.teamId;
        }
      }
      const finalPacket = JSON.stringify({ type: 'match:state', roomId, state: room.state });
      for (const pid of humanSlots.keys()) {
        const sess = sessions.get(pid);
        if (sess) sendRaw(sess.ws, finalPacket);
      }
      const squadWon = room.state.winnerTeamId === 1;
      for (const [pid, slot] of humanSlots.entries()) {
        const fighter = room.state.fighters[slot - 1];
        const prof = profiles.get(pid);
        if (squadWon && prof) {
          prof.wins += 1;
          scheduleSaveProfiles();
        }
        const baseCoins = squadWon ? 90 + (fighter?.kills || 0) * 8 : 35;
        const rewardCoins =
          Math.max(10, Math.round(baseCoins * diffSpec.coinMultiplier)) + (fighter?.bonusCoins || 0);
        const sess = sessions.get(pid);
        if (sess) {
          const placement = squadWon ? 1 : fighter?.placement || room.state.aliveCount + 1;
          sendJson(sess.ws, {
            type: 'match:over',
            roomId,
            won: squadWon,
            winnerSlot: squadWon ? slot : room.state.winnerSlot || 1,
            winnerTeamId: room.state.winnerTeamId,
            rewardCoins,
            damageDealt: fighter?.damageDealt || 0,
            placement,
            totalFighters: room.state.fighters.length,
          });
          sess.roomId = null;
        }
      }
      cleanupRoom(roomId);
      for (const pid of humanSlots.keys()) {
        notifyFollowersOf(pid);
      }
    }
  }, 33);
}

function startRoomMatch(room: PvPRoom): void {
  const p1 = profiles.get(room.p1Id);
  const s1 = sessions.get(room.p1Id);
  if (!p1 || !s1) return;

  if (room.isBotMatch && room.botLoadout) {
    s1.roomId = room.id;
    removeFromQueue(room.p1Id);
    const teamMode = room.teamMode || 'solo';
    const teamSize = teamMode === 'trio' ? 3 : teamMode === 'duo' ? 2 : 1;
    const minTotal = teamMode === 'trio' ? 6 : teamMode === 'duo' ? 4 : 2;
    const rawTotal = Math.max(minTotal, Math.min(10, room.botCount || minTotal));
    const total = teamSize === 1 ? rawTotal : Math.max(minTotal, Math.floor(rawTotal / teamSize) * teamSize);

    const loadouts: FighterLoadout[] = [
      {
        playerId: p1.playerId,
        nickname: p1.nickname,
        fighterId: p1.fighterId,
        skinId: p1.skinId,
        level: p1.level,
        weaponId: p1.weaponId,
        isBot: false,
        teamId: 1,
      },
    ];
    const hasForcedRival =
      room.botLoadout.fighterId !== 'none' &&
      FIGHTERS.some((f) => f.id === room.botLoadout!.fighterId);
    const excludeIds = [p1.fighterId];
    if (hasForcedRival) excludeIds.push(room.botLoadout.fighterId);
    const botPicks = pickRandomBotPicks(total - 1 - (hasForcedRival ? 1 : 0), excludeIds);
    let botCursor = 0;

    for (let i = 1; i < total; i++) {
      const teamId = Math.floor(i / teamSize) + 1;
      const isAlly = teamId === 1;
      const useForced = hasForcedRival && !isAlly && i === teamSize;
      const pick = useForced ? null : botPicks[botCursor++];
      const fDef = useForced ? getFighterById(room.botLoadout.fighterId) : pick!.fighter;
      const fSkin = useForced
        ? room.botLoadout.skinId && room.botLoadout.skinId !== 'random'
          ? room.botLoadout.skinId
          : pickNonRepeatingBotSkin(fDef)
        : pick!.skinId;
      loadouts.push({
        playerId: `online-bot-${i}`,
        nickname: isAlly ? `Sojusznik ${fDef.name}` : `Bot ${fDef.name}`,
        fighterId: fDef.id,
        skinId: fSkin,
        level: Math.max(1, Math.min(5, room.botLoadout.level)),
        weaponId: 'olowek-hb',
        isBot: true,
        teamId,
      });
    }

    const botDifficulty = normalizeBotDifficulty(room.botDifficulty);
    const mutator = normalizeMutatorChoice(room.mutator);
    const diffSpec = getBotDifficultySpec(botDifficulty);
    room.humanSlots.set(p1.playerId, 1);
    room.inputs = loadouts.map(() => emptyInput());
    room.state = createMatchState(loadouts, room.mapId, teamMode, botDifficulty, mutator);

    sendJson(s1.ws, { type: 'match:start', roomId: room.id, code: room.code, yourSlot: 1, state: room.state });
    notifyFollowersOf(p1.playerId);

    let lastBotTickAt = Date.now();
    room.interval = setInterval(() => {
      if (!room.state) return;
      const now = Date.now();
      const dtMs = Math.max(16, Math.min(50, now - lastBotTickAt));
      lastBotTickAt = now;
      for (let i = 1; i < room.state.fighters.length; i++) {
        room.inputs[i] = computeBotInput(room.state.fighters[i], room.state);
      }
      stepMatchState(room.state, room.inputs, dtMs);
      const sess1 = sessions.get(room.p1Id);
      const playerF = room.state.fighters[0];
      const teamAliveOrDying = room.state.fighters.some(
        (f) => f.teamId === 1 && (f.hp > 0 || f.dyingMs > 0)
      );
      const anyDying = room.state.fighters.some((f) => f.hp <= 0 && f.dyingMs > 0);

      const aliveTeams = new Set(room.state.fighters.filter((f) => f.hp > 0).map((f) => f.teamId));

      if (sess1) {
        const isDone = (room.state.status === 'finished' && !anyDying) || !teamAliveOrDying || (room.state.countdownMs <= 0 && aliveTeams.size <= 1 && !anyDying);
        sendJson(sess1.ws, { type: 'match:state', roomId: room.id, state: room.state }, isDone ? undefined : 65536);
      }

      if ((room.state.status === 'finished' && !anyDying) || !teamAliveOrDying || (room.state.countdownMs <= 0 && aliveTeams.size <= 1 && !anyDying)) {
        if (room.state.status !== 'finished') room.state.status = 'finished';
        if (!room.state.winnerTeamId) {
          const aliveWinner = room.state.fighters.find((f) => f.hp > 0) || room.state.fighters[0];
          if (aliveWinner) {
            room.state.winnerSlot = aliveWinner.slot;
            room.state.winnerTeamId = aliveWinner.teamId;
          }
        }
        if (sess1) sendJson(sess1.ws, { type: 'match:state', roomId: room.id, state: room.state });
        const won = room.state.winnerTeamId === 1;
        const place = won ? 1 : playerF.placement || room.state.aliveCount + 1;
        if (won) {
          p1.wins += 1;
          scheduleSaveProfiles();
        }
        const baseCoins = won ? 75 + playerF.kills * 8 : place <= 3 ? 45 : 25;
        const rewardCoins =
          Math.max(10, Math.round(baseCoins * diffSpec.coinMultiplier)) + (playerF.bonusCoins || 0);
        if (sess1) {
          sendJson(sess1.ws, {
            type: 'match:over',
            roomId: room.id,
            won,
            winnerSlot: won ? 1 : room.state.winnerSlot || 2,
            winnerTeamId: room.state.winnerTeamId,
            rewardCoins,
            damageDealt: playerF.damageDealt,
            placement: place,
            totalFighters: room.state.fighters.length,
          });
          sess1.roomId = null;
        }
        cleanupRoom(room.id);
        notifyFollowersOf(room.p1Id);
      }
    }, 33);
    return;
  }

  if (!room.p2Id) return;
  const p2 = profiles.get(room.p2Id);
  const s2 = sessions.get(room.p2Id);
  if (!p2 || !s2) return;

  s1.roomId = room.id;
  s2.roomId = room.id;
  removeFromQueue(room.p1Id);
  removeFromQueue(room.p2Id);

  room.humanSlots.set(p1.playerId, 1);
  room.humanSlots.set(p2.playerId, 2);
  room.inputs = [emptyInput(), emptyInput()];
  room.state = createMatchState(
    [
      {
        playerId: p1.playerId,
        nickname: p1.nickname,
        fighterId: p1.fighterId,
        skinId: p1.skinId,
        level: p1.level,
        weaponId: p1.weaponId,
        isBot: false,
        teamId: 1,
      },
      {
        playerId: p2.playerId,
        nickname: p2.nickname,
        fighterId: p2.fighterId,
        skinId: p2.skinId,
        level: p2.level,
        weaponId: p2.weaponId,
        isBot: false,
        teamId: 2,
      },
    ],
    room.mapId,
    'solo'
  );

  sendJson(s1.ws, { type: 'match:start', roomId: room.id, code: room.code, yourSlot: 1, state: room.state });
  sendJson(s2.ws, { type: 'match:start', roomId: room.id, code: room.code, yourSlot: 2, state: room.state });

  notifyFollowersOf(p1.playerId);
  notifyFollowersOf(p2.playerId);

  let lastPvpTickAt = Date.now();
  room.interval = setInterval(() => {
    if (!room.state) return;
    const now = Date.now();
    const dtMs = Math.max(16, Math.min(50, now - lastPvpTickAt));
    lastPvpTickAt = now;
    stepMatchState(room.state, room.inputs, dtMs);

    const sess1 = sessions.get(room.p1Id);
    const sess2 = room.p2Id ? sessions.get(room.p2Id) : undefined;

    const packet = JSON.stringify({ type: 'match:state', roomId: room.id, state: room.state });
    if (sess1) sendRaw(sess1.ws, packet, 65536);
    if (sess2) sendRaw(sess2.ws, packet, 65536);

    const anyDying = room.state.fighters.some((f) => f.hp <= 0 && f.dyingMs > 0);
    const pvpAliveTeams = new Set(room.state.fighters.filter((f) => f.hp > 0).map((f) => f.teamId));
    if ((room.state.status === 'finished' && !anyDying) || (room.state.countdownMs <= 0 && pvpAliveTeams.size <= 1 && !anyDying)) {
      if (room.state.status !== 'finished') room.state.status = 'finished';
      if (!room.state.winnerTeamId) {
        const aliveWinner = room.state.fighters.find((f) => f.hp > 0) || room.state.fighters[0];
        if (aliveWinner) {
          room.state.winnerSlot = aliveWinner.slot;
          room.state.winnerTeamId = aliveWinner.teamId;
        }
      }
      const finalPvp = JSON.stringify({ type: 'match:state', roomId: room.id, state: room.state });
      if (sess1) sendRaw(sess1.ws, finalPvp);
      if (sess2) sendRaw(sess2.ws, finalPvp);
      const winnerSlot = room.state.winnerSlot || 1;
      const winnerId = winnerSlot === 1 ? room.p1Id : room.p2Id;
      if (winnerId) {
        const wp = profiles.get(winnerId);
        if (wp) {
          wp.wins += 1;
          scheduleSaveProfiles();
        }
      }
      if (sess1) {
        sendJson(sess1.ws, {
          type: 'match:over',
          roomId: room.id,
          won: winnerSlot === 1,
          winnerSlot,
          winnerTeamId: room.state.winnerTeamId,
          rewardCoins: (winnerSlot === 1 ? 95 : 40) + (room.state.fighters[0].bonusCoins || 0),
          damageDealt: room.state.fighters[0].damageDealt,
          placement: winnerSlot === 1 ? 1 : 2,
          totalFighters: 2,
        });
        sess1.roomId = null;
      }
      if (sess2) {
        sendJson(sess2.ws, {
          type: 'match:over',
          roomId: room.id,
          won: winnerSlot === 2,
          winnerSlot,
          winnerTeamId: room.state.winnerTeamId,
          rewardCoins: (winnerSlot === 2 ? 95 : 40) + (room.state.fighters[1].bonusCoins || 0),
          damageDealt: room.state.fighters[1].damageDealt,
          placement: winnerSlot === 2 ? 1 : 2,
          totalFighters: 2,
        });
        sess2.roomId = null;
      }
      cleanupRoom(room.id);
      notifyFollowersOf(room.p1Id);
      if (room.p2Id) notifyFollowersOf(room.p2Id);
    }
  }, 33);
}

function cleanupRoom(roomId: string): void {
  const room = rooms.get(roomId);
  if (!room) return;
  if (room.interval) {
    clearInterval(room.interval);
    room.interval = null;
  }
  for (const pid of room.humanSlots.keys()) {
    const s = sessions.get(pid);
    if (s && s.roomId === roomId) s.roomId = null;
  }
  const s1 = sessions.get(room.p1Id);
  if (s1 && s1.roomId === roomId) s1.roomId = null;
  if (room.p2Id) {
    const s2 = sessions.get(room.p2Id);
    if (s2 && s2.roomId === roomId) s2.roomId = null;
  }
  rooms.delete(roomId);
}

function forfeitRoom(leaverId: string): void {
  const session = sessions.get(leaverId);
  if (!session || !session.roomId) return;
  const room = rooms.get(session.roomId);
  if (!room) {
    session.roomId = null;
    return;
  }

  if (room.isBotMatch) {
    session.roomId = null;
    cleanupRoom(room.id);
    notifyFollowersOf(leaverId);
    return;
  }

  if (room.isSquadMatch) {
    const slot = room.humanSlots.get(leaverId);
    if (slot) room.humanSlots.delete(leaverId);
    session.roomId = null;
    if (room.humanSlots.size === 0) {
      cleanupRoom(room.id);
    }
    notifyFollowersOf(leaverId);
    return;
  }

  const otherId = room.p1Id === leaverId ? room.p2Id : room.p1Id;
  const otherSession = otherId ? sessions.get(otherId) : undefined;
  const winnerSlot: 1 | 2 = room.p1Id === leaverId ? 2 : 1;

  if (otherSession && room.state) {
    const winnerProfile = otherId ? profiles.get(otherId) : undefined;
    if (winnerProfile) {
      winnerProfile.wins += 1;
      scheduleSaveProfiles();
    }
    const winnerFighter = room.state.fighters[winnerSlot - 1];
    sendJson(otherSession.ws, {
      type: 'match:over',
      roomId: room.id,
      won: true,
      winnerSlot,
      winnerTeamId: winnerSlot,
      rewardCoins: 75,
      damageDealt: winnerFighter?.damageDealt || 0,
      placement: 1,
      totalFighters: 2,
      reason: 'Przeciwnik opuścił zeszyt — wygrana walkowerem!',
    });
    otherSession.roomId = null;
  }

  session.roomId = null;
  cleanupRoom(room.id);
  notifyFollowersOf(leaverId);
  if (otherId) notifyFollowersOf(otherId);
}

function randomCode(len: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

async function startServer() {
  await loadAccountsStoreFromSupabase();
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  app.get('/favicon.ico', (_req, res) => {
    res.status(204).end();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      onlinePlayers: sessions.size,
      activeRooms: rooms.size,
      activeSquads: squads.size,
      storage: supabaseStatus,
      accountsCount: accounts.size,
      ...(supabaseLastError ? { storageError: supabaseLastError } : {}),
      ...(supabaseLastErrorCode ? { storageErrorCode: supabaseLastErrorCode } : {}),
    });
  });

  app.get('/api/auth/status', (_req, res) => {
    res.json({
      adminSetupRequired: isAdminSetupRequired(),
      announcement: serverConfig.announcement,
      doubleCoinsEvent: serverConfig.doubleCoinsEvent,
      skinDropMultiplier: serverConfig.skinDropMultiplier,
      maintenanceMode: serverConfig.maintenanceMode,
    });
  });

  app.post('/api/auth/claim-admin', async (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip, 'claim', 10, 60_000)) {
      res.status(429).json({ error: 'Zbyt wiele prób. Spróbuj za minutę.' });
      return;
    }
    if (!isAdminSetupRequired()) {
      res.status(409).json({ error: 'Konto administratora jest już skonfigurowane.' });
      return;
    }
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!USERNAME_RE.test(username)) {
      res.status(400).json({ error: 'Nazwa konta: 3–24 znaki (litery, cyfry, ., _, -).' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Hasło musi mieć od 6 do 128 znaków.' });
      return;
    }
    const usernameLower = username.toLowerCase();
    if (accounts.has(usernameLower)) {
      res.status(409).json({ error: 'Ta nazwa konta jest już zajęta.' });
      return;
    }
    const passwordHash = await hashPasswordAsync(password);
    const now = Date.now();
    const playerId = `adm-${crypto.randomBytes(6).toString('hex')}`;
    const initialSave = sanitizeSavePayload(req.body?.initialSave, playerId, username);
    const adminAcc: AccountRecord = {
      username,
      usernameLower,
      passwordHash,
      isAdmin: true,
      banned: false,
      playerId,
      save: initialSave,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    };
    if (!adminAcc.save) {
      ensureSaveObject(adminAcc);
    }
    accounts.set(usernameLower, adminAcc);
    persistAccount(adminAcc);
    const token = createAuthSession(usernameLower);
    res.status(201).json({
      token,
      user: { username: adminAcc.username, isAdmin: true, playerId: adminAcc.playerId },
      save: adminAcc.save,
    });
  });

  app.post('/api/auth/register', async (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip, 'register', 12, 60_000)) {
      res.status(429).json({ error: 'Zbyt wiele prób rejestracji. Odczekaj chwilę.' });
      return;
    }
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!USERNAME_RE.test(username)) {
      res.status(400).json({ error: 'Nazwa konta: 3–24 znaki (litery, cyfry, ., _, -).' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Hasło musi mieć od 6 do 128 znaków.' });
      return;
    }
    const usernameLower = username.toLowerCase();
    const envAdmin = getEnvAdminCredentials();
    if (envAdmin && usernameLower === envAdmin.username.toLowerCase()) {
      res.status(409).json({ error: 'Ta nazwa konta jest zarezerwowana.' });
      return;
    }
    if (accounts.has(usernameLower)) {
      res.status(409).json({ error: 'Konto o takiej nazwie już istnieje.' });
      return;
    }
    const passwordHash = await hashPasswordAsync(password);
    const now = Date.now();
    const playerId = `p-${crypto.randomBytes(6).toString('hex')}`;
    const initialSave = sanitizeSavePayload(req.body?.initialSave, playerId, username);
    const acc: AccountRecord = {
      username,
      usernameLower,
      passwordHash,
      isAdmin: false,
      banned: false,
      playerId,
      save: initialSave,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    };
    if (!acc.save) {
      ensureSaveObject(acc);
    }
    accounts.set(usernameLower, acc);
    persistAccount(acc);
    const token = createAuthSession(usernameLower);
    res.status(201).json({
      token,
      user: { username: acc.username, isAdmin: acc.isAdmin, playerId: acc.playerId },
      save: acc.save,
    });
  });

  app.post('/api/auth/login', async (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip, 'login', 20, 60_000)) {
      res.status(429).json({ error: 'Zbyt wiele prób logowania. Odczekaj minutę.' });
      return;
    }
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!username || !password) {
      res.status(400).json({ error: 'Podaj nazwę konta i hasło.' });
      return;
    }
    const usernameLower = username.toLowerCase();
    const envAdmin = getEnvAdminCredentials();

    // If ADMIN_USERNAME / ADMIN_PASSWORD are set in Secrets, they take precedence
    if (envAdmin && usernameLower === envAdmin.username.toLowerCase()) {
      if (!timingSafeStringEqual(password, envAdmin.password)) {
        res.status(401).json({ error: 'Nieprawidłowa nazwa konta lub hasło.' });
        return;
      }
      let adminAcc = accounts.get(usernameLower);
      const now = Date.now();
      if (!adminAcc) {
        const passwordHash = await hashPasswordAsync(envAdmin.password);
        adminAcc = {
          username: envAdmin.username,
          usernameLower,
          passwordHash,
          isAdmin: true,
          banned: false,
          playerId: `adm-${crypto.randomBytes(6).toString('hex')}`,
          save: null,
          createdAt: now,
          updatedAt: now,
          lastLoginAt: now,
        };
        ensureSaveObject(adminAcc);
        accounts.set(usernameLower, adminAcc);
      } else {
        adminAcc.isAdmin = true;
        adminAcc.banned = false;
        adminAcc.lastLoginAt = now;
        adminAcc.updatedAt = now;
      }
      persistAccount(adminAcc);
      const token = createAuthSession(usernameLower);
      res.json({
        token,
        user: { username: adminAcc.username, isAdmin: true, playerId: adminAcc.playerId },
        save: adminAcc.save,
      });
      return;
    }

    const acc = accounts.get(usernameLower);
    if (!acc) {
      res.status(401).json({ error: 'Nieprawidłowa nazwa konta lub hasło.' });
      return;
    }
    const ok = await verifyPasswordAsync(password, acc.passwordHash);
    if (!ok) {
      res.status(401).json({ error: 'Nieprawidłowa nazwa konta lub hasło.' });
      return;
    }
    if (acc.banned) {
      res.status(403).json({ error: 'To konto zostało zablokowane przez administratora.' });
      return;
    }
    acc.lastLoginAt = Date.now();
    persistAccount(acc);
    const token = createAuthSession(usernameLower);
    res.json({
      token,
      user: { username: acc.username, isAdmin: acc.isAdmin, playerId: acc.playerId },
      save: acc.save,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      authSessions.delete(authHeader.slice(7).trim());
    }
    res.json({ ok: true });
  });

  app.post('/api/auth/change-password', requireAuth, async (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip, 'change_pw', 12, 60_000)) {
      res.status(429).json({ error: 'Zbyt wiele prób zmiany hasła. Odczekaj minutę.' });
      return;
    }
    const acc = (req as any).authAccount as AccountRecord;
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: 'Podaj obecne oraz nowe hasło.' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'Nowe hasło musi mieć od 6 do 128 znaków.' });
      return;
    }
    const envAdmin = getEnvAdminCredentials();
    if (envAdmin && acc.usernameLower === envAdmin.username.toLowerCase()) {
      res.status(409).json({
        error: 'Hasło tego konta jest ustawione w zmiennych środowiskowych (Secrets: ADMIN_PASSWORD). Zmień je w panelu Secrets.',
      });
      return;
    }
    const ok = await verifyPasswordAsync(currentPassword, acc.passwordHash);
    if (!ok) {
      res.status(401).json({ error: 'Obecne hasło jest nieprawidłowe.' });
      return;
    }
    if (currentPassword === newPassword) {
      res.status(400).json({ error: 'Nowe hasło musi różnić się od obecnego.' });
      return;
    }
    acc.passwordHash = await hashPasswordAsync(newPassword);
    acc.updatedAt = Date.now();
    persistAccount(acc);
    revokeUserSessions(acc.usernameLower);
    const nextToken = createAuthSession(acc.usernameLower);
    res.json({
      ok: true,
      token: nextToken,
      user: { username: acc.username, isAdmin: acc.isAdmin, playerId: acc.playerId },
    });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    const acc = (req as any).authAccount as AccountRecord;
    res.json({
      user: { username: acc.username, isAdmin: acc.isAdmin, playerId: acc.playerId },
      save: acc.save,
    });
  });

  app.put('/api/save', requireAuth, (req, res) => {
    const acc = (req as any).authAccount as AccountRecord;
    const sanitized = sanitizeSavePayload(req.body?.save, acc.playerId);
    if (!sanitized) {
      res.status(400).json({ error: 'Nieprawidłowy format zapisu.' });
      return;
    }
    acc.save = sanitized;
    acc.updatedAt = Date.now();
    persistAccount(acc);
    res.json({ ok: true });
  });

  // ---- Admin API (all routes strictly require server-verified admin Bearer token) ----
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const list = Array.from(accounts.values())
      .map(sanitizeAccountForClient)
      .sort((a, b) => Number(b.isAdmin) - Number(a.isAdmin) || b.lastLoginAt - a.lastLoginAt);
    res.json({
      accounts: list,
      serverConfig,
      stats: {
        totalAccounts: accounts.size,
        onlinePlayers: sessions.size,
        activeRooms: rooms.size,
        activeSquads: squads.size,
      },
    });
  });

  app.post('/api/admin/user/:username/update', requireAdmin, (req, res) => {
    const targetLower = String(req.params.username || '').trim().toLowerCase();
    const target = accounts.get(targetLower);
    if (!target) {
      res.status(404).json({ error: 'Nie znaleziono takiego konta.' });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const save = ensureSaveObject(target);

    if (typeof body.coins === 'number' && Number.isFinite(body.coins)) {
      save.coins = Math.max(0, Math.min(999_999_999, Math.floor(body.coins)));
    }
    if (typeof body.addCoins === 'number' && Number.isFinite(body.addCoins)) {
      save.coins = Math.max(0, Math.min(999_999_999, Math.floor((Number(save.coins) || 0) + body.addCoins)));
    }
    if (typeof body.wins === 'number' && Number.isFinite(body.wins)) {
      save.wins = Math.max(0, Math.min(999_999, Math.floor(body.wins)));
    }
    if (typeof body.addWins === 'number' && Number.isFinite(body.addWins)) {
      save.wins = Math.max(0, Math.min(999_999, Math.floor((Number(save.wins) || 0) + body.addWins)));
    }
    if (typeof body.matchesPlayed === 'number' && Number.isFinite(body.matchesPlayed)) {
      save.matchesPlayed = Math.max(0, Math.min(999_999, Math.floor(body.matchesPlayed)));
    }
    if (typeof body.chestsOpened === 'number' && Number.isFinite(body.chestsOpened)) {
      save.chestsOpened = Math.max(0, Math.min(999_999, Math.floor(body.chestsOpened)));
    }
    if (body.resetStats === true) {
      save.wins = 0;
      save.worenWins = 0;
      save.matchesPlayed = 0;
      save.onlineMatchesPlayed = 0;
      save.totalDamageDealt = 0;
      save.chestsOpened = 0;
    }
    if (body.unlockAll === true) {
      grantUnlockAllOnSave(save);
    }
    if (body.grantAllFighters === true) {
      save.unlockedFighters = FIGHTERS.map((f) => f.id);
      save.unlockedSkins = save.unlockedSkins && typeof save.unlockedSkins === 'object' ? save.unlockedSkins : {};
      save.fighterLevels = save.fighterLevels && typeof save.fighterLevels === 'object' ? save.fighterLevels : {};
      for (const f of FIGHTERS) {
        if (!Array.isArray(save.unlockedSkins[f.id]) || save.unlockedSkins[f.id].length === 0) {
          save.unlockedSkins[f.id] = ['default'];
        }
        if (!save.unlockedSkins[f.id].includes('default')) save.unlockedSkins[f.id].unshift('default');
        if (!save.fighterLevels[f.id]) save.fighterLevels[f.id] = 1;
      }
    }
    if (body.resetFighters === true) {
      save.unlockedFighters = ['woren'];
      save.unlockedSkins = { woren: ['default'] };
      save.equippedSkins = { woren: 'default' };
      save.selectedFighterId = 'woren';
      save.fighterLevels = { woren: 1 };
      save.fighterCrowns = { woren: 0 };
    }
    if (body.grantAllDoublemark === true) {
      const dm = getFighterById('doublemark');
      const curFighters = Array.isArray(save.unlockedFighters) ? [...save.unlockedFighters] : ['woren'];
      if (!curFighters.includes('doublemark')) curFighters.push('doublemark');
      save.unlockedFighters = curFighters;
      save.unlockedSkins = save.unlockedSkins && typeof save.unlockedSkins === 'object' ? save.unlockedSkins : {};
      save.unlockedSkins.doublemark = dm.skins.map((s) => s.id);
    }
    if (typeof body.grantFighterId === 'string' && FIGHTERS.some((f) => f.id === body.grantFighterId)) {
      const fId = body.grantFighterId;
      const curFighters = Array.isArray(save.unlockedFighters) ? [...save.unlockedFighters] : ['woren'];
      if (!curFighters.includes(fId)) curFighters.push(fId);
      save.unlockedFighters = curFighters;
      save.unlockedSkins = save.unlockedSkins && typeof save.unlockedSkins === 'object' ? save.unlockedSkins : {};
      if (!Array.isArray(save.unlockedSkins[fId])) save.unlockedSkins[fId] = ['default'];
      if (!save.unlockedSkins[fId].includes('default')) save.unlockedSkins[fId].unshift('default');
      save.fighterLevels = save.fighterLevels && typeof save.fighterLevels === 'object' ? save.fighterLevels : {};
      if (!save.fighterLevels[fId]) save.fighterLevels[fId] = 1;
    }
    if (typeof body.removeFighterId === 'string' && FIGHTERS.some((f) => f.id === body.removeFighterId)) {
      const fId = body.removeFighterId;
      const curFighters = Array.isArray(save.unlockedFighters) ? save.unlockedFighters.filter((x: string) => x !== fId) : [];
      if (curFighters.length === 0) {
        curFighters.push('woren');
      }
      save.unlockedFighters = curFighters;
      if (save.unlockedSkins && typeof save.unlockedSkins === 'object') {
        if (fId === curFighters[0] && curFighters.length === 1) {
          save.unlockedSkins[fId] = ['default'];
        } else {
          delete save.unlockedSkins[fId];
        }
      }
      if (save.equippedSkins && typeof save.equippedSkins === 'object') {
        if (fId === curFighters[0] && curFighters.length === 1) {
          save.equippedSkins[fId] = 'default';
        } else {
          delete save.equippedSkins[fId];
        }
      }
      if (save.fighterLevels && typeof save.fighterLevels === 'object' && fId !== curFighters[0]) {
        delete save.fighterLevels[fId];
      }
      if (save.fighterCrowns && typeof save.fighterCrowns === 'object' && fId !== curFighters[0]) {
        delete save.fighterCrowns[fId];
      }
      if (save.selectedFighterId === fId || !curFighters.includes(save.selectedFighterId)) {
        save.selectedFighterId = curFighters[0];
      }
    }
    if (body.grantSkin && typeof body.grantSkin === 'object') {
      const fId = String(body.grantSkin.fighterId || '');
      const sId = String(body.grantSkin.skinId || '');
      const fighterDef = FIGHTERS.find((f) => f.id === fId);
      if (fighterDef && fighterDef.skins.some((s) => s.id === sId)) {
        save.unlockedSkins = save.unlockedSkins && typeof save.unlockedSkins === 'object' ? save.unlockedSkins : {};
        const curSkins = Array.isArray(save.unlockedSkins[fId]) ? [...save.unlockedSkins[fId]] : ['default'];
        if (!curSkins.includes(sId)) curSkins.push(sId);
        save.unlockedSkins[fId] = curSkins;
      }
    }
    if (body.removeSkin && typeof body.removeSkin === 'object') {
      const fId = String(body.removeSkin.fighterId || '');
      const sId = String(body.removeSkin.skinId || '');
      if (sId !== 'default' && FIGHTERS.some((f) => f.id === fId)) {
        save.unlockedSkins = save.unlockedSkins && typeof save.unlockedSkins === 'object' ? save.unlockedSkins : {};
        const curSkins = Array.isArray(save.unlockedSkins[fId])
          ? save.unlockedSkins[fId].filter((x: string) => x !== sId)
          : ['default'];
        if (!curSkins.includes('default')) curSkins.unshift('default');
        save.unlockedSkins[fId] = curSkins;
        if (save.equippedSkins && typeof save.equippedSkins === 'object' && save.equippedSkins[fId] === sId) {
          save.equippedSkins[fId] = 'default';
        }
      }
    }
    if (typeof body.grantAllSkinsForFighter === 'string') {
      const fighterDef = FIGHTERS.find((f) => f.id === body.grantAllSkinsForFighter);
      if (fighterDef) {
        save.unlockedSkins = save.unlockedSkins && typeof save.unlockedSkins === 'object' ? save.unlockedSkins : {};
        save.unlockedSkins[fighterDef.id] = fighterDef.skins.map((s) => s.id);
      }
    }
    if (typeof body.removeAllSkinsForFighter === 'string') {
      const fighterDef = FIGHTERS.find((f) => f.id === body.removeAllSkinsForFighter);
      if (fighterDef) {
        save.unlockedSkins = save.unlockedSkins && typeof save.unlockedSkins === 'object' ? save.unlockedSkins : {};
        save.unlockedSkins[fighterDef.id] = ['default'];
        if (save.equippedSkins && typeof save.equippedSkins === 'object') {
          save.equippedSkins[fighterDef.id] = 'default';
        }
      }
    }
    if (typeof body.grantWeaponId === 'string' && WEAPONS.some((w) => w.id === body.grantWeaponId)) {
      const curWeapons = Array.isArray(save.unlockedWeapons) ? [...save.unlockedWeapons] : ['olowek-hb'];
      if (!curWeapons.includes(body.grantWeaponId)) curWeapons.push(body.grantWeaponId);
      save.unlockedWeapons = curWeapons;
    }
    if (typeof body.removeWeaponId === 'string' && WEAPONS.some((w) => w.id === body.removeWeaponId)) {
      const wId = body.removeWeaponId;
      const curWeapons = Array.isArray(save.unlockedWeapons) ? save.unlockedWeapons.filter((x: string) => x !== wId) : [];
      if (curWeapons.length === 0) curWeapons.push('olowek-hb');
      save.unlockedWeapons = curWeapons;
      if (save.equippedWeapons && typeof save.equippedWeapons === 'object') {
        for (const [fId, eq] of Object.entries(save.equippedWeapons)) {
          if (eq === wId) save.equippedWeapons[fId] = curWeapons[0];
        }
      }
    }
    if (body.grantAllWeapons === true) {
      save.unlockedWeapons = WEAPONS.map((w) => w.id);
    }
    if (body.resetWeapons === true) {
      save.unlockedWeapons = ['olowek-hb'];
      save.equippedWeapons = { woren: 'olowek-hb' };
    }
    if (typeof body.grantEmoteId === 'string' && EMOTES.some((e) => e.id === body.grantEmoteId)) {
      const curEmotes = Array.isArray(save.unlockedEmotes) ? [...save.unlockedEmotes] : ['gg-antek'];
      if (!curEmotes.includes(body.grantEmoteId)) curEmotes.push(body.grantEmoteId);
      save.unlockedEmotes = curEmotes;
    }
    if (typeof body.removeEmoteId === 'string' && EMOTES.some((e) => e.id === body.removeEmoteId)) {
      const eId = body.removeEmoteId;
      const curEmotes = Array.isArray(save.unlockedEmotes) ? save.unlockedEmotes.filter((x: string) => x !== eId) : [];
      if (curEmotes.length === 0) curEmotes.push('gg-antek');
      save.unlockedEmotes = curEmotes;
      if (save.equippedEmoteId === eId) save.equippedEmoteId = curEmotes[0];
    }
    if (body.grantAllEmotes === true) {
      save.unlockedEmotes = EMOTES.map((e) => e.id);
    }
    if (body.resetEmotes === true) {
      save.unlockedEmotes = ['gg-antek'];
      save.equippedEmoteId = 'gg-antek';
    }
    if (body.setFighterLevel && typeof body.setFighterLevel === 'object') {
      const fId = String(body.setFighterLevel.fighterId || '');
      const lvl = Number(body.setFighterLevel.level);
      if (FIGHTERS.some((f) => f.id === fId) && Number.isFinite(lvl)) {
        save.fighterLevels = save.fighterLevels && typeof save.fighterLevels === 'object' ? save.fighterLevels : {};
        save.fighterLevels[fId] = Math.max(1, Math.min(10, Math.floor(lvl)));
      }
    }
    if (body.maxLevels === true) {
      save.fighterLevels = save.fighterLevels && typeof save.fighterLevels === 'object' ? save.fighterLevels : {};
      for (const f of FIGHTERS) {
        save.fighterLevels[f.id] = 10;
      }
    }
    if (body.resetLevels === true) {
      save.fighterLevels = {};
      for (const f of FIGHTERS) {
        save.fighterLevels[f.id] = 1;
      }
    }
    if (body.setFighterCrowns && typeof body.setFighterCrowns === 'object') {
      const fId = String(body.setFighterCrowns.fighterId || '');
      const cr = Number(body.setFighterCrowns.crowns);
      if (FIGHTERS.some((f) => f.id === fId) && Number.isFinite(cr)) {
        save.fighterCrowns = save.fighterCrowns && typeof save.fighterCrowns === 'object' ? save.fighterCrowns : {};
        save.fighterCrowns[fId] = Math.max(0, Math.min(99_999, Math.floor(cr)));
      }
    }
    if (typeof body.setCrowns === 'number' && Number.isFinite(body.setCrowns)) {
      const val = Math.max(0, Math.min(99_999, Math.floor(body.setCrowns)));
      save.fighterCrowns = save.fighterCrowns && typeof save.fighterCrowns === 'object' ? save.fighterCrowns : {};
      const sel = typeof save.selectedFighterId === 'string' ? save.selectedFighterId : 'woren';
      save.fighterCrowns[sel] = val;
    }
    if (typeof body.setAllCrowns === 'number' && Number.isFinite(body.setAllCrowns)) {
      const val = Math.max(0, Math.min(99_999, Math.floor(body.setAllCrowns)));
      save.fighterCrowns = {};
      for (const f of FIGHTERS) {
        save.fighterCrowns[f.id] = val;
      }
    }
    if (typeof body.doubleCoinMatches === 'number' && Number.isFinite(body.doubleCoinMatches)) {
      save.doubleCoinMatches = Math.max(0, Math.min(9999, Math.floor(body.doubleCoinMatches)));
    }
    if (typeof body.crownShieldMatches === 'number' && Number.isFinite(body.crownShieldMatches)) {
      save.crownShieldMatches = Math.max(0, Math.min(9999, Math.floor(body.crownShieldMatches)));
    }
    if (body.resetDaily === true) {
      delete save.daily;
    }
    if (body.resetWeekly === true) {
      delete save.weekly;
    }
    if (body.resetPass === true) {
      save.claimedPassTiers = [];
    }
    if (body.resetAccountSave === true) {
      const keptNickname = typeof save.nickname === 'string' ? save.nickname : target.username;
      const keptFriendCode = typeof save.friendCode === 'string' ? save.friendCode : `ANTEK-${randomCode(4)}`;
      const keptFriendIds = Array.isArray(save.friendIds) ? save.friendIds : [];
      target.save = {
        playerId: target.playerId,
        nickname: keptNickname,
        friendCode: keptFriendCode,
        coins: 0,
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
        friendIds: keptFriendIds,
        claimedQuests: [],
        repeatableWinProgress: 0,
      };
    }
    if (typeof body.banned === 'boolean' && !target.isAdmin) {
      target.banned = body.banned;
      if (target.banned) {
        revokeUserSessions(target.usernameLower);
      }
    }
    target.updatedAt = Date.now();
    persistAccount(target);
    res.json({
      ok: true,
      account: sanitizeAccountForClient(target),
      save: target.save,
    });
  });

  app.delete('/api/admin/user/:username', requireAdmin, (req, res) => {
    const targetLower = String(req.params.username || '').trim().toLowerCase();
    const target = accounts.get(targetLower);
    if (!target) {
      res.status(404).json({ error: 'Nie znaleziono takiego konta.' });
      return;
    }
    if (target.isAdmin) {
      res.status(400).json({ error: 'Nie można usunąć konta administratora.' });
      return;
    }
    revokeUserSessions(targetLower);
    accounts.delete(targetLower);
    persistDeleteAccount(targetLower);
    res.json({ ok: true });
  });

  app.post('/api/admin/config', requireAdmin, (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (typeof body.announcement === 'string') {
      serverConfig.announcement = body.announcement.trim().slice(0, 200);
    }
    if (typeof body.doubleCoinsEvent === 'boolean') {
      serverConfig.doubleCoinsEvent = body.doubleCoinsEvent;
    }
    if (typeof body.skinDropMultiplier === 'number' && Number.isFinite(body.skinDropMultiplier)) {
      serverConfig.skinDropMultiplier = Math.max(0.5, Math.min(5, body.skinDropMultiplier));
    }
    if (typeof body.maintenanceMode === 'boolean') {
      serverConfig.maintenanceMode = body.maintenanceMode;
    }
    persistServerConfig();
    res.json({ ok: true, serverConfig });
  });

  const server = http.createServer(app);
  server.requestTimeout = 0;
  server.keepAliveTimeout = 61_000;
  server.headersTimeout = 65_000;

  const wss = new WebSocketServer({
    noServer: true,
    perMessageDeflate: false,
    maxPayload: 256 * 1024,
  });
  wss.on('error', () => {});

  server.on('upgrade', (req, socket, head) => {
    socket.on('error', () => {});
    const pathname = (req.url || '').split('?')[0];
    if (pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
      return;
    }
    try {
      socket.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
    } catch {
      // Ignore write error on closing socket
    }
    socket.destroy();
  });

  const lastSeenBySocket = new WeakMap<WebSocket, number>();
  const heartbeatTimer = setInterval(() => {
    const now = Date.now();
    for (const client of wss.clients) {
      const lastSeen = lastSeenBySocket.get(client) ?? now;
      if (now - lastSeen > HEARTBEAT_TIMEOUT_MS) {
        try {
          client.terminate();
        } catch {
          // Ignore termination error
        }
        continue;
      }
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.ping();
        } catch {
          // Ignore ping error on closing socket
        }
      }
    }
  }, HEARTBEAT_INTERVAL_MS);
  wss.on('close', () => {
    clearInterval(heartbeatTimer);
  });

  wss.on('connection', (ws) => {
    let currentPlayerId: string | null = null;
    lastSeenBySocket.set(ws, Date.now());

    ws.on('pong', () => {
      lastSeenBySocket.set(ws, Date.now());
    });
    ws.on('error', () => {});

    ws.on('message', (raw) => {
      lastSeenBySocket.set(ws, Date.now());
      let msg: any;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'ping') {
        sendJson(ws, { type: 'pong', t: typeof msg.t === 'number' ? msg.t : Date.now() });
        return;
      }

      if (msg.type === 'hello') {
        const playerId = String(msg.playerId || '').slice(0, 48);
        if (!playerId) return;
        currentPlayerId = playerId;

        const pending = pendingDisconnects.get(playerId);
        if (pending) {
          clearTimeout(pending);
          pendingDisconnects.delete(playerId);
        }

        const existing = profiles.get(playerId);
        const profile: StoredProfile = {
          playerId,
          nickname: String(msg.nickname || existing?.nickname || 'Gracz').slice(0, 20),
          friendCode: String(msg.friendCode || existing?.friendCode || `ANTEK-${randomCode(4)}`).slice(0, 16),
          fighterId: String(msg.fighterId || existing?.fighterId || 'woren'),
          skinId: String(msg.skinId || existing?.skinId || 'default'),
          level: Number(msg.level || existing?.level || 1),
          weaponId: String(msg.weaponId || existing?.weaponId || 'olowek-hb'),
          wins: existing?.wins || 0,
          updatedAt: Date.now(),
        };
        profiles.set(playerId, profile);
        scheduleSaveProfiles();

        const prev = sessions.get(playerId);
        const keptRoomId = prev?.roomId && rooms.has(prev.roomId) ? prev.roomId : null;
        const keptSquadId = prev?.squadId && squads.has(prev.squadId) ? prev.squadId : null;

        const friendSet = new Set<string>(Array.isArray(msg.friendIds) ? msg.friendIds.map(String) : []);
        sessions.set(playerId, {
          ws,
          playerId,
          friendIds: friendSet,
          roomId: keptRoomId,
          squadId: keptSquadId,
        });

        if (prev && prev.ws !== ws) {
          try {
            if (prev.ws.readyState === WebSocket.OPEN || prev.ws.readyState === WebSocket.CONNECTING) {
              prev.ws.close(4001, 'replaced');
            }
          } catch {
            // Ignore close failure on stale socket
          }
        }

        const keptRoom = keptRoomId ? rooms.get(keptRoomId) : undefined;
        const keptSquad = keptSquadId ? squads.get(keptSquadId) : undefined;
        const waitingRoomCode =
          keptRoom && !keptRoom.state && !keptRoom.isBotMatch && !keptRoom.isSquadMatch
            ? keptRoom.code
            : null;

        sendJson(ws, {
          type: 'welcome',
          profile,
          onlineCount: sessions.size,
          hasSquad: Boolean(keptSquad),
          inQueue: queue.includes(playerId),
          roomCode: waitingRoomCode,
        });
        if (keptSquad) {
          sendJson(ws, {
            type: 'squad:update',
            squad: {
              id: keptSquad.id,
              code: keptSquad.code,
              leaderId: keptSquad.leaderId,
              teamMode: keptSquad.teamMode,
              mapId: keptSquad.mapId,
              members: keptSquad.members,
            },
          });
        }
        if (keptRoom?.state) {
          const yourSlot =
            keptRoom.humanSlots.get(playerId) ||
            (keptRoom.p1Id === playerId ? 1 : keptRoom.p2Id === playerId ? 2 : 1);
          sendJson(ws, {
            type: 'match:rejoin',
            roomId: keptRoom.id,
            code: keptRoom.code,
            yourSlot,
            state: keptRoom.state,
          });
        }
        pushFriendsStatus(playerId);
        notifyFollowersOf(playerId);
        broadcastOnlineCount();
        return;
      }

      if (!currentPlayerId) return;
      const session = sessions.get(currentPlayerId);
      const profile = profiles.get(currentPlayerId);
      if (!session || !profile || session.ws !== ws) return;

      if (msg.type === 'profile:update') {
        if (typeof msg.nickname === 'string' && msg.nickname.trim()) {
          profile.nickname = msg.nickname.trim().slice(0, 20);
        }
        if (typeof msg.fighterId === 'string') profile.fighterId = msg.fighterId;
        if (typeof msg.skinId === 'string') profile.skinId = msg.skinId;
        if (typeof msg.level === 'number') profile.level = Math.max(1, Math.min(10, msg.level));
        if (typeof msg.weaponId === 'string') profile.weaponId = msg.weaponId;
        profile.updatedAt = Date.now();
        scheduleSaveProfiles();
        notifyFollowersOf(currentPlayerId);

        if (session.squadId) {
          const sq = squads.get(session.squadId);
          if (sq) {
            const member = sq.members.find((m) => m.playerId === currentPlayerId);
            if (member) {
              member.nickname = profile.nickname;
              member.fighterId = profile.fighterId;
              member.skinId = profile.skinId;
              member.level = profile.level;
              member.weaponId = profile.weaponId;
              broadcastSquad(sq);
            }
          }
        }
        return;
      }

      // ========================
      // SQUAD LOBBY HANDLERS
      // ========================
      if (msg.type === 'squad:create') {
        if (session.roomId) return;
        leaveSquad(currentPlayerId);
        const mode: TeamMode =
          msg.teamMode === 'trio' ? 'trio' : msg.teamMode === 'duo' ? 'duo' : 'duo';
        const mapId = ARENA_MAPS.some((m) => m.id === msg.mapId)
          ? (msg.mapId as ArenaMapDefinition['id'])
          : ARENA_MAPS[0].id;
        const sqId = `sq-${Date.now()}-${randomCode(4)}`;
        const sq: SquadLobby = {
          id: sqId,
          code: randomCode(5),
          leaderId: currentPlayerId,
          teamMode: mode,
          mapId,
          members: [
            {
              kind: 'human',
              playerId: profile.playerId,
              nickname: profile.nickname,
              fighterId: profile.fighterId,
              skinId: profile.skinId,
              level: profile.level,
              weaponId: profile.weaponId,
            },
          ],
        };
        squads.set(sqId, sq);
        session.squadId = sqId;
        broadcastSquad(sq);
        return;
      }

      if (msg.type === 'squad:join') {
        if (session.roomId) return;
        const code = String(msg.code || '').trim().toUpperCase();
        const sq = Array.from(squads.values()).find((s) => s.code === code);
        if (!sq) {
          sendJson(ws, { type: 'toast', level: 'error', message: 'Nie znaleziono drużyny o tym kodzie.' });
          return;
        }
        if (sq.members.some((m) => m.playerId === currentPlayerId)) {
          broadcastSquad(sq);
          return;
        }
        if (sq.members.length >= 3) {
          sendJson(ws, { type: 'toast', level: 'error', message: 'Drużyna jest już pełna (maks. 3 osoby)!' });
          return;
        }
        leaveSquad(currentPlayerId);
        sq.members.push({
          kind: 'human',
          playerId: profile.playerId,
          nickname: profile.nickname,
          fighterId: profile.fighterId,
          skinId: profile.skinId,
          level: profile.level,
          weaponId: profile.weaponId,
        });
        if (sq.members.length === 2 && sq.teamMode === 'solo') sq.teamMode = 'duo';
        if (sq.members.length === 3) sq.teamMode = 'trio';
        session.squadId = sq.id;
        broadcastSquad(sq);
        return;
      }

      if (msg.type === 'squad:invite_friend') {
        const targetId = String(msg.targetPlayerId || '');
        const targetSess = sessions.get(targetId);
        if (!targetSess) {
          sendJson(ws, { type: 'toast', level: 'error', message: 'Znajomy jest obecnie offline.' });
          return;
        }
        if (targetSess.roomId) {
          sendJson(ws, { type: 'toast', level: 'error', message: 'Znajomy jest w trakcie innej bitwy.' });
          return;
        }
        let sq = session.squadId ? squads.get(session.squadId) : undefined;
        if (!sq) {
          const sqId = `sq-${Date.now()}-${randomCode(4)}`;
          sq = {
            id: sqId,
            code: randomCode(5),
            leaderId: currentPlayerId,
            teamMode: 'duo',
            mapId: ARENA_MAPS[0].id,
            members: [
              {
                kind: 'human',
                playerId: profile.playerId,
                nickname: profile.nickname,
                fighterId: profile.fighterId,
                skinId: profile.skinId,
                level: profile.level,
                weaponId: profile.weaponId,
              },
            ],
          };
          squads.set(sqId, sq);
          session.squadId = sqId;
          broadcastSquad(sq);
        }
        sendJson(targetSess.ws, {
          type: 'squad:incoming_invite',
          squadId: sq.id,
          code: sq.code,
          teamMode: sq.teamMode,
          fromPlayer: getFriendView(currentPlayerId),
        });
        sendJson(ws, {
          type: 'toast',
          level: 'info',
          message: `Wysłano zaproszenie do drużyny dla ${profiles.get(targetId)?.nickname || 'znajomego'}!`,
        });
        return;
      }

      if (msg.type === 'squad:accept_invite') {
        const sq = squads.get(String(msg.squadId || ''));
        if (!msg.accepted) return;
        if (!sq) {
          sendJson(ws, { type: 'toast', level: 'error', message: 'Lobby drużyny już nie istnieje.' });
          return;
        }
        if (sq.members.length >= 3) {
          sendJson(ws, { type: 'toast', level: 'error', message: 'Drużyna jest już pełna.' });
          return;
        }
        leaveSquad(currentPlayerId);
        sq.members.push({
          kind: 'human',
          playerId: profile.playerId,
          nickname: profile.nickname,
          fighterId: profile.fighterId,
          skinId: profile.skinId,
          level: profile.level,
          weaponId: profile.weaponId,
        });
        if (sq.members.length === 2 && sq.teamMode === 'solo') sq.teamMode = 'duo';
        if (sq.members.length === 3) sq.teamMode = 'trio';
        session.squadId = sq.id;
        broadcastSquad(sq);
        return;
      }

      if (msg.type === 'squad:add_bot') {
        const sq = session.squadId ? squads.get(session.squadId) : undefined;
        if (!sq || sq.leaderId !== currentPlayerId) return;
        if (sq.members.length >= 3) {
          sendJson(ws, { type: 'toast', level: 'error', message: 'Drużyna ma już maksymalnie 3 osoby.' });
          return;
        }
        const forcedFighter = FIGHTERS.find((f) => f.id === msg.fighterId);
        const pickedBot = forcedFighter
          ? {
              fighter: forcedFighter,
              skinId: pickNonRepeatingBotSkin(forcedFighter),
            }
          : pickRandomBotPicks(
              1,
              sq.members.map((m) => m.fighterId)
            )[0];
        const fDef = pickedBot.fighter;
        const skinId = pickedBot.skinId;
        sq.members.push({
          kind: 'bot',
          playerId: `sq-bot-${Date.now()}-${randomCode(3)}`,
          nickname: `Bot ${fDef.name}`,
          fighterId: fDef.id,
          skinId,
          level: Math.max(1, Math.min(5, profile.level)),
          weaponId: 'olowek-hb',
        });
        if (sq.members.length === 2 && sq.teamMode === 'solo') sq.teamMode = 'duo';
        if (sq.members.length === 3) sq.teamMode = 'trio';
        broadcastSquad(sq);
        return;
      }

      if (msg.type === 'squad:remove_member') {
        const sq = session.squadId ? squads.get(session.squadId) : undefined;
        if (!sq || sq.leaderId !== currentPlayerId) return;
        const targetId = String(msg.targetPlayerId || '');
        if (targetId === currentPlayerId) return;
        const target = sq.members.find((m) => m.playerId === targetId);
        if (!target) return;
        if (target.kind === 'human') {
          leaveSquad(targetId);
        } else {
          sq.members = sq.members.filter((m) => m.playerId !== targetId);
          broadcastSquad(sq);
        }
        return;
      }

      if (msg.type === 'squad:set_config') {
        const sq = session.squadId ? squads.get(session.squadId) : undefined;
        if (!sq || sq.leaderId !== currentPlayerId) return;
        if (msg.teamMode === 'solo' || msg.teamMode === 'duo' || msg.teamMode === 'trio') {
          sq.teamMode = msg.teamMode;
          const cap = sq.teamMode === 'trio' ? 3 : sq.teamMode === 'duo' ? 2 : 1;
          while (sq.members.length > cap) {
            const botIdx = sq.members.findIndex((m) => m.kind === 'bot');
            if (botIdx !== -1) {
              sq.members.splice(botIdx, 1);
            } else {
              break;
            }
          }
          if (sq.members.length > cap) {
            sq.teamMode = sq.members.length >= 3 ? 'trio' : 'duo';
          }
        }
        if (ARENA_MAPS.some((m) => m.id === msg.mapId)) {
          sq.mapId = msg.mapId as ArenaMapDefinition['id'];
        }
        broadcastSquad(sq);
        return;
      }

      if (msg.type === 'squad:leave') {
        leaveSquad(currentPlayerId);
        return;
      }

      if (msg.type === 'squad:start') {
        const sq = session.squadId ? squads.get(session.squadId) : undefined;
        if (!sq || sq.leaderId !== currentPlayerId) return;
        startSquadMatch(sq, Number(msg.fighterCount) || 6, msg.botDifficulty, msg.mutator);
        return;
      }

      // ========================
      // FRIENDS & ROOMS
      // ========================
      if (msg.type === 'friend:add') {
        const query = String(msg.codeOrName || '').trim().toLowerCase();
        if (!query) return;

        let target: StoredProfile | undefined;
        for (const p of profiles.values()) {
          if (
            p.playerId !== currentPlayerId &&
            (p.friendCode.toLowerCase() === query || p.nickname.toLowerCase() === query)
          ) {
            target = p;
            break;
          }
        }

        if (!target) {
          sendJson(ws, {
            type: 'toast',
            level: 'error',
            message: 'Nie znaleziono gracza. Upewnij się, że znajomy otworzył grę i podał dobry kod.',
          });
          return;
        }

        session.friendIds.add(target.playerId);
        const targetSession = sessions.get(target.playerId);
        if (targetSession) {
          targetSession.friendIds.add(currentPlayerId);
          sendJson(targetSession.ws, {
            type: 'friend:added_you',
            friend: getFriendView(currentPlayerId),
          });
          pushFriendsStatus(target.playerId);
        }
        sendJson(ws, {
          type: 'friend:added',
          friend: getFriendView(target.playerId),
        });
        pushFriendsStatus(currentPlayerId);
        return;
      }

      if (msg.type === 'friend:remove') {
        const targetId = String(msg.targetPlayerId || '');
        session.friendIds.delete(targetId);
        pushFriendsStatus(currentPlayerId);
        return;
      }

      if (msg.type === 'friend:challenge') {
        const targetId = String(msg.targetPlayerId || '');
        const targetSession = sessions.get(targetId);
        if (!targetSession) {
          sendJson(ws, { type: 'toast', level: 'error', message: 'Znajomy jest obecnie offline.' });
          return;
        }
        if (targetSession.roomId || session.roomId) {
          sendJson(ws, { type: 'toast', level: 'error', message: 'Jeden z graczy jest już w trakcie walki.' });
          return;
        }
        const challengeId = `ch-${Date.now()}-${randomCode(4)}`;
        challenges.set(challengeId, {
          id: challengeId,
          fromPlayerId: currentPlayerId,
          toPlayerId: targetId,
          createdAt: Date.now(),
        });
        sendJson(targetSession.ws, {
          type: 'challenge:incoming',
          challengeId,
          fromPlayer: getFriendView(currentPlayerId),
        });
        sendJson(ws, {
          type: 'toast',
          level: 'info',
          message: `Wysłano wyzwanie do ${profiles.get(targetId)?.nickname || 'znajomego'}!`,
        });
        return;
      }

      if (msg.type === 'friend:challenge_reply') {
        const challengeId = String(msg.challengeId || '');
        const ch = challenges.get(challengeId);
        if (!ch || ch.toPlayerId !== currentPlayerId) return;
        challenges.delete(challengeId);

        const challenger = sessions.get(ch.fromPlayerId);
        if (!msg.accepted) {
          if (challenger) {
            sendJson(challenger.ws, {
              type: 'toast',
              level: 'info',
              message: `${profile.nickname} odrzucił wyzwanie.`,
            });
          }
          return;
        }

        if (!challenger || challenger.roomId || session.roomId) {
          sendJson(ws, { type: 'toast', level: 'error', message: 'Nie można rozpocząć pojedynku — gracz niedostępny.' });
          return;
        }

        const roomId = `room-${Date.now()}-${randomCode(4)}`;
        const randomMap = ARENA_MAPS[Math.floor(Math.random() * ARENA_MAPS.length)].id;
        const room: PvPRoom = {
          id: roomId,
          code: randomCode(5),
          mapId: randomMap,
          teamMode: 'solo',
          p1Id: ch.fromPlayerId,
          p2Id: currentPlayerId,
          humanSlots: new Map(),
          inputs: [emptyInput(), emptyInput()],
          state: null,
          interval: null,
        };
        rooms.set(roomId, room);
        startRoomMatch(room);
        return;
      }

      if (msg.type === 'queue:join') {
        if (session.roomId) return;
        removeFromQueue(currentPlayerId);
        const partnerId = queue.find((id) => {
          if (id === currentPlayerId) return false;
          const s = sessions.get(id);
          return Boolean(s && s.ws.readyState === WebSocket.OPEN && !s.roomId);
        });
        if (partnerId) {
          removeFromQueue(partnerId);
          const roomId = `room-${Date.now()}-${randomCode(4)}`;
          const randomMap = ARENA_MAPS[Math.floor(Math.random() * ARENA_MAPS.length)].id;
          const room: PvPRoom = {
            id: roomId,
            code: randomCode(5),
            mapId: randomMap,
            teamMode: 'solo',
            p1Id: partnerId,
            p2Id: currentPlayerId,
            humanSlots: new Map(),
            inputs: [emptyInput(), emptyInput()],
            state: null,
            interval: null,
          };
          rooms.set(roomId, room);
          startRoomMatch(room);
        } else {
          queue.push(currentPlayerId);
          sendJson(ws, { type: 'queue:waiting' });
        }
        return;
      }

      if (msg.type === 'queue:leave') {
        removeFromQueue(currentPlayerId);
        sendJson(ws, { type: 'queue:left' });
        return;
      }

      if (msg.type === 'room:create_bot') {
        if (session.roomId) return;
        const roomId = `room-${Date.now()}-${randomCode(4)}`;
        const requestedMap = ARENA_MAPS.some((m) => m.id === msg.mapId)
          ? (msg.mapId as ArenaMapDefinition['id'])
          : ARENA_MAPS[0].id;
        const teamMode: TeamMode =
          msg.teamMode === 'trio' ? 'trio' : msg.teamMode === 'duo' ? 'duo' : 'solo';
        const requestedBot =
          msg.botFighterId && msg.botFighterId !== 'none'
            ? FIGHTERS.find((f) => f.id === msg.botFighterId)
            : undefined;
        const botId = requestedBot ? requestedBot.id : 'none';
        const botSkin = 'random';
        const botCount = Math.max(2, Math.min(10, Number(msg.fighterCount) || 2));
        const botDifficulty = normalizeBotDifficulty(msg.botDifficulty);
        const mutator = normalizeMutatorChoice(msg.mutator);
        const room: PvPRoom = {
          id: roomId,
          code: randomCode(5),
          mapId: requestedMap,
          teamMode,
          isBotMatch: true,
          botCount,
          botDifficulty,
          mutator,
          botLoadout: {
            fighterId: botId,
            skinId: botSkin,
            level: Math.max(1, Math.min(5, profile.level)),
            weaponId: 'olowek-hb',
          },
          p1Id: currentPlayerId,
          p2Id: null,
          humanSlots: new Map(),
          inputs: [emptyInput(), emptyInput()],
          state: null,
          interval: null,
        };
        rooms.set(roomId, room);
        startRoomMatch(room);
        return;
      }

      if (msg.type === 'room:create') {
        if (session.roomId) return;
        const roomId = `room-${Date.now()}-${randomCode(4)}`;
        const code = randomCode(5);
        const requestedMap = ARENA_MAPS.some((m) => m.id === msg.mapId)
          ? (msg.mapId as ArenaMapDefinition['id'])
          : ARENA_MAPS[0].id;
        const room: PvPRoom = {
          id: roomId,
          code,
          mapId: requestedMap,
          teamMode: 'solo',
          p1Id: currentPlayerId,
          p2Id: null,
          humanSlots: new Map(),
          inputs: [emptyInput(), emptyInput()],
          state: null,
          interval: null,
        };
        rooms.set(roomId, room);
        session.roomId = roomId;
        sendJson(ws, { type: 'room:created', roomId, code });
        return;
      }

      if (msg.type === 'room:join') {
        if (session.roomId) return;
        const code = String(msg.code || '').trim().toUpperCase();
        const room = Array.from(rooms.values()).find(
          (r) =>
            !r.isBotMatch &&
            !r.isSquadMatch &&
            r.code === code &&
            r.p2Id === null &&
            r.p1Id !== currentPlayerId
        );
        if (!room) {
          sendJson(ws, { type: 'toast', level: 'error', message: 'Nie znaleziono otwartego pokoju o tym kodzie.' });
          return;
        }
        room.p2Id = currentPlayerId;
        startRoomMatch(room);
        return;
      }

      if (msg.type === 'room:cancel') {
        if (!session.roomId) return;
        const room = rooms.get(session.roomId);
        if (room && room.p2Id === null && !room.isSquadMatch) {
          cleanupRoom(room.id);
          sendJson(ws, { type: 'room:cancelled' });
        } else {
          forfeitRoom(currentPlayerId);
        }
        return;
      }

      if (msg.type === 'match:input') {
        if (!session.roomId) return;
        const room = rooms.get(session.roomId);
        if (!room || !room.state) return;
        const slot = room.humanSlots.get(currentPlayerId);
        const slotIdx = slot
          ? slot - 1
          : room.p1Id === currentPlayerId
            ? 0
            : room.p2Id === currentPlayerId
              ? 1
              : -1;
        if (slotIdx < 0 || slotIdx >= room.inputs.length) return;
        const inp = msg.input || {};
        room.inputs[slotIdx] = {
          moveX: Math.max(-1, Math.min(1, Number(inp.moveX) || 0)),
          moveZ: Math.max(-1, Math.min(1, Number(inp.moveZ) || 0)),
          aimX: typeof inp.aimX === 'number' ? inp.aimX : undefined,
          aimZ: typeof inp.aimZ === 'number' ? inp.aimZ : undefined,
          jump: Boolean(inp.jump),
          dash: Boolean(inp.dash),
          basic: Boolean(inp.basic),
          special: Boolean(inp.special),
          ultimate: Boolean(inp.ultimate),
          emoteId: typeof inp.emoteId === 'string' ? inp.emoteId.slice(0, 32) : null,
          pickPerkIndex:
            typeof inp.pickPerkIndex === 'number' &&
            Number.isInteger(inp.pickPerkIndex) &&
            inp.pickPerkIndex >= 0 &&
            inp.pickPerkIndex <= 2
              ? inp.pickPerkIndex
              : null,
        };
        return;
      }

      if (msg.type === 'match:leave') {
        forfeitRoom(currentPlayerId);
      }
    });

    ws.on('close', () => {
      const pid = currentPlayerId;
      if (!pid) return;
      const sess = sessions.get(pid);
      if (!sess || sess.ws !== ws) return;

      const prevTimer = pendingDisconnects.get(pid);
      if (prevTimer) clearTimeout(prevTimer);

      const timer = setTimeout(() => {
        pendingDisconnects.delete(pid);
        const active = sessions.get(pid);
        if (!active || active.ws !== ws) return;
        removeFromQueue(pid);
        leaveSquad(pid);
        if (active.roomId) {
          const room = rooms.get(active.roomId);
          if (room && room.p2Id === null && !room.isSquadMatch) {
            cleanupRoom(room.id);
          } else {
            forfeitRoom(pid);
          }
        }
        sessions.delete(pid);
        notifyFollowersOf(pid);
        broadcastOnlineCount();
      }, DISCONNECT_GRACE_MS);
      pendingDisconnects.set(pid, timer);
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const transformed = await vite.transformRequest('/@vite/client');
        if (!transformed) return next();
        const code = transformed.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled */'
        );
        res.setHeader('Cache-Control', 'no-cache');
        res.type('application/javascript').send(code);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Server listening on http://localhost:${PORT} (storage=${supabaseStatus}${
        supabaseLastError ? `, error=${supabaseLastError}` : ''
      })`
    );
  });
}

startServer();

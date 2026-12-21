import React, { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  Crown,
  Megaphone,
  RefreshCw,
  Search,
  Server,
  Shield,
  Trash2,
  Unlock,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { EMOTES, FIGHTERS, WEAPONS } from '../shared/gameData';
import { PlayerSaveData } from '../utils/playerStore';

interface AdminAccountRow {
  username: string;
  isAdmin: boolean;
  banned: boolean;
  playerId: string;
  nickname: string;
  coins: number;
  wins: number;
  matchesPlayed: number;
  chestsOpened: number;
  doubleCoinMatches: number;
  crownShieldMatches: number;
  totalCrowns: number;
  unlockedFightersCount: number;
  unlockedSkinsCount: number;
  unlockedFighters: string[];
  unlockedSkins: Record<string, string[]>;
  unlockedWeapons: string[];
  unlockedEmotes: string[];
  fighterLevels: Record<string, number>;
  fighterCrowns: Record<string, number>;
  selectedFighterId: string;
  createdAt: number;
  updatedAt: number;
  lastLoginAt: number;
}

export interface ServerConfigState {
  announcement: string;
  doubleCoinsEvent: boolean;
  skinDropMultiplier: number;
  maintenanceMode: boolean;
}

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  authToken: string;
  currentUsername: string;
  onOwnSaveUpdated: (nextSave: PlayerSaveData) => void;
  onServerConfigUpdated: (cfg: ServerConfigState) => void;
  onToast: (msg: string, level?: 'info' | 'error') => void;
}

type AdminTab = 'players' | 'cheats' | 'server';

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  open,
  onClose,
  authToken,
  currentUsername,
  onOwnSaveUpdated,
  onServerConfigUpdated,
  onToast,
}) => {
  const [tab, setTab] = useState<AdminTab>('players');
  const [accounts, setAccounts] = useState<AdminAccountRow[]>([]);
  const [stats, setStats] = useState({
    totalAccounts: 0,
    onlinePlayers: 0,
    activeRooms: 0,
    activeSquads: 0,
  });
  const [config, setConfig] = useState<ServerConfigState>({
    announcement: '',
    doubleCoinsEvent: false,
    skinDropMultiplier: 1,
    maintenanceMode: false,
  });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<string>(currentUsername);
  const [coinInput, setCoinInput] = useState('50000');
  const [crownInput, setCrownInput] = useState('250');
  const [winsInput, setWinsInput] = useState('10');
  const [doubleCoinInput, setDoubleCoinInput] = useState('10');
  const [shieldInput, setShieldInput] = useState('10');
  const [fighterLevelInput, setFighterLevelInput] = useState('10');
  const [fighterCrownInput, setFighterCrownInput] = useState('250');
  const [grantFighterId, setGrantFighterId] = useState<string>(FIGHTERS[0]?.id || 'woren');
  const [grantSkinId, setGrantSkinId] = useState<string>(FIGHTERS[0]?.skins[1]?.id || 'default');
  const [selectedWeaponId, setSelectedWeaponId] = useState<string>(WEAPONS[0]?.id || 'olowek-hb');
  const [selectedEmoteId, setSelectedEmoteId] = useState<string>(EMOTES[0]?.id || 'gg-antek');
  const [confirmFullReset, setConfirmFullReset] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const onServerConfigUpdatedRef = React.useRef(onServerConfigUpdated);
  onServerConfigUpdatedRef.current = onServerConfigUpdated;
  const onToastRef = React.useRef(onToast);
  onToastRef.current = onToast;
  const wasOpenRef = React.useRef(false);
  const editorRef = React.useRef<HTMLDivElement | null>(null);

  const selectedFighterDef = FIGHTERS.find((f) => f.id === grantFighterId) || FIGHTERS[0];

  useEffect(() => {
    const nonDefault = selectedFighterDef.skins.find((s) => s.id !== 'default') || selectedFighterDef.skins[0];
    setGrantSkinId(nonDefault?.id || 'default');
  }, [grantFighterId, selectedFighterDef]);

  const fetchOverview = useCallback(async () => {
    if (!authToken) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToastRef.current(data?.error || 'Nie udało się pobrać danych panelu admina.', 'error');
        return;
      }
      setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
      if (data.stats) setStats(data.stats);
      if (data.serverConfig) {
        setConfig(data.serverConfig);
        onServerConfigUpdatedRef.current(data.serverConfig);
      }
    } catch {
      onToastRef.current('Brak połączenia z serwerem.', 'error');
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setSelectedUser(currentUsername);
      setConfirmFullReset(false);
      fetchOverview();
    }
    wasOpenRef.current = open;
  }, [open, currentUsername, fetchOverview]);

  const activeTarget = selectedUser || currentUsername;
  const activeAccount = accounts.find(
    (a) => a.username.toLowerCase() === activeTarget.toLowerCase()
  );

  // Sync editor numeric inputs whenever admin switches which account is selected
  useEffect(() => {
    if (!activeAccount) return;
    setCoinInput(String(activeAccount.coins ?? 0));
    setWinsInput(String(activeAccount.wins ?? 0));
    setDoubleCoinInput(String(activeAccount.doubleCoinMatches ?? 0));
    setShieldInput(String(activeAccount.crownShieldMatches ?? 0));
    setFighterLevelInput(String(activeAccount.fighterLevels?.[grantFighterId] ?? 1));
    setFighterCrownInput(String(activeAccount.fighterCrowns?.[grantFighterId] ?? 0));
  }, [activeAccount?.username, grantFighterId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectAccount = (username: string, scrollToEditor = false) => {
    setSelectedUser(username);
    setConfirmFullReset(false);
    if (scrollToEditor) {
      setTimeout(() => {
        editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 30);
    }
  };

  if (!open) return null;

  const updateUser = async (username: string, payload: Record<string, unknown>, successMsg: string) => {
    setBusyAction(true);
    try {
      const res = await fetch(`/api/admin/user/${encodeURIComponent(username)}/update`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast(data?.error || 'Operacja nie powiodła się.', 'error');
        return;
      }
      if (data.account) {
        setAccounts((prev) => prev.map((a) => (a.username === data.account.username ? data.account : a)));
      }
      if (username.toLowerCase() === currentUsername.toLowerCase() && data.save) {
        onOwnSaveUpdated(data.save as PlayerSaveData);
      }
      onToast(successMsg);
    } catch {
      onToast('Błąd sieci podczas aktualizacji konta.', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const deleteUser = async (username: string) => {
    setBusyAction(true);
    try {
      const res = await fetch(`/api/admin/user/${encodeURIComponent(username)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast(data?.error || 'Nie udało się usunąć konta.', 'error');
        return;
      }
      setAccounts((prev) => prev.filter((a) => a.username !== username));
      if (selectedUser === username) setSelectedUser(currentUsername);
      onToast(`Usunięto konto: ${username}`);
    } catch {
      onToast('Błąd sieci podczas usuwania konta.', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const saveConfig = async (nextCfg: Partial<ServerConfigState>) => {
    setBusyAction(true);
    try {
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(nextCfg),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast(data?.error || 'Nie udało się zapisać ustawień serwera.', 'error');
        return;
      }
      if (data.serverConfig) {
        setConfig(data.serverConfig);
        onServerConfigUpdated(data.serverConfig);
      }
      onToast('Zapisano ustawienia serwera!');
    } catch {
      onToast('Błąd połączenia z serwerem.', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const filteredAccounts = accounts.filter((a) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return a.username.toLowerCase().includes(q) || a.nickname.toLowerCase().includes(q);
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Panel Administratora"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-900 text-white border-b-2 border-slate-900 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-300 border-2 border-white flex items-center justify-center text-slate-950">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black leading-tight">Panel Administratora</h2>
              <p className="text-xs text-slate-300">
                Zalogowano jako <span className="text-amber-300 font-bold">{currentUsername}</span> · pełne uprawnienia
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchOverview}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white cursor-pointer"
              title="Odśwież"
              aria-label="Odśwież dane"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-white text-slate-900 hover:bg-slate-200 cursor-pointer"
              aria-label="Zamknij panel admina"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-5 py-3 bg-amber-50 border-b-2 border-slate-900 shrink-0">
          <div className="bg-white border border-slate-900/25 rounded-lg px-3 py-1.5">
            <div className="text-[11px] font-bold text-slate-500">Konta</div>
            <div className="text-base font-black font-mono-nums text-slate-900">{stats.totalAccounts}</div>
          </div>
          <div className="bg-white border border-slate-900/25 rounded-lg px-3 py-1.5">
            <div className="text-[11px] font-bold text-slate-500">Online teraz</div>
            <div className="text-base font-black font-mono-nums text-emerald-700">{stats.onlinePlayers}</div>
          </div>
          <div className="bg-white border border-slate-900/25 rounded-lg px-3 py-1.5">
            <div className="text-[11px] font-bold text-slate-500">Aktywne pokoje</div>
            <div className="text-base font-black font-mono-nums text-blue-700">{stats.activeRooms}</div>
          </div>
          <div className="bg-white border border-slate-900/25 rounded-lg px-3 py-1.5">
            <div className="text-[11px] font-bold text-slate-500">Drużyny</div>
            <div className="text-base font-black font-mono-nums text-slate-900">{stats.activeSquads}</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 px-5 py-2.5 bg-slate-50 border-b-2 border-slate-200 shrink-0">
          {(
            [
              ['players', 'Gracze i edycja', Users],
              ['cheats', 'Szybkie moce', Zap],
              ['server', 'Serwer i eventy', Server],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-xl border-2 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                tab === id
                  ? 'bg-slate-900 text-amber-300 border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {tab === 'players' && (
            <>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Szukaj gracza po nazwie konta lub nicku..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border-2 border-slate-900 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="overflow-x-auto border-2 border-slate-900 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 border-b-2 border-slate-900">
                    <tr>
                      <th className="px-3 py-2.5 font-black">Konto</th>
                      <th className="px-3 py-2.5 font-black">Monety</th>
                      <th className="px-3 py-2.5 font-black">Wygrane</th>
                      <th className="px-3 py-2.5 font-black">Koronki</th>
                      <th className="px-3 py-2.5 font-black">Postacie / Skiny</th>
                      <th className="px-3 py-2.5 font-black text-right">Akcje</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredAccounts.map((acc) => {
                      const isSel = activeTarget.toLowerCase() === acc.username.toLowerCase();
                      return (
                        <tr
                          key={acc.username}
                          onClick={() => handleSelectAccount(acc.username, true)}
                          className={`cursor-pointer transition-colors ${
                            isSel ? 'bg-amber-100' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="px-3 py-2.5 font-bold text-slate-900">
                            <span className="inline-flex items-center gap-1.5">
                              {isSel && (
                                <span className="w-2 h-2 rounded-full bg-blue-700 inline-block shrink-0" />
                              )}
                              <span>{acc.username}</span>
                            </span>
                            {acc.isAdmin && (
                              <span className="ml-1.5 text-[10px] font-black text-emerald-700">(Admin)</span>
                            )}
                            {acc.banned && (
                              <span className="ml-1.5 text-[10px] font-black text-red-700">(Ban)</span>
                            )}
                            <div className="text-[10px] font-medium text-slate-500">Nick: {acc.nickname}</div>
                          </td>
                          <td className="px-3 py-2.5 font-mono-nums font-bold">{acc.coins.toLocaleString('pl-PL')}</td>
                          <td className="px-3 py-2.5 font-mono-nums">{acc.wins}</td>
                          <td className="px-3 py-2.5 font-mono-nums">{acc.totalCrowns}</td>
                          <td className="px-3 py-2.5 font-mono-nums">
                            {acc.unlockedFightersCount}/{FIGHTERS.length} · {acc.unlockedSkinsCount} sk.
                          </td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleSelectAccount(acc.username, true)}
                                className={`px-2 py-1 rounded-lg border text-[10px] font-black cursor-pointer ${
                                  isSel
                                    ? 'bg-blue-700 text-white border-slate-900'
                                    : 'bg-white text-slate-900 border-slate-900 hover:bg-amber-200'
                                }`}
                                title={`Wybierz konto ${acc.username} do edycji`}
                              >
                                {isSel ? 'Wybrane' : 'Edytuj'}
                              </button>
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={() =>
                                  updateUser(acc.username, { unlockAll: true }, `Odblokowano wszystko dla ${acc.username}!`)
                                }
                                className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-black hover:bg-emerald-700 cursor-pointer"
                                title="Odblokuj wszystkie postacie, skiny, bronie i emotki"
                              >
                                Wszystko
                              </button>
                              {!acc.isAdmin && (
                                <>
                                  <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() =>
                                      updateUser(
                                        acc.username,
                                        { banned: !acc.banned },
                                        acc.banned ? `Odbanowano ${acc.username}` : `Zablokowano ${acc.username}`
                                      )
                                    }
                                    className={`p-1.5 rounded-lg border cursor-pointer ${
                                      acc.banned
                                        ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                                        : 'bg-amber-50 border-amber-500 text-amber-800'
                                    }`}
                                    title={acc.banned ? 'Odbanuj' : 'Zablokuj konto'}
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => deleteUser(acc.username)}
                                    className="p-1.5 rounded-lg bg-red-50 border border-red-400 text-red-700 hover:bg-red-100 cursor-pointer"
                                    title="Usuń konto"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredAccounts.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-3 py-6 text-center text-slate-500 font-medium">
                          Brak kont spełniających kryteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Full editor for selected user */}
              <div
                ref={editorRef}
                className="p-4 rounded-xl bg-slate-50 border-2 border-slate-900 space-y-4 scroll-mt-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-300">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor="admin-target-select" className="text-sm font-black text-slate-900">
                        Edycja konta:
                      </label>
                      <select
                        id="admin-target-select"
                        value={activeTarget}
                        onChange={(e) => handleSelectAccount(e.target.value, false)}
                        className="px-2.5 py-1.5 rounded-lg border-2 border-slate-900 bg-amber-100 text-xs font-black text-slate-900 cursor-pointer"
                      >
                        {accounts.map((acc) => (
                          <option key={acc.username} value={acc.username}>
                            {acc.username}
                            {acc.isAdmin ? ' (Admin)' : ''}
                            {acc.nickname && acc.nickname !== acc.username ? ` · ${acc.nickname}` : ''}
                          </option>
                        ))}
                        {!accounts.some((a) => a.username.toLowerCase() === activeTarget.toLowerCase()) && (
                          <option value={activeTarget}>{activeTarget}</option>
                        )}
                      </select>
                    </div>
                    {activeAccount && (
                      <div className="text-[11px] font-medium text-slate-600">
                        Ma: {activeAccount.coins.toLocaleString('pl-PL')} monet · {activeAccount.wins} wygr. ·{' '}
                        {activeAccount.matchesPlayed} meczów · {activeAccount.chestsOpened} skrzynek · x2: {activeAccount.doubleCoinMatches} · tarcza: {activeAccount.crownShieldMatches}
                      </div>
                    )}
                  </div>
                  <div className="text-[10px] font-bold text-slate-500">
                    Zapis zmian trafia od razu na serwer
                  </div>
                </div>

                {/* Coins, Crowns, Wins, Boosters */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Coins */}
                  <div className="p-3 rounded-xl bg-white border border-slate-300 space-y-2">
                    <div className="text-xs font-black text-slate-800">Monety</div>
                    <input
                      type="number"
                      min={0}
                      max={999999999}
                      value={coinInput}
                      onChange={(e) => setCoinInput(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border-2 border-slate-900 bg-white text-xs font-mono-nums font-bold"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          updateUser(activeTarget, { coins: Math.max(0, Number(coinInput) || 0) }, `Ustawiono monety dla ${activeTarget}.`)
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-amber-300 border border-slate-900 text-slate-950 text-[11px] font-black cursor-pointer hover:bg-amber-400"
                      >
                        Ustaw
                      </button>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          updateUser(activeTarget, { addCoins: Math.abs(Number(coinInput) || 0) }, `Dodano monety dla ${activeTarget}!`)
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-black cursor-pointer hover:bg-emerald-700"
                      >
                        + Dodaj
                      </button>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          updateUser(activeTarget, { addCoins: -Math.abs(Number(coinInput) || 0) }, `Odebrano monety graczowi ${activeTarget}.`)
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-black cursor-pointer hover:bg-red-700"
                      >
                        − Odejmij
                      </button>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          updateUser(activeTarget, { coins: 0 }, `Wyzerowano monety dla ${activeTarget}.`)
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-400 text-red-900 text-[11px] font-black cursor-pointer hover:bg-red-100"
                      >
                        0
                      </button>
                    </div>
                  </div>

                  {/* Crowns (all fighters) */}
                  <div className="p-3 rounded-xl bg-white border border-slate-300 space-y-2">
                    <div className="text-xs font-black text-slate-800">Koronki (wszystkie postacie)</div>
                    <input
                      type="number"
                      min={0}
                      max={99999}
                      value={crownInput}
                      onChange={(e) => setCrownInput(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border-2 border-slate-900 bg-white text-xs font-mono-nums font-bold"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          updateUser(activeTarget, { setAllCrowns: Math.max(0, Number(crownInput) || 0) }, `Ustawiono koronki wszystkich postaci dla ${activeTarget}.`)
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-blue-700 text-white text-[11px] font-black cursor-pointer hover:bg-blue-800"
                      >
                        Ustaw wszystkim
                      </button>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          updateUser(activeTarget, { setAllCrowns: 0 }, `Wyzerowano wszystkie koronki dla ${activeTarget}.`)
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-400 text-red-900 text-[11px] font-black cursor-pointer hover:bg-red-100"
                      >
                        Wyzeruj (0)
                      </button>
                    </div>
                  </div>

                  {/* Wins & stats */}
                  <div className="p-3 rounded-xl bg-white border border-slate-300 space-y-2">
                    <div className="text-xs font-black text-slate-800">Wygrane i statystyki</div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={999999}
                        value={winsInput}
                        onChange={(e) => setWinsInput(e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-lg border-2 border-slate-900 bg-white text-xs font-mono-nums font-bold"
                      />
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          updateUser(activeTarget, { wins: Math.max(0, Number(winsInput) || 0) }, `Ustawiono wygrane dla ${activeTarget}.`)
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-black cursor-pointer hover:bg-slate-800"
                      >
                        Ustaw
                      </button>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          updateUser(activeTarget, { addWins: Math.abs(Number(winsInput) || 0) }, `Dodano wygrane dla ${activeTarget}!`)
                        }
                        className="px-2 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-black cursor-pointer"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          updateUser(activeTarget, { addWins: -Math.abs(Number(winsInput) || 0) }, `Odebrano wygrane graczowi ${activeTarget}.`)
                        }
                        className="px-2 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-black cursor-pointer"
                      >
                        −
                      </button>
                    </div>
                  </div>

                  {/* Boosters */}
                  <div className="p-3 rounded-xl bg-white border border-slate-300 space-y-2">
                    <div className="text-xs font-black text-slate-800">Boostery (x2 monety / tarcza)</div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={9999}
                        value={doubleCoinInput}
                        onChange={(e) => setDoubleCoinInput(e.target.value)}
                        title="Mecze z x2 monet"
                        className="w-20 px-2 py-1.5 rounded-lg border-2 border-slate-900 bg-white text-xs font-mono-nums font-bold"
                      />
                      <input
                        type="number"
                        min={0}
                        max={9999}
                        value={shieldInput}
                        onChange={(e) => setShieldInput(e.target.value)}
                        title="Mecze z tarczą koronek"
                        className="w-20 px-2 py-1.5 rounded-lg border-2 border-slate-900 bg-white text-xs font-mono-nums font-bold"
                      />
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          updateUser(
                            activeTarget,
                            {
                              doubleCoinMatches: Math.max(0, Number(doubleCoinInput) || 0),
                              crownShieldMatches: Math.max(0, Number(shieldInput) || 0),
                            },
                            `Zaktualizowano boostery dla ${activeTarget}.`
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-blue-700 text-white text-[11px] font-black cursor-pointer hover:bg-blue-800"
                      >
                        Ustaw
                      </button>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          updateUser(
                            activeTarget,
                            { doubleCoinMatches: 0, crownShieldMatches: 0 },
                            `Usunięto boostery dla ${activeTarget}.`
                          )
                        }
                        className="px-2 py-1.5 rounded-lg bg-red-50 border border-red-400 text-red-900 text-[11px] font-black cursor-pointer"
                      >
                        0
                      </button>
                    </div>
                  </div>
                </div>

                {/* Fighters & Skins Add / Remove */}
                <div className="p-3 rounded-xl bg-white border border-slate-300 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-black text-slate-800">
                      Postacie i skiny (znak ✓ = gracz już to ma)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          updateUser(activeTarget, { grantAllFighters: true }, `Nadano wszystkie postacie dla ${activeTarget}!`)
                        }
                        className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-black cursor-pointer"
                      >
                        + Wszystkie postacie
                      </button>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          updateUser(activeTarget, { resetFighters: true }, `Cofnięto postacie i skiny ${activeTarget} do startowych.`)
                        }
                        className="px-2 py-1 rounded-lg bg-red-50 border border-red-400 text-red-900 text-[10px] font-black cursor-pointer"
                      >
                        − Reset postaci
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1.5">
                      <select
                        value={grantFighterId}
                        onChange={(e) => setGrantFighterId(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border-2 border-slate-900 bg-white text-xs font-bold"
                      >
                        {FIGHTERS.map((f) => {
                          const owned = activeAccount?.unlockedFighters?.includes(f.id);
                          return (
                            <option key={f.id} value={f.id}>
                              {owned ? '✓ ' : ''}{f.name}
                            </option>
                          );
                        })}
                      </select>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() =>
                            updateUser(
                              activeTarget,
                              { grantFighterId },
                              `Dodano postać ${selectedFighterDef.name} graczowi ${activeTarget}!`
                            )
                          }
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-black cursor-pointer hover:bg-emerald-700"
                        >
                          + Dodaj postać
                        </button>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() =>
                            updateUser(
                              activeTarget,
                              { removeFighterId: grantFighterId },
                              `Usunięto postać ${selectedFighterDef.name} graczowi ${activeTarget}.`
                            )
                          }
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-black cursor-pointer hover:bg-red-700"
                        >
                          − Usuń postać
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <select
                        value={grantSkinId}
                        onChange={(e) => setGrantSkinId(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border-2 border-slate-900 bg-white text-xs font-bold"
                      >
                        {selectedFighterDef.skins.map((s) => {
                          const owned = activeAccount?.unlockedSkins?.[grantFighterId]?.includes(s.id);
                          return (
                            <option key={s.id} value={s.id}>
                              {owned ? '✓ ' : ''}{s.name} ({s.rarity})
                            </option>
                          );
                        })}
                      </select>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() =>
                            updateUser(
                              activeTarget,
                              { grantFighterId, grantSkin: { fighterId: grantFighterId, skinId: grantSkinId } },
                              `Dodano skin graczowi ${activeTarget}!`
                            )
                          }
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-black cursor-pointer hover:bg-emerald-700"
                        >
                          + Dodaj skin
                        </button>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() =>
                            updateUser(
                              activeTarget,
                              { removeSkin: { fighterId: grantFighterId, skinId: grantSkinId } },
                              `Usunięto skin graczowi ${activeTarget}.`
                            )
                          }
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-black cursor-pointer hover:bg-red-700"
                        >
                          − Usuń skin
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Per-fighter level, crowns & all skins shortcuts */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] font-bold text-slate-600">Poz.:</span>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={fighterLevelInput}
                        onChange={(e) => setFighterLevelInput(e.target.value)}
                        className="w-12 px-1.5 py-1 rounded border border-slate-900 text-xs font-mono-nums font-bold"
                      />
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          updateUser(
                            activeTarget,
                            { setFighterLevel: { fighterId: grantFighterId, level: Number(fighterLevelInput) || 1 } },
                            `Ustawiono poziom ${selectedFighterDef.name} dla ${activeTarget}.`
                          )
                        }
                        className="px-2 py-1 rounded bg-slate-900 text-white text-[10px] font-black cursor-pointer"
                      >
                        Ustaw
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] font-bold text-slate-600">Kor.:</span>
                      <input
                        type="number"
                        min={0}
                        max={99999}
                        value={fighterCrownInput}
                        onChange={(e) => setFighterCrownInput(e.target.value)}
                        className="w-16 px-1.5 py-1 rounded border border-slate-900 text-xs font-mono-nums font-bold"
                      />
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() =>
                          updateUser(
                            activeTarget,
                            { setFighterCrowns: { fighterId: grantFighterId, crowns: Number(fighterCrownInput) || 0 } },
                            `Ustawiono koronki ${selectedFighterDef.name} dla ${activeTarget}.`
                          )
                        }
                        className="px-2 py-1 rounded bg-blue-700 text-white text-[10px] font-black cursor-pointer"
                      >
                        Ustaw
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() =>
                        updateUser(
                          activeTarget,
                          { grantAllSkinsForFighter: grantFighterId },
                          `Dodano wszystkie skiny ${selectedFighterDef.name} dla ${activeTarget}!`
                        )
                      }
                      className="px-2 py-1 rounded bg-emerald-50 border border-emerald-500 text-emerald-900 text-[10px] font-black cursor-pointer"
                    >
                      + Wszystkie skiny tej postaci
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() =>
                        updateUser(
                          activeTarget,
                          { removeAllSkinsForFighter: grantFighterId },
                          `Usunięto dodatkowe skiny ${selectedFighterDef.name} dla ${activeTarget}.`
                        )
                      }
                      className="px-2 py-1 rounded bg-red-50 border border-red-400 text-red-900 text-[10px] font-black cursor-pointer"
                    >
                      − Usuń skiny tej postaci
                    </button>
                  </div>
                </div>

                {/* Weapons & Emotes Add / Remove */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-white border border-slate-300 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-800">Bronie</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => updateUser(activeTarget, { grantAllWeapons: true }, `Dodano wszystkie bronie dla ${activeTarget}!`)}
                          className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-500 text-emerald-900 text-[10px] font-black cursor-pointer"
                        >
                          Wszystkie
                        </button>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => updateUser(activeTarget, { resetWeapons: true }, `Cofnięto bronie ${activeTarget} do startowej.`)}
                          className="px-1.5 py-0.5 rounded bg-red-50 border border-red-400 text-red-900 text-[10px] font-black cursor-pointer"
                        >
                          Reset
                        </button>
                      </div>
                    </div>
                    <select
                      value={selectedWeaponId}
                      onChange={(e) => setSelectedWeaponId(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border-2 border-slate-900 bg-white text-xs font-bold"
                    >
                      {WEAPONS.map((w) => {
                        const owned = activeAccount?.unlockedWeapons?.includes(w.id);
                        return (
                          <option key={w.id} value={w.id}>
                            {owned ? '✓ ' : ''}{w.name}
                          </option>
                        );
                      })}
                    </select>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => updateUser(activeTarget, { grantWeaponId: selectedWeaponId }, `Dodano broń graczowi ${activeTarget}!`)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-black cursor-pointer"
                      >
                        + Dodaj
                      </button>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => updateUser(activeTarget, { removeWeaponId: selectedWeaponId }, `Usunięto broń graczowi ${activeTarget}.`)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-black cursor-pointer"
                      >
                        − Usuń
                      </button>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white border border-slate-300 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-800">Emotki</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => updateUser(activeTarget, { grantAllEmotes: true }, `Dodano wszystkie emotki dla ${activeTarget}!`)}
                          className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-500 text-emerald-900 text-[10px] font-black cursor-pointer"
                        >
                          Wszystkie
                        </button>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => updateUser(activeTarget, { resetEmotes: true }, `Cofnięto emotki ${activeTarget} do startowej.`)}
                          className="px-1.5 py-0.5 rounded bg-red-50 border border-red-400 text-red-900 text-[10px] font-black cursor-pointer"
                        >
                          Reset
                        </button>
                      </div>
                    </div>
                    <select
                      value={selectedEmoteId}
                      onChange={(e) => setSelectedEmoteId(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border-2 border-slate-900 bg-white text-xs font-bold"
                    >
                      {EMOTES.map((em) => {
                        const owned = activeAccount?.unlockedEmotes?.includes(em.id);
                        return (
                          <option key={em.id} value={em.id}>
                            {owned ? '✓ ' : ''}{em.name}
                          </option>
                        );
                      })}
                    </select>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => updateUser(activeTarget, { grantEmoteId: selectedEmoteId }, `Dodano emotkę graczowi ${activeTarget}!`)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-black cursor-pointer"
                      >
                        + Dodaj
                      </button>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => updateUser(activeTarget, { removeEmoteId: selectedEmoteId }, `Usunięto emotkę graczowi ${activeTarget}.`)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-black cursor-pointer"
                      >
                        − Usuń
                      </button>
                    </div>
                  </div>
                </div>

                {/* Quick batch actions & resets */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-300">
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() =>
                      updateUser(
                        activeTarget,
                        { grantAllDoublemark: true },
                        `Nadano wszystkie skiny Doublemarka dla ${activeTarget}!`
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-white border-2 border-slate-900 text-[11px] font-black hover:bg-amber-50 cursor-pointer"
                  >
                    + Wszystkie skiny Doublemarka
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() =>
                      updateUser(activeTarget, { maxLevels: true }, `Ustawiono poziom 10 wszystkim postaciom ${activeTarget}!`)
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-white border-2 border-slate-900 text-[11px] font-black hover:bg-amber-50 cursor-pointer"
                  >
                    Poz. 10 wszystkim
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() =>
                      updateUser(activeTarget, { resetLevels: true }, `Cofnięto poziomy wszystkich postaci ${activeTarget} do 1.`)
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-red-400 text-red-900 text-[11px] font-black hover:bg-red-50 cursor-pointer"
                  >
                    Poz. 1 wszystkim
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() =>
                      updateUser(activeTarget, { resetDaily: true }, `Zresetowano zadania dzienne dla ${activeTarget}.`)
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-400 text-[11px] font-bold hover:bg-slate-100 cursor-pointer"
                  >
                    Reset dziennych
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() =>
                      updateUser(activeTarget, { resetWeekly: true }, `Zresetowano zadania tygodniowe dla ${activeTarget}.`)
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-400 text-[11px] font-bold hover:bg-slate-100 cursor-pointer"
                  >
                    Reset tygodniowych
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() =>
                      updateUser(activeTarget, { resetPass: true }, `Zresetowano karnet dla ${activeTarget}.`)
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-400 text-[11px] font-bold hover:bg-slate-100 cursor-pointer"
                  >
                    Reset karnetu
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() =>
                      updateUser(activeTarget, { resetStats: true }, `Wyzerowano statystyki dla ${activeTarget}.`)
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-red-400 text-red-900 text-[11px] font-bold hover:bg-red-50 cursor-pointer"
                  >
                    Reset statystyk
                  </button>
                  {!confirmFullReset ? (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => setConfirmFullReset(true)}
                      className="px-2.5 py-1.5 rounded-lg bg-red-100 border-2 border-red-600 text-red-950 text-[11px] font-black hover:bg-red-200 cursor-pointer"
                    >
                      Wyczyść całe konto
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => {
                          setConfirmFullReset(false);
                          updateUser(
                            activeTarget,
                            { resetAccountSave: true },
                            `Wyczyszczono cały postęp konta ${activeTarget}.`
                          );
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-red-700 text-white border-2 border-slate-900 text-[11px] font-black cursor-pointer"
                      >
                        Potwierdź reset {activeTarget}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmFullReset(false)}
                        className="px-2 py-1.5 rounded-lg bg-white border border-slate-400 text-[11px] font-bold cursor-pointer"
                      >
                        Anuluj
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'cheats' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600 font-medium">
                Szybkie przyciski działają natychmiast na Twoim koncie administratora (<span className="font-bold text-slate-900">{currentUsername}</span>).
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() =>
                    updateUser(currentUsername, { coins: 9999999 }, 'Masz teraz 9 999 999 monet!')
                  }
                  className="p-4 rounded-xl bg-amber-300 border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] text-left cursor-pointer hover:bg-amber-400"
                >
                  <Crown className="w-5 h-5 text-slate-900 mb-2" />
                  <div className="text-sm font-black text-slate-900">Max Monety</div>
                  <div className="text-xs text-slate-800 mt-0.5">Ustawia 9 999 999 monet</div>
                </button>

                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() =>
                    updateUser(
                      currentUsername,
                      { unlockAll: true },
                      'Odblokowano wszystkie postacie, skiny, bronie i emotki!'
                    )
                  }
                  className="p-4 rounded-xl bg-emerald-100 border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] text-left cursor-pointer hover:bg-emerald-200"
                >
                  <Unlock className="w-5 h-5 text-emerald-900 mb-2" />
                  <div className="text-sm font-black text-slate-900">Odblokuj Wszystko</div>
                  <div className="text-xs text-slate-800 mt-0.5">Każda postać, skin, broń i emotka</div>
                </button>

                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() =>
                    updateUser(
                      currentUsername,
                      { maxLevels: true },
                      'Wszystkie postacie mają teraz poziom 10!'
                    )
                  }
                  className="p-4 rounded-xl bg-blue-100 border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] text-left cursor-pointer hover:bg-blue-200"
                >
                  <Zap className="w-5 h-5 text-blue-900 mb-2" />
                  <div className="text-sm font-black text-slate-900">Max Poziomy (10)</div>
                  <div className="text-xs text-slate-800 mt-0.5">Ulepsza całą kolekcję na 10. poziom</div>
                </button>

                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() =>
                    updateUser(
                      currentUsername,
                      { doubleCoinMatches: 99, crownShieldMatches: 99 },
                      'Dodano 99x Mnożnik Monet i 99x Tarcza Koronek!'
                    )
                  }
                  className="p-4 rounded-xl bg-white border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] text-left cursor-pointer hover:bg-slate-50"
                >
                  <Shield className="w-5 h-5 text-sky-700 mb-2" />
                  <div className="text-sm font-black text-slate-900">99x Boostery</div>
                  <div className="text-xs text-slate-700 mt-0.5">Mnożnik monet x2 i tarcze koronek</div>
                </button>

                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() =>
                    updateUser(
                      currentUsername,
                      { setAllCrowns: 500 },
                      'Każda postać ma teraz 500 koronek!'
                    )
                  }
                  className="p-4 rounded-xl bg-white border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] text-left cursor-pointer hover:bg-slate-50"
                >
                  <Crown className="w-5 h-5 text-amber-600 mb-2" />
                  <div className="text-sm font-black text-slate-900">500 Koronek / Postać</div>
                  <div className="text-xs text-slate-700 mt-0.5">Odblokowuje cały karnet nagród</div>
                </button>

                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() =>
                    updateUser(
                      currentUsername,
                      { resetDaily: true, resetWeekly: true },
                      'Zresetowano zadania dzienne i tygodniowe!'
                    )
                  }
                  className="p-4 rounded-xl bg-white border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] text-left cursor-pointer hover:bg-slate-50"
                >
                  <RefreshCw className="w-5 h-5 text-slate-800 mb-2" />
                  <div className="text-sm font-black text-slate-900">Odśwież Zadania</div>
                  <div className="text-xs text-slate-700 mt-0.5">Resetuje dzienne i tygodniowe</div>
                </button>
              </div>
            </div>
          )}

          {tab === 'server' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border-2 border-slate-900 space-y-3">
                <div className="flex items-center gap-2 text-sm font-black text-slate-900">
                  <Megaphone className="w-4 h-4 text-blue-700" />
                  <span>Ogłoszenie na górze gry</span>
                </div>
                <input
                  type="text"
                  maxLength={200}
                  value={config.announcement}
                  onChange={(e) => setConfig((prev) => ({ ...prev, announcement: e.target.value }))}
                  placeholder="np. Weekendowy event: podwójne monety do niedzieli!"
                  className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-900 bg-white text-sm font-semibold"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white border-2 border-slate-300 cursor-pointer">
                    <span className="text-xs font-black text-slate-900">Event: Podwójne Monety (x2)</span>
                    <input
                      type="checkbox"
                      checked={config.doubleCoinsEvent}
                      onChange={(e) => setConfig((prev) => ({ ...prev, doubleCoinsEvent: e.target.checked }))}
                      className="w-4 h-4 accent-blue-700"
                    />
                  </label>
                  <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border-2 border-slate-300">
                    <span className="text-xs font-black text-slate-900">Szansa na skiny</span>
                    <select
                      value={String(config.skinDropMultiplier)}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, skinDropMultiplier: Number(e.target.value) || 1 }))
                      }
                      className="px-2 py-1 rounded-lg border border-slate-900 text-xs font-mono-nums font-bold"
                    >
                      <option value="1">1x (Normalna)</option>
                      <option value="1.5">1.5x</option>
                      <option value="2">2x (Podwójna)</option>
                      <option value="3">3x (Mega)</option>
                      <option value="5">5x (Szalona)</option>
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => saveConfig(config)}
                  className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white border-2 border-slate-900 text-sm font-black shadow-[3px_3px_0px_#0f172a] cursor-pointer"
                >
                  Zapisz ustawienia serwera
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

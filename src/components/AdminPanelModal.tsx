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
import { FIGHTERS } from '../shared/gameData';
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
  totalCrowns: number;
  unlockedFightersCount: number;
  unlockedSkinsCount: number;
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
  const [grantFighterId, setGrantFighterId] = useState<string>(FIGHTERS[0]?.id || 'woren');
  const [grantSkinId, setGrantSkinId] = useState<string>(FIGHTERS[0]?.skins[1]?.id || 'default');
  const [busyAction, setBusyAction] = useState(false);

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
        onToast(data?.error || 'Nie udało się pobrać danych panelu admina.', 'error');
        return;
      }
      setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
      if (data.stats) setStats(data.stats);
      if (data.serverConfig) {
        setConfig(data.serverConfig);
        onServerConfigUpdated(data.serverConfig);
      }
    } catch {
      onToast('Brak połączenia z serwerem.', 'error');
    } finally {
      setLoading(false);
    }
  }, [authToken, onServerConfigUpdated, onToast]);

  useEffect(() => {
    if (open) {
      setSelectedUser(currentUsername);
      fetchOverview();
    }
  }, [open, currentUsername, fetchOverview]);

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

  const activeTarget = selectedUser || currentUsername;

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
            <div className="w-9 h-9 rounded-lg bg-amber-300 border-2 border-white flex items-center justify-center text-slate-900">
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
                          onClick={() => setSelectedUser(acc.username)}
                          className={`cursor-pointer transition-colors ${
                            isSel ? 'bg-amber-50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="px-3 py-2.5 font-bold text-slate-900">
                            <span>{acc.username}</span>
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

              {/* Editor for selected user */}
              <div className="p-4 rounded-xl bg-slate-50 border-2 border-slate-900 space-y-3">
                <div className="text-sm font-black text-slate-900">
                  Edycja konta: <span className="text-blue-700">{activeTarget}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={999999999}
                      value={coinInput}
                      onChange={(e) => setCoinInput(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg border-2 border-slate-900 bg-white text-xs font-mono-nums font-bold"
                    />
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() =>
                        updateUser(
                          activeTarget,
                          { coins: Number(coinInput) || 0 },
                          `Ustawiono monety dla ${activeTarget}.`
                        )
                      }
                      className="px-3 py-2 rounded-lg bg-amber-300 border-2 border-slate-900 text-xs font-black cursor-pointer hover:bg-amber-400"
                    >
                      Ustaw monety
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={99999}
                      value={crownInput}
                      onChange={(e) => setCrownInput(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg border-2 border-slate-900 bg-white text-xs font-mono-nums font-bold"
                    />
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() =>
                        updateUser(
                          activeTarget,
                          { setAllCrowns: Number(crownInput) || 0 },
                          `Ustawiono koronki wszystkich postaci dla ${activeTarget}.`
                        )
                      }
                      className="px-3 py-2 rounded-lg bg-blue-700 text-white border-2 border-slate-900 text-xs font-black cursor-pointer hover:bg-blue-800"
                    >
                      Ustaw koronki
                    </button>
                  </div>
                </div>

                {/* Specific fighter / skin grant */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-300">
                  <select
                    value={grantFighterId}
                    onChange={(e) => setGrantFighterId(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border-2 border-slate-900 bg-white text-xs font-bold"
                  >
                    {FIGHTERS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={grantSkinId}
                    onChange={(e) => setGrantSkinId(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border-2 border-slate-900 bg-white text-xs font-bold"
                  >
                    {selectedFighterDef.skins.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.rarity})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() =>
                      updateUser(
                        activeTarget,
                        { grantFighterId, grantSkin: { fighterId: grantFighterId, skinId: grantSkinId } },
                        `Nadano postać i skin graczowi ${activeTarget}!`
                      )
                    }
                    className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-black cursor-pointer hover:bg-slate-800"
                  >
                    Nadaj postać + skin
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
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
                    className="px-3 py-1.5 rounded-lg bg-white border-2 border-slate-900 text-xs font-black hover:bg-amber-50 cursor-pointer"
                  >
                    Wszystkie skiny Doublemarka
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() =>
                      updateUser(activeTarget, { maxLevels: true }, `Ustawiono poziom 10 wszystkim postaciom ${activeTarget}!`)
                    }
                    className="px-3 py-1.5 rounded-lg bg-white border-2 border-slate-900 text-xs font-black hover:bg-amber-50 cursor-pointer"
                  >
                    Poziom 10 dla wszystkich
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() =>
                      updateUser(activeTarget, { resetDaily: true }, `Zresetowano zadania dzienne dla ${activeTarget}.`)
                    }
                    className="px-3 py-1.5 rounded-lg bg-white border-2 border-slate-900 text-xs font-black hover:bg-amber-50 cursor-pointer"
                  >
                    Reset dziennych
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() =>
                      updateUser(activeTarget, { resetWeekly: true }, `Zresetowano zadania tygodniowe dla ${activeTarget}.`)
                    }
                    className="px-3 py-1.5 rounded-lg bg-white border-2 border-slate-900 text-xs font-black hover:bg-amber-50 cursor-pointer"
                  >
                    Reset tygodniowych
                  </button>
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

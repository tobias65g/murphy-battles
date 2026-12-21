import React, { useState } from 'react';
import {
  KeyRound,
  LogOut,
  Repeat2,
  Shield,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { AuthUser } from './AuthModal';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  user: AuthUser;
  authToken: string;
  recentUsernames: string[];
  onTokenRotated: (newToken: string) => void;
  onSwitchAccount: (mode: 'login' | 'register', prefillUsername?: string) => void;
  onOpenAdminPanel: () => void;
  onLogout: () => void;
  onToast: (msg: string, level?: 'info' | 'error') => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  onClose,
  user,
  authToken,
  recentUsernames,
  onTokenRotated,
  onSwitchAccount,
  onOpenAdminPanel,
  onLogout,
  onToast,
}) => {
  const [showChangePw, setShowChangePw] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!open) return null;

  const otherRecentUsers = recentUsernames.filter(
    (name) => name.toLowerCase() !== user.username.toLowerCase()
  );

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError('Wpisz swoje obecne hasło.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Nowe hasło musi mieć co najmniej 6 znaków.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Nowe hasła nie są identyczne.');
      return;
    }
    if (currentPassword === newPassword) {
      setError('Nowe hasło musi różnić się od obecnego.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Nie udało się zmienić hasła.');
        return;
      }
      if (typeof data.token === 'string' && data.token) {
        onTokenRotated(data.token);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Hasło zostało zmienione!');
      onToast('Hasło zostało zaktualizowane. Stare sesje zostały wylogowane.');
    } catch {
      setError('Brak połączenia z serwerem.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Ustawienia konta"
    >
      <div className="w-full max-w-md bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-emerald-100 border-b-2 border-slate-900">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white border-2 border-slate-900 flex items-center justify-center shrink-0">
              <User className="w-5 h-5 text-emerald-800" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-slate-900 truncate">{user.username}</h2>
                {user.isAdmin && (
                  <span className="px-1.5 py-0.5 rounded bg-slate-900 text-amber-300 text-[10px] font-black">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-xs font-semibold text-emerald-900">
                {user.isAdmin ? 'Konto administratora · pełny dostęp' : 'Konto gracza · zapis aktywny'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white border-2 border-slate-900 text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="Zamknij"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Quick actions */}
          <div className="grid grid-cols-1 gap-2.5">
            {user.isAdmin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdminPanel();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border-2 border-slate-900 text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer shadow-[2px_2px_0px_#0f172a]"
              >
                <Shield className="w-4 h-4" />
                <span>Otwórz Panel Administratora</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setShowChangePw((v) => !v);
                setError(null);
                setSuccess(null);
              }}
              className={`w-full py-2.5 px-4 rounded-xl border-2 text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                showChangePw
                  ? 'bg-amber-300 border-slate-900 text-slate-950'
                  : 'bg-white border-slate-900 text-slate-900 hover:bg-amber-50'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>{showChangePw ? 'Ukryj zmianę hasła' : 'Zmień hasło'}</span>
            </button>

            {showChangePw && (
              <form
                onSubmit={handleChangePassword}
                className="p-3.5 rounded-xl bg-slate-50 border-2 border-slate-900 space-y-3"
              >
                <div>
                  <label className="block text-xs font-extrabold text-slate-800 mb-1" htmlFor="cp-current">
                    Obecne hasło
                  </label>
                  <input
                    id="cp-current"
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Wpisz obecne hasło"
                    maxLength={128}
                    className="w-full px-3 py-2 rounded-lg border-2 border-slate-900 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-800 mb-1" htmlFor="cp-new">
                    Nowe hasło
                  </label>
                  <input
                    id="cp-new"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 znaków"
                    maxLength={128}
                    className="w-full px-3 py-2 rounded-lg border-2 border-slate-900 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-800 mb-1" htmlFor="cp-confirm">
                    Powtórz nowe hasło
                  </label>
                  <input
                    id="cp-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Powtórz nowe hasło"
                    maxLength={128}
                    className="w-full px-3 py-2 rounded-lg border-2 border-slate-900 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                {error && (
                  <div className="p-2 rounded-lg bg-red-50 border border-red-500 text-xs font-bold text-red-900">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-600 text-xs font-bold text-emerald-900">
                    {success}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2 px-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white border-2 border-slate-900 text-xs font-black cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Zapisuję...' : 'Zapisz nowe hasło'}
                </button>
              </form>
            )}
          </div>

          {/* Switch account section */}
          <div className="pt-3 border-t-2 border-slate-200 space-y-2.5">
            <div className="text-xs font-black text-slate-700">Przełącz konto</div>
            {otherRecentUsers.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {otherRecentUsers.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSwitchAccount('login', name);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-400 text-xs font-bold text-blue-950 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Repeat2 className="w-3 h-3 text-blue-700" />
                    <span>{name}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSwitchAccount('login');
                }}
                className="py-2 px-3 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-900 text-xs font-black text-slate-900 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Repeat2 className="w-3.5 h-3.5" />
                <span>Zaloguj inne</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSwitchAccount('register');
                }}
                className="py-2 px-3 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-900 text-xs font-black text-slate-900 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Nowe konto</span>
              </button>
            </div>
          </div>

          {/* Logout */}
          <div className="pt-2 border-t-2 border-slate-200">
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-red-50 hover:bg-red-100 border-2 border-red-600 text-xs font-black text-red-900 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Wyloguj się</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

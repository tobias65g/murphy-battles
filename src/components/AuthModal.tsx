import React, { useEffect, useState } from 'react';
import { Lock, LogIn, Repeat2, ShieldCheck, UserPlus, X } from 'lucide-react';
import { PlayerSaveData } from '../utils/playerStore';

export interface AuthUser {
  username: string;
  isAdmin: boolean;
  playerId: string;
}

export type AuthModalMode = 'login' | 'register' | 'claim-admin';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  adminSetupRequired: boolean;
  currentSave: PlayerSaveData;
  initialMode?: AuthModalMode;
  prefillUsername?: string;
  recentUsernames?: string[];
  onAuthenticated: (token: string, user: AuthUser, save: PlayerSaveData | null) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  adminSetupRequired,
  currentSave,
  initialMode,
  prefillUsername,
  recentUsernames = [],
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<AuthModalMode>(initialMode || (adminSetupRequired ? 'claim-admin' : 'login'));
  const [username, setUsername] = useState(prefillUsername || '');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode || (adminSetupRequired ? 'claim-admin' : 'login'));
    setUsername(prefillUsername || '');
    setPassword('');
    setPasswordConfirm('');
    setError(null);
  }, [open, initialMode, prefillUsername, adminSetupRequired]);

  if (!open) return null;

  const effectiveMode: AuthModalMode = !adminSetupRequired && mode === 'claim-admin' ? 'login' : mode;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = username.trim();
    if (trimmed.length < 3) {
      setError('Nazwa konta musi mieć co najmniej 3 znaki.');
      return;
    }
    if (password.length < 6) {
      setError('Hasło musi mieć co najmniej 6 znaków.');
      return;
    }
    if ((effectiveMode === 'register' || effectiveMode === 'claim-admin') && password !== passwordConfirm) {
      setError('Podane hasła nie są identyczne.');
      return;
    }

    setBusy(true);
    try {
      const endpoint =
        effectiveMode === 'claim-admin'
          ? '/api/auth/claim-admin'
          : effectiveMode === 'register'
            ? '/api/auth/register'
            : '/api/auth/login';
      const body: Record<string, unknown> = { username: trimmed, password };
      if (effectiveMode === 'register' || effectiveMode === 'claim-admin') {
        body.initialSave = currentSave;
      }
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Nie udało się zalogować. Spróbuj ponownie.');
        return;
      }
      onAuthenticated(data.token, data.user, data.save || null);
      setPassword('');
      setPasswordConfirm('');
      onClose();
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
      aria-label="Konto gracza"
    >
      <div className="w-full max-w-md bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-amber-300 border-b-2 border-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white border-2 border-slate-900 flex items-center justify-center">
              {effectiveMode === 'claim-admin' ? (
                <ShieldCheck className="w-5 h-5 text-emerald-700" />
              ) : (
                <Lock className="w-5 h-5 text-slate-900" />
              )}
            </div>
            <div>
              <h2 className="text-base font-black text-slate-950 leading-tight">
                {effectiveMode === 'claim-admin'
                  ? 'Konfiguracja konta Admina'
                  : effectiveMode === 'register'
                    ? 'Nowe konto w zeszycie'
                    : 'Zaloguj się'}
              </h2>
              <p className="text-xs font-semibold text-slate-900">
                {effectiveMode === 'claim-admin'
                  ? 'Jednorazowe ustawienie nazwy i hasła administratora'
                  : 'Nazwa konta + hasło · zapis w chmurze gry'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white border-2 border-slate-900 text-slate-900 hover:bg-slate-100 cursor-pointer"
            aria-label="Zamknij"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(null); }}
              className={`flex-1 py-2 px-2 rounded-xl border-2 text-xs font-black cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors ${
                effectiveMode === 'login'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-300 hover:border-slate-900'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Logowanie</span>
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(null); }}
              className={`flex-1 py-2 px-2 rounded-xl border-2 text-xs font-black cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors ${
                effectiveMode === 'register'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-300 hover:border-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Rejestracja</span>
            </button>
            {adminSetupRequired && (
              <button
                type="button"
                onClick={() => { setMode('claim-admin'); setError(null); }}
                className={`flex-1 py-2 px-2 rounded-xl border-2 text-xs font-black cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors ${
                  effectiveMode === 'claim-admin'
                    ? 'bg-emerald-700 text-white border-slate-900'
                    : 'bg-emerald-50 text-emerald-900 border-emerald-400 hover:border-slate-900'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>
            )}
          </div>

          {effectiveMode === 'claim-admin' && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border-2 border-emerald-700 text-xs font-medium text-emerald-950 leading-relaxed">
              To pierwsze uruchomienie panelu administratora. Wybierz swoją nazwę i hasło — po utworzeniu ta opcja zniknie na stałe i tylko Twoje konto będzie miało pełny dostęp do panelu admina.
            </div>
          )}

          {effectiveMode === 'register' && (
            <div className="mb-4 p-3 rounded-xl bg-blue-50 border border-blue-300 text-xs font-medium text-blue-950 leading-relaxed">
              Twoje obecne postacie, monety i skiny zostaną automatycznie przypisane do nowego konta.
            </div>
          )}

          {effectiveMode === 'login' && recentUsernames.length > 0 && (
            <div className="mb-3.5">
              <div className="text-[11px] font-extrabold text-slate-600 mb-1.5">
                Ostatnie konta na tym urządzeniu:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recentUsernames.map((name) => {
                  const selected = username.trim().toLowerCase() === name.toLowerCase();
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        setUsername(name);
                        setError(null);
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-blue-50 text-blue-950 border-blue-300 hover:border-slate-900'
                      }`}
                    >
                      <Repeat2 className="w-3 h-3" />
                      <span>{name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-extrabold text-slate-800 mb-1" htmlFor="auth-username">
                Nazwa konta
              </label>
              <input
                id="auth-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="np. MistrzOlowka"
                maxLength={24}
                className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-900 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-800 mb-1" htmlFor="auth-password">
                Hasło
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={effectiveMode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 znaków"
                maxLength={128}
                className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-900 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {(effectiveMode === 'register' || effectiveMode === 'claim-admin') && (
              <div>
                <label className="block text-xs font-extrabold text-slate-800 mb-1" htmlFor="auth-password-confirm">
                  Powtórz hasło
                </label>
                <input
                  id="auth-password-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  placeholder="Wpisz hasło jeszcze raz"
                  maxLength={128}
                  className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-900 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            {error && (
              <div className="p-2.5 rounded-xl bg-red-50 border-2 border-red-600 text-xs font-bold text-red-900">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className={`w-full py-2.5 px-4 rounded-xl border-2 border-slate-900 text-sm font-black text-white shadow-[3px_3px_0px_#0f172a] cursor-pointer transition-colors disabled:opacity-60 ${
                effectiveMode === 'claim-admin'
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-blue-700 hover:bg-blue-800'
              }`}
            >
              {busy
                ? 'Chwilka...'
                : effectiveMode === 'claim-admin'
                  ? 'Utwórz konto administratora'
                  : effectiveMode === 'register'
                    ? 'Załóż konto i zapisz postęp'
                    : 'Wejdź do gry'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

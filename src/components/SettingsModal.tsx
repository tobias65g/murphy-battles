import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  Monitor,
  Moon,
  Music,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GameSettings } from '../utils/playerStore';
import { AudioTrackSlot } from '../utils/customAudioDb';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetSettings: () => void;
  nickname: string;
  onChangeNickname: (name: string) => void;
  customTrackNames: Record<AudioTrackSlot, string | null>;
  onUploadTrack: (slot: AudioTrackSlot, file: File) => Promise<void>;
  onClearTrack: (slot: AudioTrackSlot) => Promise<void>;
  inBattle?: boolean;
}

const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB

interface MusicPreset {
  id: string;
  label: string;
  hint: string;
  patch: Pick<GameSettings, 'musicSpeed' | 'musicReverb' | 'musicBass' | 'musicWarmth' | 'slowedReverb' | 'bassBoost'>;
}

const MUSIC_PRESETS: MusicPreset[] = [
  {
    id: 'slowed',
    label: 'Slowed + Reverb',
    hint: 'Domyślny klimat hali',
    patch: { musicSpeed: 84, musicReverb: 62, musicBass: 55, musicWarmth: 60, slowedReverb: true, bassBoost: true },
  },
  {
    id: 'classic',
    label: 'Klasyczny',
    hint: 'Czyste, równe brzmienie',
    patch: { musicSpeed: 100, musicReverb: 12, musicBass: 15, musicWarmth: 10, slowedReverb: false, bassBoost: false },
  },
  {
    id: 'night',
    label: 'Nocny Chill',
    hint: 'Głęboki pogłos i ciepły bas',
    patch: { musicSpeed: 76, musicReverb: 82, musicBass: 68, musicWarmth: 80, slowedReverb: true, bassBoost: true },
  },
  {
    id: 'turbo',
    label: 'Turbo Bitwa',
    hint: 'Szybkie tempo i mocny kop',
    patch: { musicSpeed: 114, musicReverb: 20, musicBass: 72, musicWarmth: 20, slowedReverb: false, bassBoost: true },
  },
];

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ label, description, checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-slate-900 text-left transition-colors cursor-pointer"
  >
    <div className="min-w-0">
      <div className="text-xs sm:text-sm font-bold text-slate-900">{label}</div>
      <div className="text-[11px] text-slate-500 mt-0.5">{description}</div>
    </div>
    <span
      className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
        checked ? 'bg-blue-700 justify-end' : 'bg-slate-300 justify-start'
      }`}
    >
      <span className="w-5 h-5 rounded-full bg-white shadow-xs block" style={{ backgroundColor: '#ffffff' }} />
    </span>
  </button>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  settings,
  onUpdateSettings,
  onResetSettings,
  nickname,
  onChangeNickname,
  customTrackNames,
  onUploadTrack,
  onClearTrack,
  inBattle = false,
}) => {
  const [nickInput, setNickInput] = useState(nickname);
  const [nickSaved, setNickSaved] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [busySlot, setBusySlot] = useState<AudioTrackSlot | null>(null);

  const lobbyFileRef = useRef<HTMLInputElement | null>(null);
  const battleFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setNickInput(nickname);
      setNickSaved(false);
      setUploadError(null);
    }
  }, [open, nickname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleFileSelected = async (slot: AudioTrackSlot, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);

    const isAudioMime = file.type.startsWith('audio/');
    const hasAudioExt = /\.(mp3|wav|ogg|m4a|aac|flac|webm|opus)$/i.test(file.name || '');
    if (!isAudioMime && !hasAudioExt) {
      setUploadError('Wybierz plik dźwiękowy (np. MP3, WAV, OGG lub M4A).');
      return;
    }
    if (file.size > MAX_AUDIO_BYTES) {
      setUploadError('Plik jest za duży — maksymalny rozmiar to 25 MB.');
      return;
    }

    setBusySlot(slot);
    try {
      await onUploadTrack(slot, file);
    } catch {
      setUploadError('Nie udało się zapisać pliku audio w przeglądarce.');
    } finally {
      setBusySlot(null);
    }
  };

  const handleClear = async (slot: AudioTrackSlot) => {
    setUploadError(null);
    setBusySlot(slot);
    try {
      await onClearTrack(slot);
    } finally {
      setBusySlot(null);
    }
  };

  const handleSaveNickname = () => {
    const trimmed = nickInput.trim().slice(0, 18);
    if (!trimmed) return;
    onChangeNickname(trimmed);
    setNickSaved(true);
    setTimeout(() => setNickSaved(false), 1800);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 ${
        inBattle ? 'bg-slate-950/80' : 'bg-slate-950/65 backdrop-blur-xs'
      }`}
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-white border-2 border-slate-900 rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-[4px_4px_0px_#0f172a] overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-300 flex items-center justify-center text-blue-700">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 id="settings-modal-title" className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">
                Ustawienia Gry
              </h2>
              <p className="text-xs text-slate-500">
                Motyw, muzyka, własne ścieżki audio i czytelność areny
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            aria-label="Zamknij ustawienia"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 space-y-6 overflow-y-auto flex-1">
          {/* 1. Theme */}
          <section>
            <h3 className="text-xs font-extrabold text-blue-700 mb-2.5 flex items-center gap-1.5">
              {settings.theme === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              <span>Wygląd i motyw</span>
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className={`p-3.5 rounded-xl border-2 text-left transition-all flex items-center gap-3 cursor-pointer ${
                  settings.theme === 'light'
                    ? 'border-blue-700 bg-blue-50 ring-2 ring-blue-700/20'
                    : 'border-slate-300 bg-slate-50 hover:border-slate-900'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-400 flex items-center justify-center text-amber-700 shrink-0">
                  <Sun className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-slate-900">Jasny</div>
                  <div className="text-[11px] text-slate-500">Klasyczny zeszyt w kratkę</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className={`p-3.5 rounded-xl border-2 text-left transition-all flex items-center gap-3 cursor-pointer ${
                  settings.theme === 'dark'
                    ? 'border-blue-700 bg-blue-50 ring-2 ring-blue-700/20'
                    : 'border-slate-300 bg-slate-50 hover:border-slate-900'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-100 border border-indigo-400 flex items-center justify-center text-indigo-800 shrink-0">
                  <Moon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-slate-900">Ciemny</div>
                  <div className="text-[11px] text-slate-500">Nocny szkic i błękit</div>
                </div>
              </button>
            </div>
          </section>

          {/* 2. Audio & Custom Music */}
          <section className="pt-5 border-t border-slate-200">
            <h3 className="text-xs font-extrabold text-blue-700 mb-2.5 flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5" />
              <span>Dźwięk i muzyka</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Music toggle + slider */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-bold text-slate-900 inline-flex items-center gap-1.5">
                    {settings.musicEnabled ? <Music className="w-4 h-4 text-blue-700" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
                    Muzyka w tle
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ musicEnabled: !settings.musicEnabled })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                      settings.musicEnabled
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {settings.musicEnabled ? 'WŁĄCZONA' : 'WYŁĄCZONA'}
                  </button>
                </div>
                <div className="flex items-center gap-2.5">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.musicVolume}
                    aria-label="Głośność muzyki"
                    onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) })}
                    className="flex-1 accent-blue-700 cursor-pointer"
                  />
                  <span className="w-9 text-right text-xs font-mono-nums font-bold text-slate-700">
                    {settings.musicVolume}%
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Działa na muzykę w lobby, w bitwie oraz na własne wgrane utwory.
                </p>
              </div>

              {/* SFX toggle + slider */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-bold text-slate-900 inline-flex items-center gap-1.5">
                    {settings.sfxEnabled ? <Volume2 className="w-4 h-4 text-blue-700" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
                    Efekty dźwiękowe
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ sfxEnabled: !settings.sfxEnabled })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                      settings.sfxEnabled
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {settings.sfxEnabled ? 'WŁĄCZONE' : 'WYŁĄCZONE'}
                  </button>
                </div>
                <div className="flex items-center gap-2.5">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.sfxVolume}
                    aria-label="Głośność efektów dźwiękowych"
                    onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
                    className="flex-1 accent-blue-700 cursor-pointer"
                  />
                  <span className="w-9 text-right text-xs font-mono-nums font-bold text-slate-700">
                    {settings.sfxVolume}%
                  </span>
                </div>
              </div>
            </div>

            {/* Live Music Editing Studio */}
            <div className="mt-3 p-3.5 sm:p-4 rounded-xl bg-slate-50 border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs sm:text-sm font-black text-slate-900 inline-flex items-center gap-1.5">
                    <SlidersHorizontal className="w-4 h-4 text-blue-700" />
                    <span>Edycja piosenki na żywo</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Przesuwaj suwaki albo wybierz preset — działa na żywo na muzykę gry i własne wgrane piosenki (tempo, bas, pogłos i filtr).
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateSettings(MUSIC_PRESETS[0].patch)}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              {/* Presets */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {MUSIC_PRESETS.map((preset) => {
                  const active =
                    settings.musicSpeed === preset.patch.musicSpeed &&
                    settings.musicReverb === preset.patch.musicReverb &&
                    settings.musicBass === preset.patch.musicBass &&
                    settings.musicWarmth === preset.patch.musicWarmth;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onUpdateSettings(preset.patch)}
                      className={`px-2.5 py-2 rounded-lg border-2 text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-700 border-blue-900 text-white'
                          : 'bg-white border-slate-300 hover:border-slate-900 text-slate-900'
                      }`}
                    >
                      <div className="text-[11px] font-black leading-tight">{preset.label}</div>
                      <div className={`text-[10px] mt-0.5 leading-tight ${active ? 'text-blue-100' : 'text-slate-500'}`}>
                        {preset.hint}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 4 Live Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                    <span>Tempo i ton</span>
                    <span className="font-mono-nums text-blue-700">
                      {(settings.musicSpeed / 100).toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={70}
                    max={125}
                    step={1}
                    value={settings.musicSpeed}
                    aria-label="Tempo i ton muzyki"
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      onUpdateSettings({ musicSpeed: val, slowedReverb: val < 95 });
                    }}
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>Wolno (0.70×)</span>
                    <span>Szybko (1.25×)</span>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                    <span>Pogłos (Reverb)</span>
                    <span className="font-mono-nums text-blue-700">{settings.musicReverb}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={settings.musicReverb}
                    aria-label="Poziom pogłosu muzyki"
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      onUpdateSettings({ musicReverb: val, slowedReverb: val >= 35 || settings.musicSpeed < 95 });
                    }}
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>Sucho</span>
                    <span>Duża hala</span>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                    <span>Bass Boost</span>
                    <span className="font-mono-nums text-blue-700">
                      +{(settings.musicBass * 0.1).toFixed(1)} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={settings.musicBass}
                    aria-label="Podbicie basu muzyki"
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      onUpdateSettings({ musicBass: val, bassBoost: val > 5 });
                    }}
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>Brak (0 dB)</span>
                    <span>Mocny (+10 dB)</span>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                    <span>Ciepły filtr (Lo-fi)</span>
                    <span className="font-mono-nums text-blue-700">{settings.musicWarmth}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={settings.musicWarmth}
                    aria-label="Ciepły filtr muzyki"
                    onChange={(e) => onUpdateSettings({ musicWarmth: Number(e.target.value) })}
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>Jasno</span>
                    <span>Ciepły tape</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Custom Music Upload from Device */}
            <div className="mt-3 p-3.5 rounded-xl bg-blue-50 border border-blue-300 space-y-2.5">
              <div>
                <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                  Wgraj własną muzykę z urządzenia
                </div>
                <div className="text-[11px] text-slate-600">
                  Pliki (MP3, WAV, OGG, M4A · maks. 25 MB) zapisują się lokalnie tylko na Twoim urządzeniu.
                </div>
              </div>

              <input
                ref={lobbyFileRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => handleFileSelected('lobby', e)}
              />
              <input
                ref={battleFileRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => handleFileSelected('battle', e)}
              />

              {(
                [
                  ['lobby', 'Muzyka w Lobby', lobbyFileRef],
                  ['battle', 'Muzyka w Bitwie (po odliczaniu)', battleFileRef],
                ] as const
              ).map(([slot, label, inputRef]) => {
                const trackName = customTrackNames[slot];
                const isBusy = busySlot === slot;
                return (
                  <div
                    key={slot}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg bg-white border border-slate-200"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900">{label}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {trackName ? trackName : 'Domyślna ścieżka gry'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => inputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{isBusy ? 'Zapisywanie...' : 'Wgraj plik'}</span>
                      </button>
                      {trackName && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleClear(slot)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                          title="Przywróć domyślną muzykę"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Przywróć</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {uploadError && (
                <div className="text-xs font-semibold text-red-900 bg-red-50 border border-red-400 rounded-lg px-3 py-2">
                  {uploadError}
                </div>
              )}
            </div>
          </section>

          {/* 3. Battle & Display */}
          <section className="pt-5 border-t border-slate-200">
            <h3 className="text-xs font-extrabold text-blue-700 mb-2.5 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" />
              <span>Bitwa i wyświetlanie</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <ToggleRow
                label="Kontury i wyrazistość postaci"
                description="Mocne obrysy i pierścienie pod wojownikami"
                checked={settings.fighterHighlight}
                onChange={(v) => onUpdateSettings({ fighterHighlight: v })}
              />
              <ToggleRow
                label="Powiadomienia o eliminacjach"
                description="Lista zabójstw na żywo oraz baner za KO"
                checked={settings.showKillFeed}
                onChange={(v) => onUpdateSettings({ showKillFeed: v })}
              />
              <ToggleRow
                label="Liczby obrażeń i napisy"
                description="Wyskakujące trafienia i efekty na arenie"
                checked={settings.showDamageNumbers}
                onChange={(v) => onUpdateSettings({ showDamageNumbers: v })}
              />
              <ToggleRow
                label="Nicki nad postaciami"
                description="Wyświetlaj imiona graczy i botów w walce"
                checked={settings.showNicknames}
                onChange={(v) => onUpdateSettings({ showNicknames: v })}
              />
              <ToggleRow
                label="Minimapa (radar)"
                description="Podgląd całej areny i pozycji przeciwników"
                checked={settings.showMinimap}
                onChange={(v) => onUpdateSettings({ showMinimap: v })}
              />
              <ToggleRow
                label="Wstrząsy kamery"
                description="Dynamiczne drgnięcie przy mocnych ciosach"
                checked={settings.cameraShake}
                onChange={(v) => onUpdateSettings({ cameraShake: v })}
              />
            </div>
          </section>

          {/* 4. Performance & Controls */}
          <section className="pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <h3 className="text-xs font-extrabold text-blue-700 mb-2 flex items-center gap-1.5">
                <Monitor className="w-3.5 h-3.5" />
                <span>Jakość grafiki</span>
              </h3>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
                {(
                  [
                    ['low', 'Niska'],
                    ['medium', 'Średnia'],
                    ['high', 'Wysoka'],
                  ] as const
                ).map(([qKey, label]) => (
                  <button
                    key={qKey}
                    type="button"
                    onClick={() => onUpdateSettings({ graphicsQuality: qKey })}
                    className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      settings.graphicsQuality === qKey
                        ? 'bg-blue-700 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-extrabold text-blue-700 mb-2 flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5" />
                <span>Sterowanie dotykowe</span>
              </h3>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
                {(
                  [
                    ['auto', 'Auto'],
                    ['on', 'Włączone'],
                    ['off', 'Wyłączone'],
                  ] as const
                ).map(([tKey, label]) => (
                  <button
                    key={tKey}
                    type="button"
                    onClick={() => onUpdateSettings({ touchMode: tKey })}
                    className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      settings.touchMode === tKey
                        ? 'bg-blue-700 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 5. Profile & Reset */}
          <section className="pt-5 border-t border-slate-200">
            <h3 className="text-xs font-extrabold text-blue-700 mb-2.5 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              <span>Profil gracza</span>
            </h3>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <input
                type="text"
                maxLength={18}
                value={nickInput}
                onChange={(e) => setNickInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveNickname();
                }}
                placeholder="Twój nick w grze"
                aria-label="Twój nick w grze"
                className="flex-1 px-3 py-2 text-sm font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-blue-700"
              />
              <button
                type="button"
                onClick={handleSaveNickname}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Check className="w-4 h-4" />
                <span>{nickSaved ? 'Zapisano!' : 'Zapisz nick'}</span>
              </button>
              <button
                type="button"
                onClick={onResetSettings}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Domyślne</span>
              </button>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 cursor-pointer"
          >
            Gotowe
          </button>
        </div>
      </div>
    </div>
  );
};

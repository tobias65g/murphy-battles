import React, { useState } from 'react';
import { Copy, Check, UserPlus, Swords, Trash2, Users, Globe, Bot, Crown, Play, LogOut, ShieldPlus } from 'lucide-react';
import {
  ARENA_MAPS,
  ArenaMapDefinition,
  BOT_DIFFICULTY_ORDER,
  BotDifficulty,
  FIGHTERS,
  MATCH_MUTATOR_CONFIG,
  MATCH_MUTATOR_ORDER,
  MatchMutatorChoice,
  getBotDifficultySpec,
  getFighterById,
  normalizeMutatorChoice,
} from '../shared/gameData';
import { TeamMode } from '../shared/combatEngine';
import { FriendEntry, PlayerSaveData } from '../utils/playerStore';
import { FighterSprite } from './FighterSprite';
import { RarityEmblem } from './RarityEmblem';

export interface SquadMemberView {
  kind: 'human' | 'bot';
  playerId: string;
  nickname: string;
  fighterId: string;
  skinId: string;
  level: number;
  weaponId: string;
}

export interface SquadLobbyState {
  id: string;
  code: string;
  leaderId: string;
  teamMode: TeamMode;
  mapId: ArenaMapDefinition['id'];
  members: SquadMemberView[];
}

interface FriendsViewProps {
  save: PlayerSaveData;
  wsConnected: boolean;
  onlineCount: number;
  friends: FriendEntry[];
  queueWaiting: boolean;
  privateRoomCode: string | null;
  squad: SquadLobbyState | null;
  onUpdateNickname: (nickname: string) => void;
  onAddFriend: (codeOrName: string) => void;
  onRemoveFriend: (playerId: string) => void;
  onChallengeFriend: (playerId: string) => void;
  onInviteToSquad: (playerId: string) => void;
  onCreateSquad: (teamMode: TeamMode, mapId: ArenaMapDefinition['id']) => void;
  onJoinSquad: (code: string) => void;
  onLeaveSquad: () => void;
  onAddBotToSquad: (fighterId?: string) => void;
  onRemoveSquadMember: (playerId: string) => void;
  onSetSquadConfig: (teamMode: TeamMode, mapId: ArenaMapDefinition['id']) => void;
  onStartSquadMatch: (fighterCount: number) => void;
  onJoinQueue: () => void;
  onLeaveQueue: () => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onCancelRoom: () => void;
  onSelectBotDifficulty: (difficulty: BotDifficulty) => void;
  onSelectMutator: (mutator: MatchMutatorChoice) => void;
  onStartOnlineBotMatch: (
    botFighterId: string,
    mapId: ArenaMapDefinition['id'],
    fighterCount: number,
    teamMode: TeamMode,
    botDifficulty?: BotDifficulty,
    mutator?: MatchMutatorChoice
  ) => void;
}

export const FriendsView: React.FC<FriendsViewProps> = ({
  save,
  wsConnected,
  onlineCount,
  friends,
  queueWaiting,
  privateRoomCode,
  squad,
  onUpdateNickname,
  onAddFriend,
  onRemoveFriend,
  onChallengeFriend,
  onInviteToSquad,
  onCreateSquad,
  onJoinSquad,
  onLeaveSquad,
  onAddBotToSquad,
  onRemoveSquadMember,
  onSetSquadConfig,
  onStartSquadMatch,
  onJoinQueue,
  onLeaveQueue,
  onCreateRoom,
  onJoinRoom,
  onCancelRoom,
  onSelectBotDifficulty,
  onSelectMutator,
  onStartOnlineBotMatch,
}) => {
  const [nicknameInput, setNicknameInput] = useState(save.nickname);
  const [friendInput, setFriendInput] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [squadCodeInput, setSquadCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [squadCopied, setSquadCopied] = useState(false);

  const [onlineBotId, setOnlineBotId] = useState<string>('murphy-o');
  const [onlineBotMapId, setOnlineBotMapId] = useState<ArenaMapDefinition['id']>(save.selectedMapId);
  const [onlineBotMode, setOnlineBotMode] = useState<TeamMode>(save.selectedTeamMode || 'solo');
  const [onlineBotCount, setOnlineBotCount] = useState<number>(save.selectedBotCount || 4);
  const [squadTotalPlayers, setSquadTotalPlayers] = useState<number>(6);
  const [allyBotChoice, setAllyBotChoice] = useState<string>('admiros');

  const activeFighter = getFighterById(save.selectedFighterId);
  const isSquadLeader = squad ? squad.leaderId === save.playerId : false;
  const activeDifficulty: BotDifficulty = save.selectedBotDifficulty || 'normal';
  const activeDiffSpec = getBotDifficultySpec(activeDifficulty);
  const activeMutator: MatchMutatorChoice = normalizeMutatorChoice(save.selectedMutator);

  const renderMutatorSelect = (disabled = false) => (
    <select
      disabled={disabled}
      value={activeMutator}
      onChange={(e) => onSelectMutator(normalizeMutatorChoice(e.target.value))}
      aria-label="Modyfikator bitwy"
      className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 disabled:opacity-65 focus:outline-none focus:border-blue-700"
    >
      <option value="random">Losowy (niespodzianka)</option>
      {MATCH_MUTATOR_ORDER.map((mId) => {
        const spec = MATCH_MUTATOR_CONFIG[mId];
        return (
          <option key={mId} value={mId}>
            {spec.label} — {spec.description}
          </option>
        );
      })}
    </select>
  );

  const renderDifficultyPicker = (disabled = false) => (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
      {BOT_DIFFICULTY_ORDER.map((diffId) => {
        const spec = getBotDifficultySpec(diffId);
        const selected = activeDifficulty === diffId;
        const activeTone =
          diffId === 'easy'
            ? 'bg-emerald-600 border-emerald-700 text-white'
            : diffId === 'normal'
              ? 'bg-blue-700 border-blue-800 text-white'
              : diffId === 'hard'
                ? 'bg-amber-500 border-amber-600 text-slate-950'
                : 'bg-rose-600 border-rose-700 text-white';
        return (
          <button
            key={diffId}
            type="button"
            disabled={disabled}
            onClick={() => onSelectBotDifficulty(diffId)}
            className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer disabled:opacity-65 whitespace-nowrap inline-flex items-center justify-center gap-1 ${
              selected
                ? activeTone
                : 'bg-white border-slate-300 text-slate-700 hover:border-slate-900'
            }`}
          >
            <span>{spec.shortLabel}</span>
            <span className="font-mono-nums text-[9px] opacity-90">
              ×{spec.coinMultiplier.toFixed(1)}
            </span>
          </button>
        );
      })}
    </div>
  );

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(save.friendCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleCopySquadCode = () => {
    if (!squad) return;
    navigator.clipboard?.writeText(squad.code).catch(() => {});
    setSquadCopied(true);
    setTimeout(() => setSquadCopied(false), 1800);
  };

  const handleSaveNickname = (e: React.FormEvent) => {
    e.preventDefault();
    if (nicknameInput.trim()) {
      onUpdateNickname(nicknameInput.trim());
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendInput.trim()) return;
    onAddFriend(friendInput.trim());
    setFriendInput('');
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-300/80">
        <div>
          <p className="text-sm font-medium text-blue-700">
            Rozgrywka drużynowa i 1v1 na żywo
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 mt-1">
            Lobby Drużyny (Duo/Trio) i Znajomi
          </h1>
          <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl">
            Stwórz lobby drużynowe, zaproś znajomego do wspólnego zespołu albo dobierz Bota Sojusznika i ruszcie na arenę Brawl!
          </p>
        </div>

        <div className="flex items-center gap-2.5 text-sm text-slate-700 shrink-0 bg-white border border-slate-300 px-3.5 py-2 rounded-lg">
          <Globe className="w-4 h-4 text-blue-700" />
          <span className="font-medium">
            {wsConnected ? `Połączono · Online: ${onlineCount}` : 'Łączenie z serwerem...'}
          </span>
        </div>
      </div>

      {/* SQUAD LOBBY HERO PANEL */}
      <div className="mt-8 bg-white border-2 border-slate-900 rounded-xl p-6 shadow-[4px_4px_0px_#0f172a]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="text-xs font-bold text-blue-700">
              Wspólna drużyna (Solo / Duo / Trio)
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
              {squad ? `Lobby Drużyny · Kod: ${squad.code}` : 'Stwórz lub dołącz do Lobby Drużyny'}
            </h2>
          </div>

          {squad ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopySquadCode}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {squadCopied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{squadCopied ? 'Skopiowano kod' : `Kod: ${squad.code}`}</span>
              </button>
              <button
                type="button"
                onClick={onLeaveSquad}
                className="px-3 py-1.5 rounded-lg border border-red-300 bg-red-50 hover:bg-red-100 text-xs font-bold text-red-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Opuść lobby</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!wsConnected}
                onClick={() => onCreateSquad('duo', save.selectedMapId)}
                className="px-4 py-2 bg-blue-700 text-white text-sm font-bold rounded-xl hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-400 inline-flex items-center gap-2 cursor-pointer shadow-[2px_2px_0px_#0f172a]"
              >
                <Users className="w-4 h-4" />
                <span>Utwórz Lobby Drużyny</span>
              </button>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (squadCodeInput.trim()) onJoinSquad(squadCodeInput.trim());
                }}
                className="flex gap-1.5"
              >
                <input
                  type="text"
                  value={squadCodeInput}
                  onChange={(e) => setSquadCodeInput(e.target.value.toUpperCase())}
                  maxLength={6}
                  placeholder="Kod drużyny..."
                  className="w-32 px-3 py-2 text-sm border border-slate-300 rounded-xl font-mono-nums uppercase focus:outline-none focus:border-blue-700"
                />
                <button
                  type="submit"
                  disabled={!wsConnected || !squadCodeInput.trim()}
                  className="px-3.5 py-2 bg-slate-900 text-white text-sm font-bold rounded-xl hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 cursor-pointer"
                >
                  Dołącz
                </button>
              </form>
            </div>
          )}
        </div>

        {squad ? (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Squad Slots (up to 3 members) */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[0, 1, 2].map((slotIdx) => {
                const maxAllowed = squad.teamMode === 'trio' ? 3 : squad.teamMode === 'duo' ? 2 : 1;
                const member = squad.members[slotIdx];
                if (slotIdx >= maxAllowed && !member) {
                  return (
                    <div
                      key={slotIdx}
                      className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 flex flex-col items-center justify-center text-center min-h-[150px]"
                    >
                      <span className="text-xs font-semibold text-slate-400">
                        Zablokowane w trybie {squad.teamMode.toUpperCase()}
                      </span>
                    </div>
                  );
                }
                if (!member) {
                  return (
                    <div
                      key={slotIdx}
                      className="rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/40 p-4 flex flex-col items-center justify-center text-center min-h-[150px]"
                    >
                      <span className="text-xs font-bold text-blue-800">Wolne miejsce w drużynie</span>
                      <span className="text-[11px] text-slate-500 mt-1">
                        Zaproś znajomego z listy poniżej albo dodaj Bota Sojusznika
                      </span>
                    </div>
                  );
                }
                const fDef = getFighterById(member.fighterId);
                return (
                  <div
                    key={member.playerId}
                    className="rounded-xl border-2 border-slate-900 bg-slate-50 p-3.5 flex flex-col items-center text-center relative shadow-[2px_2px_0px_#0f172a]"
                  >
                    {member.playerId === squad.leaderId && (
                      <span className="absolute top-2 left-2 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-300 border border-amber-700 text-[9px] font-extrabold text-slate-950">
                        <Crown className="w-2.5 h-2.5" />
                        Lider
                      </span>
                    )}
                    {member.kind === 'bot' && (
                      <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-indigo-100 border border-indigo-400 text-[9px] font-bold text-indigo-900">
                        BOT
                      </span>
                    )}
                    {isSquadLeader && member.playerId !== save.playerId && (
                      <button
                        type="button"
                        onClick={() => onRemoveSquadMember(member.playerId)}
                        className="absolute top-2 right-2 p-1 rounded bg-white border border-slate-300 text-slate-500 hover:text-red-600 cursor-pointer"
                        title="Usuń z drużyny"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}

                    <div className="mt-3">
                      <FighterSprite fighterId={member.fighterId} skinId={member.skinId} size={68} motion="idle" />
                    </div>
                    <div className="mt-2 font-bold text-sm text-slate-900 truncate max-w-full">
                      {member.nickname}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-600">
                      <span>{fDef.name}</span>
                      <RarityEmblem rarity={fDef.rarity} size={13} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Squad Controls (Leader configures mode, map, add bot, launch!) */}
            <div className="lg:col-span-5 space-y-3.5 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div>
                <div className="text-xs font-bold text-slate-700 mb-1.5">Tryb Drużyny</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['solo', 'duo', 'trio'] as TeamMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      disabled={!isSquadLeader}
                      onClick={() => onSetSquadConfig(m, squad.mapId)}
                      className={`py-2 rounded-lg text-xs font-extrabold uppercase border transition-colors cursor-pointer disabled:opacity-65 ${
                        squad.teamMode === m
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-white border-slate-300 text-slate-700 hover:border-slate-900'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Mapa</label>
                  <select
                    disabled={!isSquadLeader}
                    value={squad.mapId}
                    onChange={(e) =>
                      onSetSquadConfig(squad.teamMode, e.target.value as ArenaMapDefinition['id'])
                    }
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                  >
                    {ARENA_MAPS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Gracze na mapie</label>
                  <select
                    disabled={!isSquadLeader}
                    value={squadTotalPlayers}
                    onChange={(e) => setSquadTotalPlayers(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                  >
                    {(squad.teamMode === 'trio'
                      ? [6, 9]
                      : squad.teamMode === 'duo'
                        ? [4, 6, 8, 10]
                        : [2, 4, 6, 8, 10]
                    ).map((c) => (
                      <option key={c} value={c}>
                        {c} osób
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 mb-1">
                  <span>Trudność botów</span>
                  <span className="font-mono-nums text-amber-700">
                    Monety ×{activeDiffSpec.coinMultiplier.toFixed(1)}
                  </span>
                </div>
                {renderDifficultyPicker(!isSquadLeader)}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Modyfikator bitwy
                </label>
                {renderMutatorSelect(!isSquadLeader)}
              </div>

              {isSquadLeader && squad.members.length < 3 && (
                <div className="pt-2 border-t border-slate-200 flex gap-2">
                  <select
                    value={allyBotChoice}
                    onChange={(e) => setAllyBotChoice(e.target.value)}
                    className="flex-1 min-w-0 px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                  >
                    {FIGHTERS.map((f) => (
                      <option key={f.id} value={f.id}>
                        Bot: {f.name} ({f.rarity})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onAddBotToSquad(allyBotChoice)}
                    className="px-3 py-2 bg-indigo-700 text-white text-xs font-bold rounded-lg hover:bg-indigo-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <ShieldPlus className="w-3.5 h-3.5" />
                    <span>+ Bot Sojusznik</span>
                  </button>
                </div>
              )}

              {isSquadLeader ? (
                <button
                  type="button"
                  onClick={() => onStartSquadMatch(squadTotalPlayers)}
                  className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>Start Bitwy Drużynowej ({squad.teamMode.toUpperCase()})</span>
                </button>
              ) : (
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-900 text-center">
                  Oczekiwanie na lidera drużyny, aż uruchomi bitwę...
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-600 mt-3">
            Kliknij <strong>Utwórz Lobby Drużyny</strong>, aby utworzyć zespół Duo lub Trio ze znajomym albo z botem po Twojej stronie!
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8 items-start">
        {/* Left column: Profile & Online Matchmaking */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border-2 border-slate-900 rounded-2xl p-6 shadow-[4px_4px_0px_#0f172a]">
            <h2 className="text-lg font-bold text-slate-900">Twój profil w zeszycie</h2>
            <div className="mt-4 flex items-center gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2 shrink-0">
                <FighterSprite
                  fighterId={save.selectedFighterId}
                  skinId={save.equippedSkins[save.selectedFighterId] || 'default'}
                  size={68}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900 truncate">{activeFighter.name}</span>
                  <RarityEmblem rarity={activeFighter.rarity} size={15} />
                </div>
                <div className="text-xs text-slate-500 mt-1">Twój kod znajomego</div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono-nums font-bold text-base text-slate-900">{save.friendCode}</span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="p-1 rounded-md border border-slate-300 hover:bg-slate-100 text-slate-700 cursor-pointer"
                    title="Kopiuj kod"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <div className="text-xs text-slate-500 mt-1 font-mono-nums">
                  Wygrane: {save.wins} · Mecze: {save.matchesPlayed}
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveNickname} className="mt-4 flex gap-2">
              <input
                type="text"
                value={nicknameInput}
                onChange={(e) => setNicknameInput(e.target.value)}
                maxLength={20}
                placeholder="Twój nick..."
                className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                Zapisz nick
              </button>
            </form>
          </div>

          <div className="bg-white border-2 border-slate-900 rounded-2xl p-6 shadow-[4px_4px_0px_#0f172a]">
            <h2 className="text-lg font-bold text-slate-900">Walka 1v1 i Boty Online</h2>
            <p className="text-xs text-slate-600 mt-1">
              Wygrana z graczem online daje +95 monet, a z botami online zalicza zadania sieciowe.
            </p>

            <div className="mt-4 space-y-4">
              {!queueWaiting ? (
                <button
                  type="button"
                  disabled={!wsConnected || Boolean(privateRoomCode)}
                  onClick={onJoinQueue}
                  className="w-full py-2.5 px-4 bg-blue-700 text-white text-sm font-semibold rounded-xl hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-400 flex items-center justify-center gap-2 cursor-pointer shadow-[2px_2px_0px_#0f172a]"
                >
                  <Swords className="w-4 h-4" />
                  <span>Szybki mecz 1v1 Online</span>
                </button>
              ) : (
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-3">
                  <div className="text-sm font-medium text-blue-900">Szukanie przeciwnika online...</div>
                  <button
                    type="button"
                    onClick={onLeaveQueue}
                    className="px-3 py-1.5 bg-white border border-slate-300 rounded-md text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    Anuluj
                  </button>
                </div>
              )}

              {/* Optional Online Bot Mode */}
              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
                    <Bot className="w-4 h-4 text-indigo-700" />
                    <span>Boty Online (Solo / Duo / Trio)</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={onlineBotMode}
                    onChange={(e) => {
                      const m = e.target.value as TeamMode;
                      setOnlineBotMode(m);
                      if (m === 'trio') setOnlineBotCount(6);
                      else if (m === 'duo' && onlineBotCount < 4) setOnlineBotCount(4);
                    }}
                    className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                  >
                    <option value="solo">Tryb Solo</option>
                    <option value="duo">Tryb Duo (z botem)</option>
                    <option value="trio">Tryb Trio (z botami)</option>
                  </select>
                  <select
                    value={onlineBotId}
                    onChange={(e) => setOnlineBotId(e.target.value)}
                    aria-label="Wybierz bota online"
                    className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                  >
                    <option value="none">Bez (losowi rywale)</option>
                    {FIGHTERS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.rarity})
                      </option>
                    ))}
                  </select>
                  <select
                    value={onlineBotMapId}
                    onChange={(e) => setOnlineBotMapId(e.target.value as ArenaMapDefinition['id'])}
                    aria-label="Wybierz mapę online"
                    className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                  >
                    {ARENA_MAPS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={onlineBotCount}
                    onChange={(e) => setOnlineBotCount(Number(e.target.value))}
                    aria-label="Liczba osób w bitwie"
                    className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                  >
                    {(onlineBotMode === 'trio' ? [6, 9] : onlineBotMode === 'duo' ? [4, 6, 8, 10] : [2, 3, 4, 6, 8, 10]).map((c) => (
                      <option key={c} value={c}>
                        {c} osób
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                    <span>Poziom trudności botów</span>
                    <span className="font-mono-nums text-amber-700">
                      Monety ×{activeDiffSpec.coinMultiplier.toFixed(1)}
                    </span>
                  </div>
                  {renderDifficultyPicker(false)}
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Modyfikator bitwy
                  </label>
                  {renderMutatorSelect(false)}
                </div>

                <button
                  type="button"
                  disabled={!wsConnected || queueWaiting || Boolean(privateRoomCode)}
                  onClick={() =>
                    onStartOnlineBotMatch(
                      onlineBotId,
                      onlineBotMapId,
                      onlineBotCount,
                      onlineBotMode,
                      activeDifficulty,
                      activeMutator
                    )
                  }
                  className="w-full py-2.5 px-4 bg-indigo-700 text-white text-sm font-semibold rounded-xl hover:bg-indigo-800 disabled:bg-slate-200 disabled:text-slate-400 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Bot className="w-4 h-4" />
                  <span>
                    Graj Online {onlineBotMode.toUpperCase()} ({onlineBotCount} os. · {activeDiffSpec.shortLabel})
                  </span>
                </button>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <div className="text-xs font-semibold text-slate-700 mb-2">Pokój prywatny 1v1 z kodem</div>
                {privateRoomCode ? (
                  <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-300 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-amber-800">Podaj ten kod znajomemu:</div>
                      <div className="font-mono-nums font-bold text-lg text-slate-900">{privateRoomCode}</div>
                    </div>
                    <button
                      type="button"
                      onClick={onCancelRoom}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded-md text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                    >
                      Zamknij pokój
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      disabled={!wsConnected || queueWaiting}
                      onClick={onCreateRoom}
                      className="px-4 py-2 bg-white border border-slate-900 text-slate-900 text-sm font-semibold rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                    >
                      Utwórz pokój
                    </button>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (roomCodeInput.trim()) onJoinRoom(roomCodeInput.trim());
                      }}
                      className="flex flex-1 gap-2"
                    >
                      <input
                        type="text"
                        value={roomCodeInput}
                        onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                        maxLength={6}
                        placeholder="Kod pokoju..."
                        className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-nums uppercase focus:outline-none focus:border-blue-700"
                      />
                      <button
                        type="submit"
                        disabled={!wsConnected || !roomCodeInput.trim()}
                        className="px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 whitespace-nowrap cursor-pointer"
                      >
                        Dołącz
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Friends List */}
        <div className="lg:col-span-7 bg-white border-2 border-slate-900 rounded-2xl p-6 shadow-[4px_4px_0px_#0f172a]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-700" />
              <h2 className="text-lg font-bold text-slate-900">
                Lista znajomych ({friends.length})
              </h2>
            </div>

            <form onSubmit={handleAdd} className="flex gap-2">
              <input
                type="text"
                value={friendInput}
                onChange={(e) => setFriendInput(e.target.value)}
                placeholder="Kod np. ANTEK-4821 lub nick"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg w-52 focus:outline-none focus:border-blue-700"
              />
              <button
                type="submit"
                disabled={!wsConnected || !friendInput.trim()}
                className="px-4 py-2 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-400 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Dodaj</span>
              </button>
            </form>
          </div>

          {friends.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <p className="font-medium text-slate-700">Nie masz jeszcze dodanych znajomych.</p>
              <p className="text-sm mt-1">
                Otwórz drugą kartę przeglądarki lub wyślij swój kod <strong className="font-mono-nums text-slate-900">{save.friendCode}</strong> koledze, aby dodać się nawzajem i grać w jednej drużynie!
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 mt-2">
              {friends.map((friend) => (
                <div
                  key={friend.playerId}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-1.5 shrink-0">
                      <FighterSprite
                        fighterId={friend.fighterId}
                        skinId={friend.skinId}
                        size={52}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{friend.nickname}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-2 font-mono-nums">
                        <span>{friend.friendCode}</span>
                        <span aria-hidden="true">·</span>
                        <span className={friend.online ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                          {friend.inMatch ? 'W trakcie walki' : friend.online ? 'Online' : 'Offline'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{friend.wins} wygr.</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!friend.online || friend.inMatch || !wsConnected}
                      onClick={() => onInviteToSquad(friend.playerId)}
                      className="px-3 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Do Drużyny</span>
                    </button>
                    <button
                      type="button"
                      disabled={!friend.online || friend.inMatch || !wsConnected}
                      onClick={() => onChallengeFriend(friend.playerId)}
                      className="px-3 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 disabled:bg-slate-100 disabled:text-slate-400 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      <span>Wyzwij 1v1</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFriend(friend.playerId)}
                      className="p-2 border border-slate-200 rounded-lg text-slate-500 hover:text-red-600 hover:border-red-200 cursor-pointer"
                      aria-label={`Usuń ${friend.nickname}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

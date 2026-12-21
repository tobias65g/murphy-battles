import React, { useEffect, useState } from 'react';
import { Calendar, CalendarRange, CheckCircle2, Clock, Gift, RefreshCw } from 'lucide-react';
import {
  DAILY_BONUS_COINS,
  PlayerSaveData,
  QUESTS,
  WEEKLY_BONUS_COINS,
  getActiveDailyState,
  getActiveWeeklyState,
  getClaimableQuestCount,
  getDailyQuestsForDate,
  getMsUntilNextDailyReset,
  getMsUntilNextWeeklyReset,
  getTodayDateKey,
  getWeekKey,
  getWeeklyQuestsForWeek,
} from '../utils/playerStore';
import { SpinningCoinIcon } from './CoinBadge';
import { IconQuests, IconSword } from './GameIcons';

interface QuestsViewProps {
  save: PlayerSaveData;
  onClaimQuest: (questId: string) => void;
  onClaimDailyQuest: (questId: string) => void;
  onClaimDailyBonus: () => void;
  onClaimWeeklyQuest: (questId: string) => void;
  onClaimWeeklyBonus: () => void;
  onGoToArena: () => void;
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatWeeklyCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  if (days > 0) return `${days}d ${String(h).padStart(2, '0')}g ${String(m).padStart(2, '0')}m`;
  return formatCountdown(ms);
}

export const QuestsView: React.FC<QuestsViewProps> = ({
  save,
  onClaimQuest,
  onClaimDailyQuest,
  onClaimDailyBonus,
  onClaimWeeklyQuest,
  onClaimWeeklyBonus,
  onGoToArena,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const dateKey = getTodayDateKey(now);
  const daily = getActiveDailyState(save, dateKey);
  const dailyQuests = getDailyQuestsForDate(dateKey);
  const claimedDailyCount = dailyQuests.filter((q) => daily.claimedIds.includes(q.id)).length;
  const allDailyClaimed = claimedDailyCount === dailyQuests.length;
  const canClaimDailyBonus = allDailyClaimed && !daily.bonusClaimed;
  const dailyResetCountdown = formatCountdown(getMsUntilNextDailyReset(now));

  const weekKey = getWeekKey(now);
  const weekly = getActiveWeeklyState(save, weekKey);
  const weeklyQuests = getWeeklyQuestsForWeek(weekKey);
  const claimedWeeklyCount = weeklyQuests.filter((q) => weekly.claimedIds.includes(q.id)).length;
  const allWeeklyClaimed = claimedWeeklyCount === weeklyQuests.length;
  const canClaimWeeklyBonus = allWeeklyClaimed && !weekly.bonusClaimed;
  const weeklyResetCountdown = formatWeeklyCountdown(getMsUntilNextWeeklyReset(now));

  const claimableTotal = getClaimableQuestCount(save);

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-7">
      {/* Notebook Header */}
      <div className="bg-white border-2 border-slate-900 rounded-xl p-5 sm:p-6 shadow-[4px_4px_0px_#0f172a] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-amber-300 border-2 border-slate-900 flex items-center justify-center shrink-0 shadow-[2px_2px_0px_#0f172a]">
            <IconQuests size={26} />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
              Zadania z Zeszytu
            </h1>
            <p className="text-sm text-slate-600 mt-0.5 font-medium">
              Zadania dzienne odświeżają się o północy, tygodniowe w każdy poniedziałek — plus stała seria wygranych.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm shrink-0">
          <span className="inline-flex items-center gap-1.5 bg-amber-50 border-2 border-slate-900 px-3 py-1.5 rounded-xl font-black shadow-[2px_2px_0px_#0f172a]">
            <SpinningCoinIcon size={16} />
            <span className="font-mono-nums text-slate-900">{save.coins}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 bg-blue-50 border-2 border-blue-800 px-3 py-1.5 rounded-xl text-xs font-extrabold text-blue-950">
            <Clock className="w-3.5 h-3.5 text-blue-700" />
            <span>Dzień:</span>
            <span className="font-mono-nums">{dailyResetCountdown}</span>
          </span>
          {claimableTotal > 0 && (
            <span className="inline-flex items-center gap-1 bg-emerald-600 border-2 border-slate-900 text-white px-2.5 py-1.5 rounded-xl text-xs font-black">
              Do odbioru: {claimableTotal}
            </span>
          )}
        </div>
      </div>

      {/* DAILY QUESTS SECTION */}
      <div className="mt-7">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-700" />
            <h2 className="text-lg sm:text-xl font-black text-slate-900">
              Zadania Dzienne ({dateKey})
            </h2>
          </div>
          <span className="text-xs font-extrabold text-slate-600 font-mono-nums">
            Ukończono: {claimedDailyCount}/{dailyQuests.length}
          </span>
        </div>

        {/* Daily Bonus Banner */}
        <div
          className={`mb-4 rounded-2xl border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            canClaimDailyBonus
              ? 'bg-amber-300 border-slate-900 shadow-[4px_4px_0px_#0f172a]'
              : daily.bonusClaimed
                ? 'bg-emerald-50 border-emerald-700'
                : 'bg-amber-50 border-slate-900 shadow-[3px_3px_0px_#0f172a]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white border-2 border-slate-900 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 text-amber-600" />
            </div>
            <div className="min-w-0">
              <div className={`text-sm font-black ${canClaimDailyBonus ? 'text-slate-950' : 'text-slate-900'}`}>
                Premia Dnia: +{DAILY_BONUS_COINS} monet
              </div>
              <div className={`text-xs font-medium ${canClaimDailyBonus ? 'text-slate-900/90' : 'text-slate-700'}`}>
                {daily.bonusClaimed
                  ? 'Dzisiejsza premia już wpadła na konto. Kolejna po północy!'
                  : allDailyClaimed
                    ? 'Wszystkie 3 zadania dnia zaliczone — odbierz bonus!'
                    : 'Odbierz wszystkie 3 zadania dzienne, żeby odblokować bonus.'}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                {[0, 1, 2].map((idx) => (
                  <span
                    key={idx}
                    className={`h-2 w-12 rounded-full border border-slate-900 transition-colors ${
                      idx < claimedDailyCount ? 'bg-emerald-500' : 'bg-white'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="shrink-0">
            {daily.bonusClaimed ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border-2 border-emerald-700 text-xs font-black text-emerald-800">
                <CheckCircle2 className="w-4 h-4" />
                <span>Odebrano</span>
              </span>
            ) : canClaimDailyBonus ? (
              <button
                type="button"
                onClick={onClaimDailyBonus}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border-2 border-slate-900 text-sm font-black inline-flex items-center gap-1.5 cursor-pointer shadow-[2px_2px_0px_#0f172a]"
              >
                <Gift className="w-4 h-4" />
                <span>Odbierz +{DAILY_BONUS_COINS}</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-mono-nums font-bold text-slate-600">
                {claimedDailyCount} / 3
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {dailyQuests.map((q) => {
            const rawProgress = q.getProgress(daily);
            const progress = Math.min(q.target, rawProgress);
            const pct = Math.round((progress / q.target) * 100);
            const claimed = daily.claimedIds.includes(q.id);
            const canClaim = !claimed && rawProgress >= q.target;

            return (
              <article
                key={q.id}
                className={`rounded-2xl border-2 p-4 flex flex-col justify-between transition-transform ${
                  canClaim
                    ? 'bg-blue-50 border-blue-800 shadow-[4px_4px_0px_#1e3a8a]'
                    : claimed
                      ? 'bg-slate-50 border-slate-300 opacity-80'
                      : 'bg-white border-slate-900 shadow-[3px_3px_0px_#0f172a]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-blue-700">Dzienne</span>
                    <span className="font-mono-nums font-black text-amber-700 inline-flex items-center gap-1">
                      <SpinningCoinIcon size={14} spinning={false} />
                      <span>+{q.rewardCoins}</span>
                    </span>
                  </div>
                  <h3 className="text-base font-black text-slate-900 mt-1.5 leading-snug">
                    {q.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{q.description}</p>
                  <div className="mt-3.5">
                    <div className="flex items-center justify-between text-[11px] font-mono-nums font-bold text-slate-700 mb-1">
                      <span>Postęp</span>
                      <span>
                        {progress} / {q.target}
                      </span>
                    </div>
                    <div className="h-2.5 bg-slate-100 border border-slate-900/30 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          claimed || canClaim ? 'bg-emerald-500' : 'bg-blue-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  {claimed ? (
                    <div className="py-1.5 px-2.5 rounded-lg bg-white border border-emerald-300 text-xs font-extrabold text-emerald-700 inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Odebrane</span>
                    </div>
                  ) : canClaim ? (
                    <button
                      type="button"
                      onClick={() => onClaimDailyQuest(q.id)}
                      className="w-full py-2 px-3 bg-blue-700 hover:bg-blue-800 text-white border-2 border-slate-900 text-xs font-black rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[2px_2px_0px_#0f172a]"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Odbierz +{q.rewardCoins}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onGoToArena}
                      className="w-full py-2 px-3 bg-white border-2 border-slate-300 hover:border-slate-900 text-slate-800 text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <IconSword size={14} />
                      <span>Graj</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* WEEKLY QUESTS SECTION */}
      <div className="mt-9">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <CalendarRange className="w-4 h-4 text-emerald-700" />
            <h2 className="text-lg sm:text-xl font-black text-slate-900">
              Zadania Tygodniowe ({weekKey})
            </h2>
          </div>
          <div className="flex items-center gap-3 text-xs font-extrabold text-slate-600">
            <span className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-400 text-emerald-950 px-2.5 py-1 rounded-lg">
              <Clock className="w-3 h-3 text-emerald-700" />
              <span>Reset: {weeklyResetCountdown}</span>
            </span>
            <span className="font-mono-nums">
              Ukończono: {claimedWeeklyCount}/{weeklyQuests.length}
            </span>
          </div>
        </div>

        {/* Weekly Bonus Banner */}
        <div
          className={`mb-4 rounded-2xl border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            canClaimWeeklyBonus
              ? 'bg-emerald-300 border-slate-900 shadow-[4px_4px_0px_#0f172a]'
              : weekly.bonusClaimed
                ? 'bg-emerald-50 border-emerald-700'
                : 'bg-emerald-50/70 border-slate-900 shadow-[3px_3px_0px_#0f172a]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white border-2 border-slate-900 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 text-emerald-700" />
            </div>
            <div className="min-w-0">
              <div className={`text-sm font-black ${canClaimWeeklyBonus ? 'text-slate-950' : 'text-slate-900'}`}>
                Premia Tygodnia: +{WEEKLY_BONUS_COINS} monet
              </div>
              <div className={`text-xs font-medium ${canClaimWeeklyBonus ? 'text-slate-900/90' : 'text-slate-700'}`}>
                {weekly.bonusClaimed
                  ? 'Zgarnąłeś premię tego tygodnia! Nowy zestaw w poniedziałek.'
                  : allWeeklyClaimed
                    ? 'Wszystkie 4 zadania tygodniowe zaliczone — odbierz wielką nagrodę!'
                    : 'Ukończ wszystkie 4 zadania tygodniowe, żeby zgarnąć premię.'}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                {[0, 1, 2, 3].map((idx) => (
                  <span
                    key={idx}
                    className={`h-2 w-10 rounded-full border border-slate-900 transition-colors ${
                      idx < claimedWeeklyCount ? 'bg-emerald-600' : 'bg-white'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="shrink-0">
            {weekly.bonusClaimed ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border-2 border-emerald-700 text-xs font-black text-emerald-800">
                <CheckCircle2 className="w-4 h-4" />
                <span>Odebrano</span>
              </span>
            ) : canClaimWeeklyBonus ? (
              <button
                type="button"
                onClick={onClaimWeeklyBonus}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-emerald-300 border-2 border-slate-900 text-sm font-black inline-flex items-center gap-1.5 cursor-pointer shadow-[2px_2px_0px_#0f172a]"
              >
                <Gift className="w-4 h-4" />
                <span>Odbierz +{WEEKLY_BONUS_COINS}</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-mono-nums font-bold text-slate-600">
                {claimedWeeklyCount} / 4
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {weeklyQuests.map((q) => {
            const rawProgress = q.getProgress(weekly);
            const progress = Math.min(q.target, rawProgress);
            const pct = Math.round((progress / q.target) * 100);
            const claimed = weekly.claimedIds.includes(q.id);
            const canClaim = !claimed && rawProgress >= q.target;

            return (
              <article
                key={q.id}
                className={`rounded-2xl border-2 p-4 flex flex-col justify-between transition-colors ${
                  canClaim
                    ? 'bg-emerald-50 border-emerald-800 shadow-[4px_4px_0px_#065f46]'
                    : claimed
                      ? 'bg-slate-50 border-slate-300 opacity-80'
                      : 'bg-white border-slate-900 shadow-[3px_3px_0px_#0f172a]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-emerald-800">Tygodniowe</span>
                    <span className="font-mono-nums font-black text-amber-700 inline-flex items-center gap-1">
                      <SpinningCoinIcon size={14} spinning={false} />
                      <span>+{q.rewardCoins}</span>
                    </span>
                  </div>
                  <h3 className="text-base font-black text-slate-900 mt-1.5 leading-snug">
                    {q.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{q.description}</p>
                  <div className="mt-3.5">
                    <div className="flex items-center justify-between text-[11px] font-mono-nums font-bold text-slate-700 mb-1">
                      <span>Postęp</span>
                      <span>
                        {progress.toLocaleString('pl-PL')} / {q.target.toLocaleString('pl-PL')} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 bg-slate-100 border border-slate-900/30 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          claimed || canClaim ? 'bg-emerald-600' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  {claimed ? (
                    <div className="py-1.5 px-2.5 rounded-lg bg-white border border-emerald-300 text-xs font-extrabold text-emerald-700 inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Odebrane</span>
                    </div>
                  ) : canClaim ? (
                    <button
                      type="button"
                      onClick={() => onClaimWeeklyQuest(q.id)}
                      className="w-full py-2 px-3 bg-emerald-700 hover:bg-emerald-800 text-white border-2 border-slate-900 text-xs font-black rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[2px_2px_0px_#0f172a]"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Odbierz +{q.rewardCoins}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onGoToArena}
                      className="w-full py-2 px-3 bg-white border-2 border-slate-300 hover:border-slate-900 text-slate-800 text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <IconSword size={14} />
                      <span>Idź na arenę</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* REPEATABLE QUEST SECTION (One-time quests removed) */}
      <div className="mt-9">
        <div className="flex items-center gap-2 mb-3">
          <RefreshCw className="w-4 h-4 text-slate-700" />
          <h2 className="text-lg sm:text-xl font-black text-slate-900">
            Zadanie Powtarzalne
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {QUESTS.map((q) => {
            const rawProgress = q.getProgress(save);
            const progress = Math.min(q.target, rawProgress);
            const pct = Math.round((progress / q.target) * 100);
            const canClaim = rawProgress >= q.target;

            return (
              <article
                key={q.id}
                className={`bg-white border-2 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                  canClaim
                    ? 'border-blue-800 shadow-[4px_4px_0px_#1e3a8a]'
                    : 'border-slate-900 shadow-[3px_3px_0px_#0f172a]'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5 font-bold">
                      <RefreshCw className="w-3.5 h-3.5 text-blue-700" />
                      <span>Powtarzalne bez limitu</span>
                    </span>
                    <span className="font-mono-nums font-black text-amber-700 inline-flex items-center gap-1">
                      <SpinningCoinIcon size={15} spinning={false} />
                      <span>+{q.rewardCoins} monet</span>
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-slate-900 mt-1.5">{q.title}</h3>
                  <p className="text-sm text-slate-600 mt-1">{q.description}</p>
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs font-mono-nums font-bold text-slate-600 mb-1.5">
                      <span>Postęp</span>
                      <span>
                        {progress} / {q.target} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 bg-slate-100 border border-slate-900/25 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-200 ${
                          canClaim ? 'bg-emerald-600' : 'bg-blue-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="shrink-0 sm:w-48">
                  {canClaim ? (
                    <button
                      type="button"
                      onClick={() => onClaimQuest(q.id)}
                      className="w-full py-2.5 px-4 bg-blue-700 hover:bg-blue-800 text-white border-2 border-slate-900 text-sm font-black rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer shadow-[2px_2px_0px_#0f172a]"
                    >
                      <Gift className="w-4 h-4" />
                      <span>Odbierz +{q.rewardCoins}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onGoToArena}
                      className="w-full py-2.5 px-4 bg-white border-2 border-slate-300 hover:border-slate-900 text-slate-800 text-xs font-bold rounded-xl hover:bg-slate-50 cursor-pointer"
                    >
                      Idź na arenę
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

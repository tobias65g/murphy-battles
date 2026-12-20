import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Gift, Lock, Smile, ArrowRight } from 'lucide-react';
import {
  BATTLE_PASS_TIERS,
  BattlePassTier,
  getEmoteById,
  getFighterById,
  getSkinForFighter,
} from '../shared/gameData';
import { ChestRewardResult, PlayerSaveData, getTotalCrowns } from '../utils/playerStore';
import { FighterSprite } from './FighterSprite';
import { RarityEmblem } from './RarityEmblem';
import { SpinningCoinIcon } from './CoinBadge';
import { IconBolt, IconCrown, IconLunchbox } from './GameIcons';
import { soundFx } from '../utils/sound';

interface BattlePassViewProps {
  save: PlayerSaveData;
  onClaimTier: (tierNumber: number) => {
    nextSave: PlayerSaveData;
    tier: BattlePassTier;
    chestReward?: ChestRewardResult;
    message: string;
  } | null;
  onGoToArena: () => void;
}

export const BattlePassView: React.FC<BattlePassViewProps> = ({
  save,
  onClaimTier,
  onGoToArena,
}) => {
  const [openedReward, setOpenedReward] = useState<ChestRewardResult | null>(null);
  const totalCrowns = getTotalCrowns(save);
  const maxCrowns = BATTLE_PASS_TIERS[BATTLE_PASS_TIERS.length - 1].requiredCrowns;
  const overallPct = Math.max(0, Math.min(100, Math.round((totalCrowns / maxCrowns) * 100)));
  const readyCount = BATTLE_PASS_TIERS.filter(
    (t) => totalCrowns >= t.requiredCrowns && !save.claimedPassTiers.includes(t.tier)
  ).length;
  const nextLocked = BATTLE_PASS_TIERS.find((t) => totalCrowns < t.requiredCrowns);

  const handleClaim = (tierNumber: number) => {
    const res = onClaimTier(tierNumber);
    if (!res) return;
    if (res.chestReward) {
      soundFx.chestBurst('Legendarny');
      setOpenedReward(res.chestReward);
    } else {
      soundFx.pickup();
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Solid Warm-Amber Ink Header */}
      <div className="relative overflow-hidden rounded-xl border-2 border-slate-900 bg-amber-300 p-6 sm:p-7 text-slate-950 shadow-[4px_4px_0px_#0f172a]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: 'repeating-linear-gradient(-45deg, #0f172a 0px, #0f172a 1.5px, transparent 1.5px, transparent 16px)',
          }}
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl bg-slate-950 text-amber-300 border-2 border-slate-950 flex items-center justify-center shrink-0">
              <IconCrown size={32} />
            </div>
            <div>
              <div className="text-xs font-bold text-amber-950/85">
                Sezon Zeszytu · {BATTLE_PASS_TIERS.length} progów nagród
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950 mt-0.5">
                Karnet Koronek
              </h1>
              <p className="text-sm font-medium text-amber-950/90 mt-1.5 max-w-xl">
                Zbieraj koronki każdą postacią i odblokuj Marchewkowy Kolor, epickiego Klucza, Ognistą Gumkę oraz Śniadaniówki Mistrza.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2 rounded-xl bg-white border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] flex items-center gap-2.5">
              <IconCrown size={26} />
              <div>
                <div className="text-[11px] font-bold text-slate-500">Koronki</div>
                <div className="text-xl font-extrabold font-mono-nums text-slate-900 leading-none">
                  {totalCrowns}
                  <span className="text-xs font-bold text-slate-400"> / {maxCrowns}</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoToArena}
              className="px-4 py-3 bg-slate-950 text-white text-sm font-extrabold rounded-2xl border-2 border-slate-950 hover:bg-blue-800 inline-flex items-center gap-2 cursor-pointer shadow-[3px_3px_0px_rgba(255,255,255,0.45)] transition-colors"
            >
              <span>Zdobądź koronki</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Rich Progress Rail with Milestone Ticks */}
        <div className="relative mt-6 bg-slate-950/90 rounded-2xl p-4 text-white border border-slate-950">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold mb-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono-nums text-amber-300">
                {save.claimedPassTiers.length}/{BATTLE_PASS_TIERS.length} odebranych
              </span>
              {readyCount > 0 && (
                <span className="text-emerald-300">· {readyCount} gotowe do odbioru!</span>
              )}
              {nextLocked && (
                <span className="text-slate-300">
                  · Do progu #{nextLocked.tier}: <strong className="text-white font-mono-nums">{nextLocked.requiredCrowns - totalCrowns}</strong> koronek
                </span>
              )}
            </div>
            <span className="font-mono-nums text-amber-300 text-sm">{overallPct}%</span>
          </div>

          <div className="relative h-4 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-500 rounded-full"
              style={{ width: `${overallPct}%` }}
            />
            {[20, 40, 60, 80].map((pct) => (
              <span
                key={pct}
                className="absolute top-0 bottom-0 w-0.5 bg-slate-950/60"
                style={{ left: `${pct}%` }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Connected Milestone Tier Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-8">
        {BATTLE_PASS_TIERS.map((tier) => {
          const claimed = save.claimedPassTiers.includes(tier.tier);
          const unlocked = totalCrowns >= tier.requiredCrowns;
          const canClaim = unlocked && !claimed;
          const isHighlight = tier.rewardType === 'fighter' || tier.rewardType === 'skin';
          const prevCrowns =
            tier.tier > 1 ? BATTLE_PASS_TIERS[tier.tier - 2].requiredCrowns : 0;
          const tierSpan = Math.max(1, tier.requiredCrowns - prevCrowns);
          const tierPct = unlocked
            ? 100
            : Math.max(0, Math.min(100, Math.round(((totalCrowns - prevCrowns) / tierSpan) * 100)));

          return (
            <article
              key={tier.tier}
              className={`rounded-xl p-5 border-2 flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5 relative overflow-hidden ${
                canClaim
                  ? 'bg-amber-50 border-amber-600 shadow-[3px_3px_0px_#b45309]'
                  : claimed
                    ? 'bg-emerald-50/75 border-emerald-600 shadow-[2px_2px_0px_#047857]'
                    : 'bg-white border-slate-900 shadow-[3px_3px_0px_#0f172a]'
              }`}
            >
              {/* Top rail accent strip */}
              <div
                className={`absolute inset-x-0 top-0 h-1 ${
                  canClaim
                    ? 'bg-amber-500'
                    : claimed
                      ? 'bg-emerald-600'
                      : isHighlight
                        ? 'bg-blue-700'
                        : 'bg-slate-200'
                }`}
              />

              <div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-8 h-8 rounded-xl border-2 border-slate-900 font-mono-nums text-xs font-black inline-flex items-center justify-center ${
                        claimed
                          ? 'bg-emerald-500 text-white'
                          : canClaim
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-900 text-white'
                      }`}
                    >
                      {claimed ? <Check className="w-4 h-4" /> : tier.tier}
                    </span>
                    <span className="text-xs font-extrabold text-slate-600">
                      Próg #{tier.tier}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-xs font-mono-nums font-extrabold ${
                      unlocked ? 'text-amber-700' : 'text-slate-500'
                    }`}
                  >
                    <IconCrown size={15} />
                    <span>{tier.requiredCrowns}</span>
                  </span>
                </div>

                {/* Reward Showcase Pedestal */}
                <div
                  className={`my-4 h-28 rounded-2xl border flex items-center justify-center p-2 ${
                    canClaim
                      ? 'bg-white border-amber-300'
                      : claimed
                        ? 'bg-white/80 border-emerald-200'
                        : 'bg-slate-50/90 border-slate-200'
                  }`}
                >
                  {tier.rewardType === 'coins' && (
                    <div className="flex items-center gap-3">
                      <SpinningCoinIcon size={44} />
                      <span className="text-3xl font-extrabold font-mono-nums text-amber-700">
                        +{tier.amount}
                      </span>
                    </div>
                  )}
                  {tier.rewardType === 'chest' && (
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-14 h-14 rounded-2xl border-2 border-slate-900 flex items-center justify-center shadow-[2px_2px_0px_#0f172a] ${
                          tier.chestId === 'mistrzowska'
                            ? 'bg-violet-600 text-white'
                            : tier.chestId === 'turbo'
                              ? 'bg-amber-500 text-slate-950'
                              : tier.chestId === 'skiny'
                                ? 'bg-emerald-500 text-white'
                                : 'bg-blue-600 text-white'
                        }`}
                      >
                        <IconLunchbox size={30} />
                      </div>
                      <span className="text-sm font-extrabold text-slate-900 max-w-[140px] leading-snug">
                        {tier.chestId === 'mistrzowska'
                          ? 'Śniadaniówka Mistrza'
                          : tier.chestId === 'turbo'
                            ? 'Śniadaniówka Turbo'
                            : tier.chestId === 'skiny'
                              ? 'Śniadaniówka Styl'
                              : 'Śniadaniówka Antek'}
                      </span>
                    </div>
                  )}
                  {tier.rewardType === 'emote' && tier.emoteId && (() => {
                    const em = getEmoteById(tier.emoteId);
                    return (
                      <div
                        className="px-4 py-2 rounded-2xl border-2 font-extrabold text-base shadow-[2px_2px_0px_#0f172a] flex items-center gap-2"
                        style={{
                          backgroundColor: em.bgColor,
                          borderColor: em.inkColor,
                          color: em.inkColor,
                        }}
                      >
                        <Smile className="w-5 h-5" />
                        <span>
                          {em.symbol} {em.phrase}
                        </span>
                      </div>
                    );
                  })()}
                  {tier.rewardType === 'skin' && tier.fighterId && tier.skinId && (
                    <div className="flex items-center gap-3">
                      <FighterSprite fighterId={tier.fighterId} skinId={tier.skinId} size={82} />
                      <div className="text-left text-xs">
                        <RarityEmblem rarity={getSkinForFighter(tier.fighterId, tier.skinId).rarity} size={14} />
                        <div className="font-extrabold text-slate-900 mt-0.5 leading-snug">
                          {getSkinForFighter(tier.fighterId, tier.skinId).name}
                        </div>
                        <div className="text-slate-500">
                          {getFighterById(tier.fighterId).name}
                        </div>
                      </div>
                    </div>
                  )}
                  {tier.rewardType === 'fighter' && tier.fighterId && (
                    <div className="flex items-center gap-3">
                      <FighterSprite fighterId={tier.fighterId} skinId="default" size={88} isAttacking />
                      <div className="text-left">
                        <RarityEmblem rarity={getFighterById(tier.fighterId).rarity} size={15} />
                        <div className="text-base font-extrabold text-slate-900 mt-0.5 leading-snug">
                          {getFighterById(tier.fighterId).name}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <h2 className="text-base font-extrabold text-slate-900 leading-snug">{tier.title}</h2>
                {!unlocked && (
                  <div className="mt-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-1">
                      <span>Postęp</span>
                      <span className="font-mono-nums">-{tier.requiredCrowns - totalCrowns} koronek</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-400 transition-all duration-300"
                        style={{ width: `${tierPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={!canClaim}
                onClick={() => handleClaim(tier.tier)}
                className={`mt-4 w-full py-2.5 px-4 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all ${
                  canClaim
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-slate-900 cursor-pointer shadow-[2px_2px_0px_#0f172a]'
                    : claimed
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 cursor-default'
                      : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                }`}
              >
                {claimed ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Odebrano</span>
                  </>
                ) : unlocked ? (
                  <>
                    <Gift className="w-4 h-4" />
                    <span>Odbierz nagrodę</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Odblokuj przy {tier.requiredCrowns}</span>
                  </>
                )}
              </button>
            </article>
          );
        })}
      </div>

      {/* Sunburst Chest Reveal Modal from Battle Pass */}
      <AnimatePresence>
        {openedReward && (
          <motion.div
            key="pass-reward-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setOpenedReward(null)}
          >
            <motion.div
              initial={{ scale: 0.78, opacity: 0, y: 18 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
              className="relative overflow-hidden bg-white border-2 border-slate-900 rounded-3xl max-w-md w-full p-6 shadow-[8px_8px_0px_#0f172a] text-center"
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-3 bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500" />

              <div className="text-xs font-bold text-amber-700 inline-flex items-center gap-1.5 pt-1">
                <Gift className="w-4 h-4" />
                <span>Darmowa skrzynka z Karnetu Koronek</span>
              </div>

              <h3 className="text-2xl font-extrabold text-slate-900 mt-2 anim-reveal-pop">
                {openedReward.kind === 'fighter' && openedReward.fighter
                  ? openedReward.isDuplicate
                    ? `${openedReward.fighter.name} (Poz. ${openedReward.newLevel})`
                    : `Nowa postać: ${openedReward.fighter.name}!`
                  : openedReward.kind === 'skin' && openedReward.skin
                    ? `Skin: ${openedReward.skin.name}`
                    : openedReward.kind === 'emote' && openedReward.emote
                      ? `Emotka: ${openedReward.emote.name}!`
                      : openedReward.kind === 'coin-booster'
                        ? `Mnożnik Monet x2 (+${openedReward.boosterMatches || 2})!`
                        : openedReward.kind === 'crown-pack'
                          ? `Paczka Koronek: +${openedReward.crownCount || 0}!`
                          : `Paczka Monet Antka: +${openedReward.snackCoins}!`}
              </h3>

              <div className="relative my-5 py-6 bg-amber-50 border-2 border-amber-400 rounded-2xl flex items-center justify-center overflow-hidden">
                <div
                  className="pointer-events-none absolute w-72 h-72 rounded-full anim-sunburst-spin opacity-30"
                  style={{
                    background: 'repeating-conic-gradient(from 0deg, #f59e0b 0deg 14deg, transparent 14deg 30deg)',
                    maskImage: 'radial-gradient(circle, black 0%, transparent 68%)',
                    WebkitMaskImage: 'radial-gradient(circle, black 0%, transparent 68%)',
                  }}
                />
                <div className="relative z-10 anim-reveal-pop">
                  {(openedReward.kind === 'fighter' || openedReward.kind === 'skin') && openedReward.fighter && (
                    <FighterSprite
                      fighterId={openedReward.fighter.id}
                      skinId={openedReward.skin?.id || 'default'}
                      size={136}
                      motion="run"
                      isAttacking
                      attackLoop
                      showStageVfx
                    />
                  )}
                  {openedReward.kind === 'emote' && openedReward.emote && (
                    <div
                      className="px-5 py-3 rounded-2xl border-2 text-lg font-extrabold flex items-center gap-2"
                      style={{
                        backgroundColor: openedReward.emote.bgColor,
                        borderColor: openedReward.emote.inkColor,
                        color: openedReward.emote.inkColor,
                      }}
                    >
                      <Smile className="w-5 h-5" />
                      <span>
                        {openedReward.emote.symbol} {openedReward.emote.phrase}
                      </span>
                    </div>
                  )}
                  {openedReward.kind === 'crown-pack' && (
                    <div className="text-amber-700 font-extrabold text-xl flex items-center gap-2">
                      <IconCrown size={40} />
                      <span>
                        +{openedReward.crownCount || 0} Koronek ({openedReward.fighter?.name || 'Postać'})
                      </span>
                    </div>
                  )}
                  {openedReward.kind === 'coin-booster' && (
                    <div className="text-violet-700 font-extrabold text-xl flex items-center gap-2">
                      <IconBolt size={38} />
                      <span>
                        Mnożnik Monet x2 · +{openedReward.boosterMatches || 2}{' '}
                        {(openedReward.boosterMatches || 2) >= 5 ? 'meczów' : 'mecze'}
                      </span>
                    </div>
                  )}
                  {openedReward.kind === 'snack-coins' && (
                    <div className="text-amber-700 font-extrabold text-2xl flex items-center gap-2">
                      <SpinningCoinIcon size={40} />
                      <span>+{openedReward.snackCoins} Monet</span>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpenedReward(null)}
                className="w-full py-2.5 px-4 bg-slate-900 text-white rounded-xl text-sm font-extrabold border-2 border-slate-900 hover:bg-slate-800 cursor-pointer"
              >
                Super, odbieram!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

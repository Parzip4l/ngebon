import React, { useState } from 'react';
import { ArrowLeft, Droplets, Sparkles, Utensils } from 'lucide-react';
import { useGameStore } from '../game/store';
import { apiHelpVisitedFriend } from '../services/friendsApi';

export const VisitBanner: React.FC = () => {
  const visiting = useGameStore((s) => s.visiting);
  const markVisitHelped = useGameStore((s) => s.markVisitHelped);
  const returnHomeFromVisit = useGameStore((s) => s.returnHomeFromVisit);
  const pushToast = useGameStore((s) => s.pushToast);
  const [busy, setBusy] = useState(false);

  if (!visiting) return null;

  const doHelp = async (
    actionType: 'water_all' | 'feed_all' | 'harvest_boost',
    bonusCoins: number,
    bonusXp: number,
    label: string
  ) => {
    if (visiting.helpedActions.includes(actionType)) return;
    setBusy(true);
    try {
      await apiHelpVisitedFriend(visiting.friendUserId, actionType);
      markVisitHelped(actionType, bonusCoins, bonusXp);
      pushToast(
        `🤝 Kamu ${label} kebun ${visiting.friendUsername}! Bonus +Rp ${bonusCoins} & +${bonusXp} XP!`,
        'success'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed top-[116px] xl:top-[76px] left-1/2 -translate-x-1/2 z-40 w-[94vw] max-w-2xl">
      <div className="p-3 rounded-2xl bg-sky-950/95 border border-sky-400/50 shadow-2xl backdrop-blur-xl flex flex-col sm:flex-row items-center justify-between gap-2.5">
        <div className="text-center sm:text-left">
          <div className="text-xs font-extrabold text-sky-200">
            🏡 Berkunjung ke Kebun {visiting.friendUsername} ({visiting.friendFarmName} • Lv.{visiting.friendLevel})
          </div>
          <div className="text-[10px] text-sky-300/80">
            Bantu kebun temanmu untuk mendapatkan bonus Koin & XP saat pulang!
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <button
            type="button"
            disabled={busy || visiting.helpedActions.includes('water_all')}
            onClick={() =>
              void doHelp('water_all', 80, 15, 'membantu menyiram')
            }
            className="px-2.5 py-1.5 rounded-lg bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/50 text-sky-100 text-[11px] font-bold flex items-center gap-1 disabled:opacity-40"
          >
            <Droplets className="w-3.5 h-3.5" /> Siram
          </button>
          <button
            type="button"
            disabled={busy || visiting.helpedActions.includes('feed_all')}
            onClick={() =>
              void doHelp('feed_all', 80, 15, 'membantu memberi pakan ternak')
            }
            className="px-2.5 py-1.5 rounded-lg bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/50 text-amber-100 text-[11px] font-bold flex items-center gap-1 disabled:opacity-40"
          >
            <Utensils className="w-3.5 h-3.5" /> Pakan
          </button>
          <button
            type="button"
            disabled={busy || visiting.helpedActions.includes('harvest_boost')}
            onClick={() =>
              void doHelp('harvest_boost', 100, 20, 'membantu merawat & percepat panen')
            }
            className="px-2.5 py-1.5 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/50 text-emerald-100 text-[11px] font-bold flex items-center gap-1 disabled:opacity-40"
          >
            <Sparkles className="w-3.5 h-3.5" /> Rawat +30%
          </button>
          <button
            type="button"
            onClick={returnHomeFromVisit}
            className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 text-[11px] font-extrabold flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Pulang
          </button>
        </div>
      </div>
    </div>
  );
};

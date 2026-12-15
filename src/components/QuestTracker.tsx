import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, ScrollText, Trophy } from 'lucide-react';
import { getAllQuestViews } from '../game/quests';
import { useGameStore } from '../game/store';

export const QuestTracker: React.FC = () => {
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerHeight < 540
  );
  useEffect(() => {
    const onResize = () => {
      if (window.innerHeight < 520) setCollapsed(true);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const snap = useGameStore();
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const claimQuestReward = useGameStore((s) => s.claimQuestReward);

  if (snap.viewMode !== '3d' || snap.layoutEditMode || snap.visiting) return null;

  const { story, daily, claimableCount, nextActiveStory } = getAllQuestViews(snap);
  const readyQuest =
    story.find((q) => q.done && !q.claimed) ??
    daily.find((q) => q.done && !q.claimed) ??
    null;
  const displayQuest = readyQuest ?? nextActiveStory;

  if (!displayQuest) return null;
  const pct = Math.min(100, Math.round((displayQuest.current / displayQuest.target) * 100));

  return (
    <div className="fixed left-3 [@media(max-height:520px)]:left-2 top-28 xl:top-20 [@media(max-height:520px)]:top-14 z-20 w-[235px] sm:w-[255px] [@media(max-height:520px)]:w-[205px]">
      <div className="rounded-2xl bg-stone-950/85 backdrop-blur-md border border-amber-400/25 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 bg-amber-500/10 border-b border-white/10">
          <button
            type="button"
            onClick={() => setActivePanel('quests')}
            className="flex items-center gap-1.5 text-[11px] font-extrabold text-amber-300 hover:brightness-125"
          >
            <ScrollText className="w-3.5 h-3.5" />
            <span>Misi Nusantara</span>
            {claimableCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-emerald-400 text-stone-950 text-[10px] font-extrabold">
                {claimableCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="p-0.5 rounded hover:bg-white/10 text-stone-400"
            title={collapsed ? 'Tampilkan Misi' : 'Sembunyikan Misi'}
          >
            {collapsed ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {!collapsed && (
          <div className="p-2.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-stone-100 leading-snug">
                  {displayQuest.def.emoji}{' '}
                  {displayQuest.def.chapter
                    ? `Babak ${displayQuest.def.chapter}: `
                    : 'Harian: '}
                  {displayQuest.def.title}
                </div>
                <div className="text-[10px] text-stone-400 mt-0.5">
                  {displayQuest.progressText}
                </div>
              </div>
            </div>

            <div className="h-1.5 rounded-full bg-stone-800 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  displayQuest.done ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[10px] text-amber-200 font-semibold">
                🎁 Rp {displayQuest.def.rewardCoins} • +{displayQuest.def.rewardXp} XP
              </span>
              {displayQuest.done && !displayQuest.claimed ? (
                <button
                  type="button"
                  onClick={() =>
                    claimQuestReward(
                      displayQuest.def.id,
                      Boolean(displayQuest.def.isDaily)
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-stone-950 font-extrabold text-[10px] flex items-center gap-1 animate-pulse"
                >
                  <Trophy className="w-3 h-3" /> Klaim
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActivePanel('quests')}
                  className="text-[10px] font-bold text-sky-300 hover:underline"
                >
                  Semua Misi →
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

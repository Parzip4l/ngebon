import React from 'react';
import { FastForward, Hammer, Zap } from 'lucide-react';
import { formatCountdown, getUpgradeBoostCost } from '../game/catalog';
import { formatRupiah } from '../game/format';
import { useGameStore } from '../game/store';
import { BuildingUpgradeTask } from '../game/types';

interface UpgradeProgressCardProps {
  task: BuildingUpgradeTask;
}

export const UpgradeProgressCard: React.FC<UpgradeProgressCardProps> = ({ task }) => {
  const boostUpgrade = useGameStore((s) => s.boostUpgrade);
  const coins = useGameStore((s) => s.coins);

  const pct = Math.min(
    100,
    Math.max(0, ((task.durationSeconds - task.remainingSeconds) / Math.max(1, task.durationSeconds)) * 100)
  );
  const halfCost = getUpgradeBoostCost(task, 'half');
  const instantCost = getUpgradeBoostCost(task, 'instant');

  return (
    <div className="p-3.5 rounded-xl bg-amber-950/60 border border-amber-400/60 space-y-2.5 shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-200">
          <Hammer className="w-4 h-4 text-amber-400 animate-bounce" />
          <span>
            Sedang Upgrade (Lv.{task.fromLevel} → Lv.{task.toLevel})
          </span>
        </div>
        <span className="px-2 py-0.5 rounded-md bg-black/50 text-amber-300 font-mono text-xs font-extrabold">
          ⏱ {formatCountdown(task.remainingSeconds)}
        </span>
      </div>

      <div className="h-2.5 rounded-full bg-stone-900 overflow-hidden border border-white/10">
        <div
          className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 transition-all duration-150"
          style={{ width: `${pct}%` }}
        />
      </div>

      <p className="text-[11px] text-amber-100/90 leading-snug">
        🚧 <b>Bangunan terkunci sementara</b> selama tukang mengerjakan renovasi desain modern. Gunakan{' '}
        <b>Boost Time</b> atau tunggu selesai!
      </p>

      <div className="grid grid-cols-2 gap-2 pt-0.5">
        <button
          type="button"
          disabled={coins < halfCost}
          onClick={() => boostUpgrade(task.id, 'half')}
          className="py-2 px-2 rounded-lg bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/50 text-sky-100 text-[11px] font-extrabold flex flex-col items-center justify-center gap-0.5 disabled:opacity-40"
        >
          <span className="flex items-center gap-1">
            <FastForward className="w-3.5 h-3.5" /> -50% Waktu
          </span>
          <span className="text-[10px] text-sky-200">{formatRupiah(halfCost)}</span>
        </button>

        <button
          type="button"
          disabled={coins < instantCost}
          onClick={() => boostUpgrade(task.id, 'instant')}
          className="py-2 px-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 text-[11px] font-extrabold flex flex-col items-center justify-center gap-0.5 disabled:opacity-40"
        >
          <span className="flex items-center gap-1">
            <Zap className="w-3.5 h-3.5" /> Instan Selesai
          </span>
          <span className="text-[10px] text-stone-900">{formatRupiah(instantCost)}</span>
        </button>
      </div>
    </div>
  );
};
